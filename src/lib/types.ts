export type Engine = "claude" | "codex";

export type Platform = "x" | "instagram";

export interface Settings {
  engine: Engine;
  /** 自分・プロダクトの説明。投稿生成のトーンや文脈に使う */
  authorContext: string;
}

export const DEFAULT_SETTINGS: Settings = {
  engine: "claude",
  authorContext: "",
};

export interface GeneratedPost {
  postText: string;
  hashtags: string[];
  imageConcept: string;
  imagePrompt: string;
  altText: string;
}

export interface Draft extends GeneratedPost {
  id: string;
  platform: Platform;
  topic: string;
  tone: string;
  createdAt: string; // ISO
}

export type ProjectStatus = "idea" | "developing" | "released" | "paused";

export interface Task {
  id: string;
  title: string;
  done: boolean;
}

export interface Project {
  id: string;
  name: string;
  status: ProjectStatus;
  description: string;
  tasks: Task[];
  createdAt: string;
}
