import { useEffect, useState } from "react";
import type { Draft, Project } from "../lib/types";
import { loadJson } from "../lib/api";
import type { EngineStatus } from "../lib/api";
import type { PageId } from "../components/Sidebar";
import { Card } from "../components/ui";

export function Dashboard({
  engineStatus,
  onNavigate,
}: {
  engineStatus: EngineStatus | null;
  onNavigate: (p: PageId) => void;
}) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);

  useEffect(() => {
    loadJson<Project[]>("projects", []).then(setProjects);
    loadJson<Draft[]>("drafts", []).then(setDrafts);
  }, []);

  const developing = projects.filter((p) => p.status === "developing").length;
  const openTasks = projects.reduce(
    (n, p) => n + p.tasks.filter((t) => !t.done).length,
    0
  );

  const stats = [
    { label: "プロジェクト", value: projects.length, page: "projects" as PageId },
    { label: "開発中", value: developing, page: "projects" as PageId },
    { label: "未完了タスク", value: openTasks, page: "projects" as PageId },
    { label: "下書き", value: drafts.length, page: "sns" as PageId },
  ];

  const anyEngine = engineStatus && (engineStatus.claude || engineStatus.codex);

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-1 text-xl font-semibold text-white">ダッシュボード</h1>
      <p className="mb-6 text-sm text-gray-400">個人開発の状況をひと目で。</p>

      {engineStatus && !anyEngine && (
        <Card className="mb-6 border-amber-500/30 bg-amber-500/5 p-4">
          <p className="text-sm text-amber-200">
            ⚠️ claude / codex のいずれも検出されませんでした。CLIをインストールし、PATHを通してください。
          </p>
        </Card>
      )}

      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <button
            key={s.label}
            onClick={() => onNavigate(s.page)}
            className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:bg-white/[0.06]"
          >
            <div className="text-2xl font-semibold text-white">{s.value}</div>
            <div className="text-xs text-gray-400">{s.label}</div>
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-white">クイックアクション</h2>
          <button
            onClick={() => onNavigate("sns")}
            className="mb-2 w-full rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
          >
            ✍️ SNS投稿を生成
          </button>
          <button
            onClick={() => onNavigate("projects")}
            className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-gray-200 hover:bg-white/10"
          >
            📦 プロジェクトを管理
          </button>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-white">最近の下書き</h2>
          {drafts.length === 0 ? (
            <p className="text-sm text-gray-600">まだありません。</p>
          ) : (
            <ul className="space-y-2">
              {drafts.slice(0, 3).map((d) => (
                <li key={d.id} className="truncate text-sm text-gray-300">
                  <span className="mr-2 text-xs text-gray-500">
                    {d.platform === "x" ? "X" : "IG"}
                  </span>
                  {d.postText}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
