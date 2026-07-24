import { useState } from "react";
import type { Engine, Settings } from "../lib/types";
import type { EngineStatus } from "../lib/api";
import { Card } from "../components/ui";

export function SettingsPage({
  settings,
  onChange,
  engineStatus,
}: {
  settings: Settings;
  onChange: (s: Settings) => void;
  engineStatus: EngineStatus | null;
}) {
  const [local, setLocal] = useState<Settings>(settings);
  const [saved, setSaved] = useState(false);

  function save() {
    onChange(local);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  const engines: { id: Engine; label: string; avail?: boolean }[] = [
    { id: "claude", label: "Claude Code (claude)", avail: engineStatus?.claude },
    { id: "codex", label: "Codex (codex)", avail: engineStatus?.codex },
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 text-xl font-semibold text-white">設定</h1>
      <p className="mb-5 text-sm text-gray-400">
        生成には、すでにログイン済みのローカルCLIを使います（追加のAPI課金なし）。
      </p>

      <Card className="mb-5 p-5">
        <label className="mb-2 block text-sm font-medium text-gray-200">
          生成エンジン
        </label>
        <div className="space-y-2">
          {engines.map((e) => (
            <label
              key={e.id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition ${
                local.engine === e.id
                  ? "border-violet-500/50 bg-violet-500/10"
                  : "border-white/10 bg-white/[0.02] hover:bg-white/5"
              }`}
            >
              <input
                type="radio"
                name="engine"
                checked={local.engine === e.id}
                onChange={() => setLocal({ ...local, engine: e.id })}
                className="accent-violet-500"
              />
              <span className="text-sm text-gray-100">{e.label}</span>
              <span className="ml-auto text-xs">
                {e.avail === undefined ? (
                  <span className="text-gray-600">確認中…</span>
                ) : e.avail ? (
                  <span className="text-emerald-400">利用可</span>
                ) : (
                  <span className="text-rose-400">未検出</span>
                )}
              </span>
            </label>
          ))}
        </div>
      </Card>

      <Card className="mb-5 p-5">
        <label className="mb-1 block text-sm font-medium text-gray-200">
          発信者・プロダクトの背景
        </label>
        <p className="mb-2 text-xs text-gray-500">
          投稿のトーンや文脈に使われます。例: 「個人開発者。生産性向上アプリを作っている。ターゲットはエンジニア。」
        </p>
        <textarea
          value={local.authorContext}
          onChange={(e) => setLocal({ ...local, authorContext: e.target.value })}
          rows={5}
          className="w-full resize-y rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-gray-100 outline-none placeholder:text-gray-600 focus:border-white/25"
          placeholder="自分やプロダクトについて自由に記述…"
        />
      </Card>

      <button
        onClick={save}
        className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500"
      >
        {saved ? "✓ 保存しました" : "設定を保存"}
      </button>
    </div>
  );
}
