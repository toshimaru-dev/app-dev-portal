import { invoke } from "@tauri-apps/api/core";
import type { Engine } from "./types";

export interface EngineStatus {
  claude: boolean;
  codex: boolean;
}

export function checkEngines(): Promise<EngineStatus> {
  return invoke<EngineStatus>("check_engines");
}

/** Run the local CLI agent (claude / codex) with a prompt. Returns stdout text. */
export function runAgent(engine: Engine, prompt: string): Promise<string> {
  return invoke<string>("run_agent", { engine, prompt });
}

// --- typed JSON store on top of the Rust key/value commands ---------------

async function storeGet(name: string): Promise<string> {
  return invoke<string>("store_get", { name });
}

async function storeSet(name: string, contents: string): Promise<void> {
  return invoke<void>("store_set", { name, contents });
}

export async function loadJson<T>(name: string, fallback: T): Promise<T> {
  const raw = await storeGet(name);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function saveJson<T>(name: string, value: T): Promise<void> {
  await storeSet(name, JSON.stringify(value, null, 2));
}
