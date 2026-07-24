# 個人開発ポータル (Dev Portal)

個人アプリ開発のための管理ポータル（Tauri デスクトップアプリ）。
開発中プロダクト・タスクの管理と、**SNS投稿の下書き生成**を行います。

生成には、すでにインストール済みの **Claude Code (`claude`) / Codex (`codex`) CLI** を
バックグラウンドで呼び出します。ローカルCLIの既存ログインを利用するため、
**追加のAPI従量課金は発生しません。**

> このリポジトリは **アプリ本体（ツール）** と、Claude Code + Codex で開発サイクルを回す
> **開発ワークフロー（`.claude/skills/`）** を同居させています。ワークフローの詳細は後半の
> [開発ワークフロー](#開発ワークフロー) と [CLAUDE.md](CLAUDE.md) を参照してください。

## 機能

- **ダッシュボード** — プロジェクト数・開発中・未完了タスク・下書き数の集計、エンジン検出状況
- **SNS投稿ジェネレーター (MVP)** — トピック / トーン / X・Instagram を選ぶと、
  投稿文・ハッシュタグ・画像コンセプト・画像生成AI用プロンプト・alt テキストを提案。
  ワンクリックコピー、下書き保存に対応。
  > 画像そのものは生成しません（Claude/Codex はテキスト生成のため）。
  > 画像は「コンセプト＋生成AI用プロンプト」を提示するので、お好みの画像生成AIに貼り付けてください。
- **プロジェクト管理** — アプリ単位のステータス（アイデア/開発中/リリース済/停止中）とタスクのチェックリスト
- **設定** — 生成エンジンの切替、発信者・プロダクトの背景（投稿の文脈に反映）

データはローカルの app data ディレクトリに JSON で保存されます（外部送信なし）。

## 前提

- Node.js / Rust ツールチェーン
- `claude` または `codex` CLI がインストールされ、ログイン済みで PATH にあること

## 開発

```bash
npm install
npm run tauri dev      # 開発起動（ホットリロード）
npm run tauri build    # 配布用ビルド
```

## アーキテクチャ

| レイヤ | 技術 | 役割 |
| --- | --- | --- |
| フロント | React + TypeScript + Vite + Tailwind CSS v4 | 画面・状態管理 |
| バック | Rust (Tauri v2) | CLIサブプロセス起動、ローカルJSON保存 |

主要な Rust コマンド（`src-tauri/src/lib.rs`）:

- `check_engines` — `claude` / `codex` の存在確認
- `run_agent(engine, prompt)` — CLIを非対話モードで起動し出力を返す
  （claude: `claude -p --output-format text` / codex: `codex exec --skip-git-repo-check --output-last-message`）
- `store_get` / `store_set` — app data 配下の JSON 読み書き

## ロードマップ（案）

- [ ] GUIからの Claude Code / Codex エージェント操作（ログのストリーム表示）
- [ ] X API 連携による自動投稿（要 開発者登録）
- [ ] 画像生成AI連携（プロンプト → 画像）
- [ ] プロジェクトと投稿の紐付け・投稿履歴

---

## 開発ワークフロー

このリポジトリには、個人開発の開発サイクルを Claude Code + Codex CLI で回すための
**Claude Code Skills 一式**（`.claude/skills/`）が入っています。役割分担は次のとおり。

| フェーズ | 担当 | 手段 |
|---|---|---|
| 要件定義・設計 | Claude Code | 対話 + `dev-workflow` スキル |
| 実装（コーディング） | Codex | `mcp__codex__codex`（MCP経由） |
| 評価（レビュー・テスト・受け入れ基準・セキュリティ） | Claude Code | `dev-workflow` スキル |
| リリース準備 | Claude Code | `dev-workflow` スキル |
| SNS告知素材（投稿文・バナー・コンセプト画像） | Codex | `app-release-promo` スキル |

- `.claude/skills/dev-workflow/` — 要件定義→設計→実装委任→評価→リリース準備の手順とテンプレート
- `.claude/skills/app-release-promo/` — SNS告知素材（投稿文・バナー画像・コンセプト画像）生成

原則の詳細は [CLAUDE.md](CLAUDE.md)、各手順は
[`dev-workflow/SKILL.md`](.claude/skills/dev-workflow/SKILL.md) と
[`app-release-promo/SKILL.md`](.claude/skills/app-release-promo/SKILL.md) を参照。

### このマシンで一度だけのセットアップ

ワークフロー（特に実装委任）を使うには、マシン単位で以下を一度だけ設定します。

```bash
# 1. Codex CLI（未導入なら）
npm i -g @openai/codex
codex login          # "Logged in using ChatGPT" になればOK

# 2. Codex MCP サーバーをユーザースコープで登録（プロジェクトごとの .mcp.json は使わない）
claude mcp add codex -s user -- codex mcp-server
claude mcp list      # codex が "✔ Connected" ならOK
```

`app-release-promo` のバナー画像生成（HTML→PNG）は Playwright を使います。初回のみ:

```bash
cd .claude/skills/app-release-promo
python3 -m venv .venv
./.venv/bin/pip install playwright
./.venv/bin/python -m playwright install chromium
```

### 使い方

Claude Code のセッション内で「〇〇機能を実装したい」「この要件で開発を進めて」のように
話しかければ `dev-workflow` が、「リリース告知素材作って」で `app-release-promo` が
自動的にトリガーされます。ワークフローの生成物は次に置かれます。

```
docs/dev-workflow/{機能名}/
    ├── requirements.md
    ├── design.md
    └── evaluation.md
```
