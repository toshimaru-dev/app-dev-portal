import { useEffect, useState } from "react";
import type { Project, ProjectStatus, Task } from "../lib/types";
import { loadJson, saveJson } from "../lib/api";
import { Badge, Card } from "../components/ui";

const STATUS_META: Record<
  ProjectStatus,
  { label: string; color: "gray" | "green" | "blue" | "amber" | "violet" }
> = {
  idea: { label: "アイデア", color: "gray" },
  developing: { label: "開発中", color: "blue" },
  released: { label: "リリース済", color: "green" },
  paused: { label: "停止中", color: "amber" },
};

export function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    loadJson<Project[]>("projects", []).then(setProjects);
  }, []);

  async function persist(next: Project[]) {
    setProjects(next);
    await saveJson("projects", next);
  }

  async function addProject() {
    if (!newName.trim()) return;
    const p: Project = {
      id: crypto.randomUUID(),
      name: newName.trim(),
      status: "idea",
      description: "",
      tasks: [],
      createdAt: new Date().toISOString(),
    };
    await persist([p, ...projects]);
    setNewName("");
  }

  function update(id: string, patch: Partial<Project>) {
    persist(projects.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-1 text-xl font-semibold text-white">プロジェクト</h1>
      <p className="mb-5 text-sm text-gray-400">
        開発中のアプリと、その中のタスクを管理します。
      </p>

      <div className="mb-6 flex gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addProject()}
          placeholder="新しいプロジェクト名"
          className="flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-gray-100 outline-none placeholder:text-gray-600 focus:border-white/25"
        />
        <button
          onClick={addProject}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
        >
          追加
        </button>
      </div>

      {projects.length === 0 ? (
        <p className="text-sm text-gray-600">
          まだプロジェクトがありません。上から追加してください。
        </p>
      ) : (
        <div className="space-y-4">
          {projects.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              onUpdate={(patch) => update(p.id, patch)}
              onDelete={() =>
                persist(projects.filter((x) => x.id !== p.id))
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ProjectCard({
  project,
  onUpdate,
  onDelete,
}: {
  project: Project;
  onUpdate: (patch: Partial<Project>) => void;
  onDelete: () => void;
}) {
  const [taskTitle, setTaskTitle] = useState("");
  const done = project.tasks.filter((t) => t.done).length;

  function addTask() {
    if (!taskTitle.trim()) return;
    const t: Task = {
      id: crypto.randomUUID(),
      title: taskTitle.trim(),
      done: false,
    };
    onUpdate({ tasks: [...project.tasks, t] });
    setTaskTitle("");
  }

  function toggleTask(id: string) {
    onUpdate({
      tasks: project.tasks.map((t) =>
        t.id === id ? { ...t, done: !t.done } : t
      ),
    });
  }

  function removeTask(id: string) {
    onUpdate({ tasks: project.tasks.filter((t) => t.id !== id) });
  }

  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center gap-3">
        <input
          value={project.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          className="min-w-0 flex-1 truncate bg-transparent text-base font-semibold text-white outline-none focus:text-violet-200"
        />
        <select
          value={project.status}
          onChange={(e) =>
            onUpdate({ status: e.target.value as ProjectStatus })
          }
          className="rounded-md border border-white/10 bg-black/40 px-2 py-1 text-xs text-gray-200 outline-none"
        >
          {(Object.keys(STATUS_META) as ProjectStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </select>
        <button
          onClick={onDelete}
          className="rounded-md border border-white/10 px-2 py-1 text-xs text-gray-500 hover:bg-rose-500/20 hover:text-rose-300"
        >
          削除
        </button>
      </div>

      <div className="mb-3 flex items-center gap-2">
        <Badge color={STATUS_META[project.status].color}>
          {STATUS_META[project.status].label}
        </Badge>
        {project.tasks.length > 0 && (
          <span className="text-xs text-gray-500">
            タスク {done}/{project.tasks.length} 完了
          </span>
        )}
      </div>

      <textarea
        value={project.description}
        onChange={(e) => onUpdate({ description: e.target.value })}
        placeholder="メモ・説明…"
        rows={2}
        className="mb-3 w-full resize-y rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-gray-200 outline-none placeholder:text-gray-600 focus:border-white/25"
      />

      <div className="space-y-1.5">
        {project.tasks.map((t) => (
          <div key={t.id} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={t.done}
              onChange={() => toggleTask(t.id)}
              className="accent-violet-500"
            />
            <span
              className={`flex-1 text-sm ${
                t.done ? "text-gray-600 line-through" : "text-gray-200"
              }`}
            >
              {t.title}
            </span>
            <button
              onClick={() => removeTask(t.id)}
              className="text-xs text-gray-600 hover:text-rose-400"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      <div className="mt-2 flex gap-2">
        <input
          value={taskTitle}
          onChange={(e) => setTaskTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addTask()}
          placeholder="+ タスクを追加"
          className="flex-1 rounded-md border border-white/10 bg-black/20 px-2.5 py-1.5 text-sm text-gray-100 outline-none placeholder:text-gray-600 focus:border-white/25"
        />
      </div>
    </Card>
  );
}
