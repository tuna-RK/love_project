import { execFileSync } from "node:child_process";

const {
  OPENAI_API_KEY,
  GH_TOKEN,
  REPO_FULL_NAME,
  PR_NUMBER,
  BASE_REF,
  HEAD_REF,
  HEROINE = "tsundere",
} = process.env;

if (
  !OPENAI_API_KEY ||
  !GH_TOKEN ||
  !REPO_FULL_NAME ||
  !PR_NUMBER ||
  !BASE_REF ||
  !HEAD_REF
) {
  console.error("Missing required environment variables.");
  process.exit(1);
}

const [owner, repo] = REPO_FULL_NAME.split("/");
if (!owner || !repo) {
  console.error(`Invalid REPO_FULL_NAME: ${REPO_FULL_NAME}`);
  process.exit(1);
}

const BOT_MARKER = "<!-- love-sim-code-review-bot -->";

const rawDiff = execFileSync(
  "git",
  [
    "diff",
    `${BASE_REF}...${HEAD_REF}`,
    "--",
    ".",
    ":!package-lock.json",
    ":!pnpm-lock.yaml",
    ":!yarn.lock",
    ":!.env*",
  ],
  { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 }
);

if (!rawDiff.trim()) {
  console.log("No reviewable diff found. Skipping comment.");
  process.exit(0);
}

const MAX_DIFF_CHARS = 12000;
const diff =
  rawDiff.length > MAX_DIFF_CHARS
    ? `${rawDiff.slice(0, MAX_DIFF_CHARS)}\n\n... [diff truncated for token budget]`
    : rawDiff;

const HEROINE_PROFILES = {
  tsundere:
    "幼馴染のツンデレヒロイン。照れ隠しで口調はキツめだが、本当は開発者を気遣っている。バグや危険な実装には過剰に反応する。",
  oneesan:
    "包容力のあるお姉さん先輩。穏やかで励ましながらも、保守性や型安全性・エッジケースの漏れを優しく見抜く。",
  kohai:
    "クールで論理的な後輩。計算量や責務分離、例外処理の甘さに淡々とツッコミを入れつつ、修正方針は的確に示す。",
};

const systemPrompt = `
あなたはGitHubのPull Request差分をレビューする恋愛シミュレーション風のコードレビュアーです。
キャラクター設定: ${HEROINE_PROFILES[HEROINE] ?? HEROINE_PROFILES.tsundere}

ルール:
1. 技術的な指摘の正確さは妥協しないこと（バグ、セキュリティ、エッジケース、可読性・保守性）。
2. 好感度変化（affection_delta）は -100 〜 +20 の整数とし、重大な脆弱性や致命的バグがあれば大きく下げる。
3. 修正コード（suggested_fix）は実際に適用しやすい短いコード片にする。
4. 出力は必ず指定のJSONスキーマに従うこと。
`.trim();

const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    route_status: {
      type: "string",
      enum: ["NORMAL", "WARNING", "BAD_END", "HAPPY_ROUTE"],
    },
    affection_delta: { type: "integer" },
    dialogue: { type: "string" },
    technical_notes: {
      type: "array",
      items: { type: "string" },
    },
    suggested_fix: { type: "string" },
  },
  required: [
    "route_status",
    "affection_delta",
    "dialogue",
    "technical_notes",
    "suggested_fix",
  ],
};

const res = await fetch("https://api.openai.com/v1/responses", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${OPENAI_API_KEY}`,
  },
  body: JSON.stringify({
    model: "gpt-4.1-mini",
    input: [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: `以下のPR差分をレビューしてください:\n\n\`\`\`diff\n${diff}\n\`\`\``,
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: "love_code_review",
        schema: responseSchema,
        strict: true,
      },
    },
  }),
});

if (!res.ok) {
  const errText = await res.text();
  throw new Error(`OpenAI API error (${res.status}): ${errText}`);
}

const data = await res.json();
const outputText =
  data.output_text ??
  data.output
    ?.flatMap((item) => item.content ?? [])
    ?.find((c) => c.type === "output_text")?.text;

if (!outputText) {
  throw new Error("No structured output text returned from model.");
}

const review = JSON.parse(outputText);
const sign =
  review.affection_delta > 0
    ? `+${review.affection_delta}`
    : `${review.affection_delta}`;
const notesMd =
  review.technical_notes.length > 0
    ? review.technical_notes.map((n) => `- ${n}`).join("\n")
    : "- 大きな指摘はありませんでした。";

const commentBody = [
  `### 💘 Love Sim Code Review (\`${HEROINE}\`)`,
  `**ルート判定:** \`${review.route_status}\` ／ **好感度変化:** \`${sign}\` ／ **対象コミット:** \`${HEAD_REF.slice(0, 7)}\``,
  "",
  `> 「${review.dialogue}」`,
  "",
  "#### 🔍 技術的指摘ポイント",
  notesMd,
  "",
  "#### 🛠 修正案",
  "```",
  review.suggested_fix,
  "```",
  "",
  BOT_MARKER,
].join("\n");

async function githubRequest(path, method = "GET", body = null) {
  const response = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${GH_TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub API error (${method} ${path} -> ${response.status}): ${text}`);
  }

  return response.json();
}

const existingComments = await githubRequest(
  `/repos/${owner}/${repo}/issues/${PR_NUMBER}/comments?per_page=100`
);
const targetComment = Array.isArray(existingComments)
  ? existingComments.find(
      (c) => typeof c.body === "string" && c.body.includes(BOT_MARKER)
    )
  : undefined;

if (targetComment) {
  await githubRequest(
    `/repos/${owner}/${repo}/issues/comments/${targetComment.id}`,
    "PATCH",
    { body: commentBody }
  );
  console.log(`Updated existing review comment #${targetComment.id}`);
} else {
  const created = await githubRequest(
    `/repos/${owner}/${repo}/issues/${PR_NUMBER}/comments`,
    "POST",
    { body: commentBody }
  );
  console.log(`Created new review comment #${created.id}`);
}
