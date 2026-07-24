import { useEffect, useState } from "react";
import type { Draft, GeneratedPost, Platform, Settings } from "../lib/types";
import { generatePost } from "../lib/generate";
import { loadJson, saveJson } from "../lib/api";
import { Badge, Card, CopyButton } from "../components/ui";

const TONE_PRESETS = [
  "ワクワク・熱量高め",
  "落ち着いた・実直",
  "カジュアル・親しみやすい",
  "プロフェッショナル",
  "ユーモアを交えて",
];

export function SnsGenerator({ settings }: { settings: Settings }) {
  const [platform, setPlatform] = useState<Platform>("x");
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState(TONE_PRESETS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedPost | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadJson<Draft[]>("drafts", []).then(setDrafts);
  }, []);

  const fullText = result
    ? [result.postText, "", result.hashtags.join(" ")].join("\n").trim()
    : "";

  async function onGenerate() {
    if (!topic.trim()) {
      setError("投稿トピックを入力してください。");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    setSaved(false);
    try {
      const post = await generatePost({ platform, topic, tone, settings });
      setResult(post);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  async function onSaveDraft() {
    if (!result) return;
    const draft: Draft = {
      ...result,
      id: crypto.randomUUID(),
      platform,
      topic,
      tone,
      createdAt: new Date().toISOString(),
    };
    const next = [draft, ...drafts];
    setDrafts(next);
    await saveJson("drafts", next);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  async function onDeleteDraft(id: string) {
    const next = drafts.filter((d) => d.id !== id);
    setDrafts(next);
    await saveJson("drafts", next);
  }

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-1 text-xl font-semibold text-white">SNS投稿ジェネレーター</h1>
      <p className="mb-5 text-sm text-gray-400">
        トピックを入力すると、{settings.engine} が投稿文と画像案を提案します。手動投稿用にコピーできます。
      </p>

      <Card className="mb-6 p-5">
        {/* platform toggle */}
        <div className="mb-4 flex gap-2">
          {(["x", "instagram"] as Platform[]).map((p) => (
            <button
              key={p}
              onClick={() => setPlatform(p)}
              className={`rounded-lg px-3 py-1.5 text-sm transition ${
                platform === p
                  ? "bg-white/15 text-white"
                  : "bg-white/5 text-gray-400 hover:bg-white/10"
              }`}
            >
              {p === "x" ? "𝕏 (Twitter)" : "📸 Instagram"}
            </button>
          ))}
        </div>

        <label className="mb-1 block text-xs font-medium text-gray-400">
          投稿トピック
        </label>
        <textarea
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="例: 開発中のタスク管理アプリに、AIによる自動優先度付け機能を追加した"
          rows={3}
          className="mb-4 w-full resize-y rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-gray-100 outline-none placeholder:text-gray-600 focus:border-white/25"
        />

        <label className="mb-1 block text-xs font-medium text-gray-400">
          トーン
        </label>
        <div className="mb-4 flex flex-wrap gap-2">
          {TONE_PRESETS.map((t) => (
            <button
              key={t}
              onClick={() => setTone(t)}
              className={`rounded-full px-3 py-1 text-xs transition ${
                tone === t
                  ? "bg-violet-500/25 text-violet-200"
                  : "bg-white/5 text-gray-400 hover:bg-white/10"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <button
          onClick={onGenerate}
          disabled={loading}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "生成中…（数十秒かかることがあります）" : "投稿案を生成"}
        </button>
      </Card>

      {error && (
        <Card className="mb-6 border-rose-500/30 bg-rose-500/5 p-4">
          <div className="mb-1 text-sm font-medium text-rose-300">エラー</div>
          <pre className="whitespace-pre-wrap break-words text-xs text-rose-200/80">
            {error}
          </pre>
        </Card>
      )}

      {result && (
        <Card className="mb-6 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">生成結果</h2>
            <div className="flex gap-2">
              <button
                onClick={onSaveDraft}
                className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-gray-200 hover:bg-white/10"
              >
                {saved ? "✓ 保存済" : "下書き保存"}
              </button>
            </div>
          </div>

          <Field label="投稿本文＋ハッシュタグ" copyText={fullText}>
            <p className="whitespace-pre-wrap text-sm text-gray-100">
              {result.postText}
            </p>
            {result.hashtags.length > 0 && (
              <p className="mt-2 text-sm text-sky-300">
                {result.hashtags.join(" ")}
              </p>
            )}
            <p className="mt-2 text-[11px] text-gray-500">
              本文 {result.postText.length} 文字
            </p>
          </Field>

          <Field label="画像コンセプト" copyText={result.imageConcept}>
            <p className="text-sm text-gray-200">{result.imageConcept}</p>
          </Field>

          <Field
            label="画像生成AI用プロンプト（英語）"
            copyText={result.imagePrompt}
          >
            <p className="text-sm text-gray-300">{result.imagePrompt}</p>
          </Field>

          <Field label="代替テキスト (alt)" copyText={result.altText}>
            <p className="text-sm text-gray-300">{result.altText}</p>
          </Field>
        </Card>
      )}

      {/* drafts */}
      <h2 className="mb-3 mt-8 text-sm font-semibold text-gray-300">
        下書き一覧（{drafts.length}）
      </h2>
      {drafts.length === 0 ? (
        <p className="text-sm text-gray-600">保存された下書きはありません。</p>
      ) : (
        <div className="space-y-3">
          {drafts.map((d) => (
            <Card key={d.id} className="p-4">
              <div className="mb-2 flex items-center gap-2">
                <Badge color={d.platform === "x" ? "blue" : "violet"}>
                  {d.platform === "x" ? "X" : "Instagram"}
                </Badge>
                <span className="text-[11px] text-gray-500">
                  {new Date(d.createdAt).toLocaleString("ja-JP")}
                </span>
                <div className="ml-auto flex gap-2">
                  <CopyButton
                    text={[d.postText, "", d.hashtags.join(" ")].join("\n").trim()}
                  />
                  <button
                    onClick={() => onDeleteDraft(d.id)}
                    className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-gray-400 hover:bg-rose-500/20 hover:text-rose-300"
                  >
                    削除
                  </button>
                </div>
              </div>
              <p className="whitespace-pre-wrap text-sm text-gray-200">
                {d.postText}
              </p>
              {d.hashtags.length > 0 && (
                <p className="mt-1 text-xs text-sky-300/80">
                  {d.hashtags.join(" ")}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  copyText,
  children,
}: {
  label: string;
  copyText: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-4 rounded-lg border border-white/10 bg-black/20 p-3">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs font-medium text-gray-400">{label}</span>
        <CopyButton text={copyText} />
      </div>
      {children}
    </div>
  );
}
