import type { EngineStatus } from "../lib/api";

export type PageId = "dashboard" | "sns" | "projects" | "settings";

const NAV: { id: PageId; label: string; icon: string }[] = [
  { id: "dashboard", label: "ダッシュボード", icon: "🏠" },
  { id: "sns", label: "SNS投稿", icon: "✍️" },
  { id: "projects", label: "プロジェクト", icon: "📦" },
  { id: "settings", label: "設定", icon: "⚙️" },
];

export function Sidebar({
  page,
  onNavigate,
  engineStatus,
}: {
  page: PageId;
  onNavigate: (p: PageId) => void;
  engineStatus: EngineStatus | null;
}) {
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-white/10 bg-black/20">
      <div className="px-4 py-5">
        <div className="text-sm font-semibold tracking-wide text-white">
          Dev Portal
        </div>
        <div className="text-[11px] text-gray-500">個人開発ポータル</div>
      </div>

      <nav className="flex-1 px-2">
        {NAV.map((item) => {
          const active = page === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`mb-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
                active
                  ? "bg-white/10 text-white"
                  : "text-gray-400 hover:bg-white/5 hover:text-gray-200"
              }`}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-4 py-3 text-[11px] text-gray-500">
        <div className="mb-1 font-medium text-gray-400">エンジン検出</div>
        <EngineDot label="claude" ok={engineStatus?.claude} />
        <EngineDot label="codex" ok={engineStatus?.codex} />
      </div>
    </aside>
  );
}

function EngineDot({ label, ok }: { label: string; ok?: boolean }) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          ok === undefined
            ? "bg-gray-600"
            : ok
              ? "bg-emerald-400"
              : "bg-rose-500"
        }`}
      />
      <span>{label}</span>
      <span className="ml-auto text-gray-600">
        {ok === undefined ? "…" : ok ? "利用可" : "未検出"}
      </span>
    </div>
  );
}
