import {
  ASUKA_PROFILE,
  CHAPTERS,
  INIAD_EVENT_CATALOG,
  SEASON_LENGTH,
  serializeStateMarker,
} from "./story_engine.mjs";
import { getAffectionPhase, getAffectionPhaseLabel } from "./affection_engine.mjs";
import { DIARY_ISSUE_MARKER, PR_REVIEW_BOT_MARKER } from "./github_client.mjs";

export function formatSigned(num) {
  if (num > 0) return `+${num}`;
  return `${num}`;
}

export function formatAffectionTransition(previousScore, nextScore, delta) {
  return `\`${previousScore} → ${nextScore} / 100\`（\`${formatSigned(delta)}\`）`;
}

export function formatDialogueBlockquote(rawDialogue) {
  let cleaned = String(rawDialogue || "").trim();
  const speakerPrefixPattern = /^(?:藤堂\s*明日香|明日香|美咲)\s*[：:]?\s*/u;

  const lines = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      let s = line.replace(speakerPrefixPattern, "");
      if (s.startsWith("「") && s.endsWith("」")) {
        s = s.slice(1, -1).trim();
      }
      return s;
    });

  cleaned = lines.join("\n");
  if (cleaned.startsWith("「") && cleaned.endsWith("」")) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  const quotedLines = cleaned.split("\n");
  if (quotedLines.length === 0 || !quotedLines[0]) {
    return "> 「……」";
  }

  quotedLines[0] = `「${quotedLines[0]}`;
  quotedLines[quotedLines.length - 1] = `${quotedLines[quotedLines.length - 1]}」`;
  return quotedLines.map((l) => `> ${l}`).join("\n");
}

export function wrapCodeBlock(code, lang = "") {
  const text = (code || "").trim();
  if (!text) return "";
  const matches = text.match(/`+/g) || [];
  const maxRun = matches.reduce((max, s) => Math.max(max, s.length), 0);
  const fence = "`".repeat(Math.max(3, maxRun + 1));
  return `${fence}${lang}\n${text}\n${fence}`;
}

function escapeTableCell(text) {
  return String(text || "")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ");
}

export function renderPrReviewComment({
  narrative,
  usedFallback,
  affectionResult,
  lintResult,
  gitContext,
  storyResult,
  diaryIssueNumber,
  repoFullName,
}) {
  const { nextState, chapter, storyEvent, ending, prHistory } = storyResult;

  const praiseMd =
    narrative.praise_points?.length > 0
      ? narrative.praise_points.map((p) => `- ${p}`).join("\n")
      : "- コミットお疲れさまです！";

  const notesMd =
    narrative.technical_notes?.length > 0
      ? narrative.technical_notes.map((n) => `- ${n}`).join("\n")
      : "- 大きな技術的指摘はありませんでした。";

  const breakdownRows =
    affectionResult.breakdown.length > 0
      ? affectionResult.breakdown
          .map(
            (b) =>
              `| ${escapeTableCell(b.reason)} | \`${formatSigned(b.delta)}\` |`
          )
          .join("\n")
      : "| 変動項目なし | `0` |";

  const historySection =
    prHistory.length > 0
      ? [
          "<details>",
          `<summary>このPRのコミット別 好感度推移ログ（全 ${prHistory.length} コミット）</summary>`,
          "",
          "| # | Commit | Lint (C/E/W) | 変化 | 累計好感度 | ルート | イベント |",
          "| :-: | :--- | :-: | :-: | :-: | :--- | :--- |",
          ...prHistory.map(
            (h, idx) =>
              `| ${idx + 1} | \`${h.sha}\` ${escapeTableCell(h.subject)} | ${h.critical}/${h.error}/${h.warning} | \`${formatSigned(h.delta)}\` | **${h.affection} / 100** | \`${h.routeStatus}\` | ${escapeTableCell(h.eventLabel)} |`
          ),
          "",
          "</details>",
        ].join("\n")
      : "";

  const diaryLink =
    diaryIssueNumber && repoFullName
      ? ` ／ **恋愛日誌:** [#${diaryIssueNumber}](https://github.com/${repoFullName}/issues/${diaryIssueNumber})`
      : "";

  const lines = [
    `### Love Sim Code Review — ${ASUKA_PROFILE.name}`,
    `**${ASUKA_PROFILE.affiliation}** ／ **Season ${nextState.season} / Chapter ${chapter.number}**「${chapter.title}」`,
    `**ルート判定:** \`${affectionResult.routeStatus}\` ／ **好感度:** ${formatAffectionTransition(affectionResult.previousAffection, nextState.affection, affectionResult.delta)}・${affectionResult.phaseLabel}`,
    `**対象コミット:** \`${gitContext.shortSha}\` ／ **Lint (${lintResult.source}):** Critical \`${lintResult.counts.critical}\` ・ Error \`${lintResult.counts.error}\` ・ Warning \`${lintResult.counts.warning}\`${diaryLink}`,
    "",
    `#### ${narrative.scene_title}`,
    `*${narrative.stage_direction}*`,
    "",
    formatDialogueBlockquote(narrative.dialogue),
    "",
    "#### 良かった点・改善ポイント",
    praiseMd,
    "",
    "#### Lint・技術的指摘ポイント",
    notesMd,
  ];

  if (narrative.suggested_fix && narrative.suggested_fix.trim()) {
    lines.push("", "#### 修正案", wrapCodeBlock(narrative.suggested_fix));
  }

  if (narrative.next_step_cheer) {
    lines.push("", `> **次の一歩:** ${narrative.next_step_cheer}`);
  }

  if (ending) {
    lines.push("", "---", `### ${ending.title}`, `${ending.summary}`);
  }

  lines.push(
    "",
    "<details>",
    `<summary>好感度スコア計算内訳（イベント: ${storyEvent.label}）</summary>`,
    "",
    "| 項目 | スコア |",
    "| :--- | :-: |",
    breakdownRows,
    "",
    "</details>"
  );

  if (historySection) {
    lines.push("", historySection);
  }

  if (usedFallback) {
    lines.push(
      "",
      "<sub>※ローカルフォールバックモードで生成されました（決定論 Lint スコアリングは通常通り有効）</sub>"
    );
  }

  lines.push("", PR_REVIEW_BOT_MARKER);
  return lines.join("\n");
}

export function renderDiaryIssueBody(state) {
  const chapter =
    CHAPTERS.find((c) => c.number === state.chapter) || CHAPTERS[0];
  const score = typeof state.affection === "number" ? state.affection : 40;
  const phaseLabel = getAffectionPhaseLabel(getAffectionPhase(score));

  const unlockedSet = new Set(state.unlockedEvents || []);
  const eventChecklist = INIAD_EVENT_CATALOG.map((ev) => {
    const mark = unlockedSet.has(ev.id) ? "x" : " ";
    return `- [${mark}] ${ev.label}`;
  }).join("\n");

  const memoriesSection =
    state.recentMemories?.length > 0
      ? state.recentMemories
          .map(
            (m) =>
              `- \`${m.sha}\` **${m.eventLabel}**（好感度 **${m.affection} / 100** / \`${m.routeStatus}\`）`
          )
          .join("\n")
      : "- _まだエピソードの記録はありません_";

  const badgesText =
    state.badges?.length > 0
      ? state.badges.map((b) => `\`${b}\``).join(" ")
      : "_まだ獲得バッジはありません_";

  const endingsSection =
    state.endings?.length > 0
      ? state.endings
          .map(
            (e) =>
              `- **Season ${e.season}**: ${e.title}（最終好感度 **${e.affection} / 100**）`
          )
          .join("\n")
      : "- _まだエンディング未到達です（20コミットで1シーズン完結）_";

  return [
    DIARY_ISSUE_MARKER,
    "# Love Sim 開発恋愛日誌 — 藤堂 明日香（INIAD HUB-1）",
    "",
    "この Issue は `main` ブランチの Git 履歴を汚さずに、コミットごとのストーリーと好感度を記録するための専用ダッシュボードです。",
    "コミットや PR を進めるたびに、この本文のステータスが自動更新され、コメント欄に新しいエピソードが追記されます。",
    "",
    "## ヒロイン・現在のステータス",
    `- **ヒロイン**: ${ASUKA_PROFILE.name}（${ASUKA_PROFILE.affiliation}）`,
    `- **好感度**: **${score} / 100**（${phaseLabel}）`,
    `- **現在の章**: **Season ${state.season} / Chapter ${chapter.number}**「${chapter.title}」`,
    `- **シーズン進捗**: **${state.commitsInSeason} / ${SEASON_LENGTH} コミット**（累計 ${state.totalCommits} コミット）`,
    `- **開発記録**: 連続 ${state.streakDays} 日 ／ 累計エラー解消 ${state.totalFixedErrors} 件 ／ Clean Commit ${state.cleanCommitCount} 回`,
    "",
    `## INIAD イベント回収図鑑（${unlockedSet.size} / ${INIAD_EVENT_CATALOG.length}）`,
    eventChecklist,
    "",
    "## 直近の思い出",
    memoriesSection,
    "",
    "## 獲得バッジ",
    badgesText,
    "",
    "## 到達済みエンディング",
    endingsSection,
    "",
    serializeStateMarker(state),
  ].join("\n");
}

export function renderDiaryEpisodeComment({
  narrative,
  usedFallback,
  affectionResult,
  lintResult,
  gitContext,
  storyResult,
  eventMode,
  prNumber,
  repoFullName,
}) {
  const { nextState, chapter, storyEvent, ending, rolledOverNewSeason } =
    storyResult;

  const commitRef = repoFullName
    ? `[\`${gitContext.shortSha}\`](https://github.com/${repoFullName}/commit/${gitContext.headSha})`
    : `\`${gitContext.shortSha}\``;

  const sourceTag =
    eventMode === "pull_request" && prNumber
      ? repoFullName
        ? `PR [#${prNumber}](https://github.com/${repoFullName}/pull/${prNumber})`
        : `PR #${prNumber}`
      : "`main` push";

  const lines = [
    `### Season ${nextState.season} - Ep.${nextState.commitsInSeason}｜${narrative.scene_title}`,
    `**ヒロイン:** ${ASUKA_PROFILE.name} ／ **契機:** ${sourceTag}（${commitRef}）`,
    `**イベント:** ${storyEvent.label} ／ **Chapter ${chapter.number}:** ${chapter.title}`,
    `**好感度:** ${formatAffectionTransition(affectionResult.previousAffection, nextState.affection, affectionResult.delta)} ／ **ルート:** \`${affectionResult.routeStatus}\` ／ **Lint:** C:\`${lintResult.counts.critical}\` E:\`${lintResult.counts.error}\` W:\`${lintResult.counts.warning}\``,
  ];

  if (rolledOverNewSeason) {
    lines.push(
      "",
      `> **New Season Start!** Season ${nextState.season} が幕を開けました！`
    );
  }

  lines.push(
    "",
    `*${narrative.stage_direction}*`,
    "",
    formatDialogueBlockquote(narrative.dialogue),
    "",
    `**コミット:** \`${gitContext.commitSubject}\``
  );

  if (narrative.praise_points?.length > 0) {
    lines.push(
      "",
      "**良かった点:**",
      ...narrative.praise_points.map((p) => `- ${p}`)
    );
  }

  if (lintResult.findings.length > 0 && narrative.technical_notes?.length > 0) {
    lines.push(
      "",
      "**Lintメモ:**",
      ...narrative.technical_notes.slice(0, 5).map((n) => `- ${n}`)
    );
  }

  if (ending) {
    lines.push(
      "",
      "---",
      `### ${ending.title}`,
      ending.summary,
      "",
      "_次のコミットから自動的に次のシーズン（周回プレイ）が始まります！_"
    );
  }

  if (usedFallback) {
    lines.push("", "<sub>※ローカルフォールバック生成</sub>");
  }

  return lines.join("\n");
}
