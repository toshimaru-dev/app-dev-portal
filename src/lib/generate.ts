import type { GeneratedPost, Platform, Settings } from "./types";
import { runAgent } from "./api";

const PLATFORM_GUIDE: Record<Platform, string> = {
  x: [
    "プラットフォーム: X (旧Twitter)",
    "- 本文は日本語。全角で140字前後、最大でも280字以内。",
    "- 冒頭で目を引き、簡潔でパンチのある文体。",
    "- ハッシュタグは2〜4個まで（多用しない）。",
    "- 過度な絵文字は避け、1〜3個程度。",
  ].join("\n"),
  instagram: [
    "プラットフォーム: Instagram",
    "- 本文（キャプション）は日本語。3〜6文程度でストーリー性を持たせる。",
    "- 絵文字を適度に使い、親しみやすく。",
    "- ハッシュタグは8〜15個（末尾にまとめる）。",
    "- 画像が主役になる前提でキャプションを書く。",
  ].join("\n"),
};

export function buildPrompt(params: {
  platform: Platform;
  topic: string;
  tone: string;
  settings: Settings;
}): string {
  const { platform, topic, tone, settings } = params;
  const context = settings.authorContext.trim();

  return [
    "あなたはSNSマーケティングに長けた日本語コピーライターです。",
    "個人開発者のプロダクト告知・開発進捗の投稿を作成します。",
    "",
    context ? `# 発信者・プロダクトの背景\n${context}\n` : "",
    "# 今回の投稿",
    `- 投稿トピック: ${topic}`,
    `- トーン: ${tone || "指定なし（プロダクトに合わせて自然に）"}`,
    "",
    "# プラットフォーム要件",
    PLATFORM_GUIDE[platform],
    "",
    "# 出力形式（厳守）",
    "以下のキーを持つJSONオブジェクトを **1つだけ** 出力してください。",
    "前後に説明文・コードフェンス・マークダウンを付けず、生のJSONのみ。",
    "{",
    '  "postText": "投稿本文（ハッシュタグは含めない）",',
    '  "hashtags": ["#タグ1", "#タグ2"],',
    '  "imageConcept": "添える画像のコンセプト（日本語で1〜2文）",',
    '  "imagePrompt": "画像生成AI用の英語プロンプト（具体的・詳細に）",',
    '  "altText": "画像の代替テキスト（日本語、アクセシビリティ用）"',
    "}",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Extract a JSON object from possibly-noisy model output. */
export function parseGenerated(raw: string): GeneratedPost {
  let text = raw.trim();

  // Strip code fences if present.
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();

  // Fall back to the first {...} block.
  if (!text.startsWith("{")) {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      text = text.slice(start, end + 1);
    }
  }

  const obj = JSON.parse(text);
  return {
    postText: String(obj.postText ?? "").trim(),
    hashtags: Array.isArray(obj.hashtags)
      ? obj.hashtags.map((h: unknown) => String(h).trim()).filter(Boolean)
      : [],
    imageConcept: String(obj.imageConcept ?? "").trim(),
    imagePrompt: String(obj.imagePrompt ?? "").trim(),
    altText: String(obj.altText ?? "").trim(),
  };
}

export async function generatePost(params: {
  platform: Platform;
  topic: string;
  tone: string;
  settings: Settings;
}): Promise<GeneratedPost> {
  const prompt = buildPrompt(params);
  const raw = await runAgent(params.settings.engine, prompt);
  try {
    return parseGenerated(raw);
  } catch (e) {
    throw new Error(
      `生成結果の解析に失敗しました。エンジンの出力:\n\n${raw.slice(0, 800)}`
    );
  }
}
