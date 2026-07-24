import { useEffect, useState } from "react";
import { Sidebar, type PageId } from "./components/Sidebar";
import { Dashboard } from "./pages/Dashboard";
import { SnsGenerator } from "./pages/SnsGenerator";
import { Projects } from "./pages/Projects";
import { SettingsPage } from "./pages/Settings";
import { checkEngines, loadJson, saveJson, type EngineStatus } from "./lib/api";
import { DEFAULT_SETTINGS, type Settings } from "./lib/types";

export default function App() {
  const [page, setPage] = useState<PageId>("dashboard");
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [engineStatus, setEngineStatus] = useState<EngineStatus | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadJson<Settings>("settings", DEFAULT_SETTINGS).then((s) => {
      setSettings({ ...DEFAULT_SETTINGS, ...s });
      setReady(true);
    });
    checkEngines()
      .then(setEngineStatus)
      .catch(() => setEngineStatus(null));
  }, []);

  function updateSettings(s: Settings) {
    setSettings(s);
    saveJson("settings", s);
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden">
      <Sidebar page={page} onNavigate={setPage} engineStatus={engineStatus} />
      <main className="flex-1 overflow-y-auto p-8">
        {!ready ? null : page === "dashboard" ? (
          <Dashboard engineStatus={engineStatus} onNavigate={setPage} />
        ) : page === "sns" ? (
          <SnsGenerator settings={settings} />
        ) : page === "projects" ? (
          <Projects />
        ) : (
          <SettingsPage
            settings={settings}
            onChange={updateSettings}
            engineStatus={engineStatus}
          />
        )}
      </main>
    </div>
  );
}
