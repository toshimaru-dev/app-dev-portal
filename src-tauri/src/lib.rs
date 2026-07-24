use std::fs;
use std::io::Write;
use std::path::PathBuf;
use std::process::{Command, Stdio};

use serde::Serialize;
use tauri::Manager;

// ---------------------------------------------------------------------------
// Engine detection
// ---------------------------------------------------------------------------

#[derive(Serialize)]
struct EngineStatus {
    claude: bool,
    codex: bool,
}

fn resolve_exe(name: &str) -> Option<PathBuf> {
    which::which(name).ok()
}

#[tauri::command]
fn check_engines() -> EngineStatus {
    EngineStatus {
        claude: resolve_exe("claude").is_some(),
        codex: resolve_exe("codex").is_some(),
    }
}

// ---------------------------------------------------------------------------
// Agent runner: spawns the local CLI (claude / codex) in non-interactive mode.
// Uses the user's existing CLI auth — no extra API billing.
// ---------------------------------------------------------------------------

#[tauri::command]
async fn run_agent(
    engine: String,
    prompt: String,
    cwd: Option<String>,
) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        run_agent_blocking(&engine, &prompt, cwd.as_deref())
    })
    .await
    .map_err(|e| format!("スレッド結合エラー: {e}"))?
}

fn run_agent_blocking(engine: &str, prompt: &str, cwd: Option<&str>) -> Result<String, String> {
    let exe = resolve_exe(engine).ok_or_else(|| {
        format!("`{engine}` が見つかりません。CLIがインストールされPATHにあるか確認してください。")
    })?;

    // Run in a neutral working directory so the agent does not scan a project tree.
    let work_dir: PathBuf = match cwd {
        Some(c) if !c.is_empty() => PathBuf::from(c),
        _ => std::env::temp_dir(),
    };

    let mut cmd = Command::new(&exe);
    cmd.current_dir(&work_dir)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    // For codex, capture just the final message via a temp file.
    let mut codex_out: Option<PathBuf> = None;

    match engine {
        "claude" => {
            cmd.args(["-p", "--output-format", "text"]);
        }
        "codex" => {
            let tmp = std::env::temp_dir()
                .join(format!("adp_codex_out_{}.txt", std::process::id()));
            cmd.args([
                "exec",
                "--skip-git-repo-check",
                "--color",
                "never",
                "--output-last-message",
            ]);
            cmd.arg(&tmp);
            codex_out = Some(tmp);
        }
        other => return Err(format!("未対応のエンジン: {other}")),
    }

    let mut child = cmd.spawn().map_err(|e| format!("起動失敗: {e}"))?;

    // Write the prompt to stdin, then close it (drop) so the CLI proceeds.
    if let Some(mut stdin) = child.stdin.take() {
        stdin
            .write_all(prompt.as_bytes())
            .map_err(|e| format!("stdin書き込み失敗: {e}"))?;
    }

    let output = child
        .wait_with_output()
        .map_err(|e| format!("実行失敗: {e}"))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!(
            "エンジンがエラー終了 (code {:?}):\n{}",
            output.status.code(),
            stderr.trim()
        ));
    }

    let result = match (engine, &codex_out) {
        ("codex", Some(path)) => {
            let content = fs::read_to_string(path).unwrap_or_default();
            let _ = fs::remove_file(path);
            if content.trim().is_empty() {
                String::from_utf8_lossy(&output.stdout).to_string()
            } else {
                content
            }
        }
        _ => String::from_utf8_lossy(&output.stdout).to_string(),
    };

    Ok(result.trim().to_string())
}

// ---------------------------------------------------------------------------
// Simple JSON key/value store, one file per key in the app data dir.
// ---------------------------------------------------------------------------

fn sanitize_name(name: &str) -> String {
    name.chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-')
        .collect()
}

fn store_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

#[tauri::command]
fn store_get(app: tauri::AppHandle, name: String) -> Result<String, String> {
    let safe = sanitize_name(&name);
    if safe.is_empty() {
        return Err("無効なキー名です".into());
    }
    let path = store_dir(&app)?.join(format!("{safe}.json"));
    match fs::read_to_string(&path) {
        Ok(s) => Ok(s),
        Err(_) => Ok(String::new()),
    }
}

#[tauri::command]
fn store_set(app: tauri::AppHandle, name: String, contents: String) -> Result<(), String> {
    let safe = sanitize_name(&name);
    if safe.is_empty() {
        return Err("無効なキー名です".into());
    }
    let path = store_dir(&app)?.join(format!("{safe}.json"));
    fs::write(&path, contents).map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            check_engines,
            run_agent,
            store_get,
            store_set
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
