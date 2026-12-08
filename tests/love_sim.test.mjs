import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { analyzeLint, parseAddedLinesFromDiff } from "../scripts/lib/lint_analyzer.mjs";
import { calculateAffection } from "../scripts/lib/affection_engine.mjs";
import {
  advanceStory,
  appendMemoryToState,
  createInitialState,
  extractStateFromIssueBody,
  getPreviousLintCounts,
  resolveHeroine,
  SEASON_LENGTH,
} from "../scripts/lib/story_engine.mjs";
import {
  buildFallbackNarrative,
  buildPsychologicalSafetySystemPrompt,
  buildUserPrompt,
} from "../scripts/lib/prompt_builder.mjs";
import {
  formatDialogueBlockquote,
  renderDiaryEpisodeComment,
  renderDiaryIssueBody,
  renderPrReviewComment,
  wrapCodeBlock,
} from "../scripts/lib/renderer.mjs";

test("lint_analyzer detects INIAD security incidents (secret, SQLi, plaintext password, eval) and avoids test-file false positives", () => {
  const sampleDiff = [
    "diff --git a/src/login.ts b/src/login.ts",
    "--- a/src/login.ts",
    "+++ b/src/login.ts",
    "@@ -1,2 +1,10 @@",
    " const x = 1;",
    "+const apiKey = \"super_secret_token_value_12345\";",
    "+const q = `SELECT * FROM users WHERE email = '${email}'`;",
    "+if (password === user.password) return true;",
    "+eval(userInput);",
    "+debugger;",
    "+try { run(); } catch (e) {}",
    "+console.log(x);",
    "+const val: any = x; // TODO fix later",
  ].join("\n");

  const added = parseAddedLinesFromDiff(sampleDiff);
  assert.equal(added.length, 8);

  const result = analyzeLint({ rawDiff: sampleDiff });
  assert.equal(result.source, "builtin");
  assert.equal(result.counts.critical, 4);
  assert.equal(result.counts.error, 2);
  assert.equal(result.counts.warning, 3);
  assert.equal(result.signals.hasSecurityIncident, true);
  assert.equal(result.signals.hasAnyOrEmptyCatch, true);
  assert.equal(result.signals.hasTodoComment, true);

  // Test files should NOT false-positive on fixture eval/SQL examples
  const testFileDiff = [
    "diff --git a/tests/sample.test.mjs b/tests/sample.test.mjs",
    "--- a/tests/sample.test.mjs",
    "+++ b/tests/sample.test.mjs",
    "@@ -1,1 +1,3 @@",
    "+const fixture = \"+eval(userInput);\";",
    "+const sqlFixture = \"SELECT * FROM users WHERE id = ${id}\";",
  ].join("\n");
  const testResult = analyzeLint({ rawDiff: testFileDiff });
  assert.equal(testResult.counts.critical, 0);
  assert.equal(testResult.counts.error, 0);
});

test("lint_analyzer merges ESLint JSON report and deduplicates overlapping rules", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "love-sim-test-"));
  const reportPath = path.join(tmpDir, "eslint-report.json");
  const filePath = path.join(tmpDir, "src", "demo.js");

  fs.writeFileSync(
    reportPath,
    JSON.stringify([
      {
        filePath,
        messages: [
          { ruleId: "no-eval", severity: 2, line: 2, message: "eval can be harmful." },
          { ruleId: "no-unused-vars", severity: 2, line: 3, message: "'foo' is defined but never used." },
          { ruleId: "no-console", severity: 1, line: 4, message: "Unexpected console statement." },
        ],
      },
    ]),
    "utf8"
  );

  const sampleDiff = [
    "diff --git a/src/demo.js b/src/demo.js",
    "--- a/src/demo.js",
    "+++ b/src/demo.js",
    "@@ -1,1 +1,4 @@",
    " const a = 1;",
    "+eval('1+1');",
    "+const foo = 2;",
    "+console.log(a);",
  ].join("\n");

  const result = analyzeLint({
    rawDiff: sampleDiff,
    eslintReportPath: reportPath,
    changedFiles: [{ path: "src/demo.js" }],
    cwd: tmpDir,
  });

  fs.rmSync(tmpDir, { recursive: true, force: true });

  assert.equal(result.source, "eslint+builtin");
  assert.equal(result.counts.critical, 1);
  assert.equal(result.counts.error, 1);
  assert.equal(result.counts.warning, 1);
});

test("story_engine triggers all 4 signature INIAD events for Asuka", () => {
  const baseGit = {
    headSha: "1234567890abcdef",
    shortSha: "1234567",
    commitSubject: "feat: update module",
    commitMessage: "feat: update module",
    commitTimestamp: "2026-12-09T14:00:00+09:00",
    timeBand: "daytime",
    jstHour: 14,
    files: [{ path: "src/app.ts", additions: 10, deletions: 2 }],
    diffExcerpt: "+const ok = true;",
    stats: {
      filesChanged: 1,
      additions: 10,
      deletions: 2,
      hasTests: false,
      hasDocs: false,
      isRefactor: false,
      isFixCommit: false,
      isHugeCommit: false,
      isGoodCommitMessage: true,
    },
  };

  // Event ④: Security incident -> BAD_END
  const state1 = createInitialState("asuka");
  const affSec = calculateAffection({
    currentAffection: 50,
    lintCounts: { critical: 1, error: 0, warning: 0 },
    stats: baseGit.stats,
  });
  assert.equal(affSec.routeStatus, "BAD_END");
  const resSec = advanceStory({
    state: state1,
    heroineId: "asuka",
    affectionResult: affSec,
    lintResult: {
      counts: { critical: 1, error: 0, warning: 0 },
      signals: { hasSecurityIncident: true },
      findings: [],
      source: "builtin",
    },
    gitContext: baseGit,
  });
  assert.equal(resSec.storyEvent.id, "SECURITY_INCIDENT_BAD_END");

  // Event ①: Team演習デスマ回避 (huge PR or any/empty-catch)
  const affDeath = calculateAffection({
    currentAffection: 50,
    lintCounts: { critical: 0, error: 1, warning: 1 },
    stats: { ...baseGit.stats, isHugeCommit: true },
  });
  const resDeath = advanceStory({
    state: state1,
    heroineId: "asuka",
    affectionResult: affDeath,
    lintResult: {
      counts: { critical: 0, error: 1, warning: 1 },
      signals: { hasAnyOrEmptyCatch: true },
      findings: [],
      source: "builtin",
    },
    gitContext: { ...baseGit, stats: { ...baseGit.stats, isHugeCommit: true } },
  });
  assert.equal(resDeath.storyEvent.id, "INIAD_TEAM_DEATHMARCH");

  // Event ②: 出席確認・締切ギリギリ駆け込み (late night or TODO)
  const affRush = calculateAffection({
    currentAffection: 50,
    lintCounts: { critical: 0, error: 0, warning: 1 },
    stats: baseGit.stats,
  });
  const resRush = advanceStory({
    state: state1,
    heroineId: "asuka",
    affectionResult: affRush,
    lintResult: {
      counts: { critical: 0, error: 0, warning: 1 },
      signals: { hasTodoComment: true },
      findings: [],
      source: "builtin",
    },
    gitContext: { ...baseGit, timeBand: "late_night", jstHour: 2 },
  });
  assert.equal(resRush.storyEvent.id, "INIAD_DEADLINE_RUSH");

  // Event ③: 赤羽台坂道・キャンパス帰り (fixing previous errors -> recovery dere!)
  const affWalk = calculateAffection({
    currentAffection: 50,
    lintCounts: { critical: 0, error: 0, warning: 0 },
    previousLintCounts: { critical: 1, error: 0, warning: 0 },
    stats: { ...baseGit.stats, hasTests: true },
  });
  const resWalk = advanceStory({
    state: state1,
    heroineId: "asuka",
    affectionResult: affWalk,
    lintResult: {
      counts: { critical: 0, error: 0, warning: 0 },
      signals: {},
      findings: [],
      source: "builtin",
    },
    gitContext: { ...baseGit, stats: { ...baseGit.stats, hasTests: true } },
    previousLintCounts: { critical: 1, error: 0, warning: 0 },
  });
  assert.equal(resWalk.storyEvent.id, "AKABANEDAI_WALK_HOME");
  assert.ok(affWalk.delta > 25);
});

test("story_engine persists v2 state with memories, migrates v1 tsundere state, and rolls over season at commit 20", () => {
  // v1 migration test
  const v1Body = [
    "<!-- love-sim-state:START",
    JSON.stringify({
      version: 1,
      activeHeroine: "tsundere",
      affection: { tsundere: 62, oneesan: 40, kohai: 40 },
    }),
    "love-sim-state:END -->",
  ].join("\n");
  const migrated = extractStateFromIssueBody(v1Body);
  assert.equal(migrated.activeHeroine, "asuka");
  assert.equal(migrated.affection.asuka, 62);

  let state = createInitialState("asuka");
  const baseGitContext = {
    headSha: "1234567890abcdef1234567890abcdef12345678",
    shortSha: "1234567",
    commitSubject: "feat: implement clean feature",
    commitMessage: "feat: implement clean feature",
    commitTimestamp: "2026-12-09T10:00:00+09:00",
    timeBand: "morning",
    jstHour: 10,
    files: [{ path: "src/index.js", additions: 10, deletions: 2 }],
    diffExcerpt: "+const ok = true;",
    stats: {
      filesChanged: 1,
      additions: 10,
      deletions: 2,
      hasTests: true,
      hasDocs: false,
      isRefactor: false,
      isFixCommit: false,
      isHugeCommit: false,
      isGoodCommitMessage: true,
    },
  };

  // 3 PR commits: Error -> Partial Fix -> All Clear
  const prSteps = [
    { critical: 0, error: 2, warning: 1 },
    { critical: 0, error: 1, warning: 0 },
    { critical: 0, error: 0, warning: 0 },
  ];

  let lastPrResult;
  for (const counts of prSteps) {
    const prevCounts = getPreviousLintCounts(state, "pull_request", "42");
    const aff = calculateAffection({
      currentAffection: state.affection.asuka,
      lintCounts: counts,
      previousLintCounts: prevCounts,
      stats: baseGitContext.stats,
    });
    lastPrResult = advanceStory({
      state,
      heroineId: "asuka",
      affectionResult: aff,
      lintResult: { counts, signals: {}, findings: [], source: "builtin" },
      gitContext: baseGitContext,
      eventMode: "pull_request",
      prNumber: "42",
      previousLintCounts: prevCounts,
    });
    state = appendMemoryToState(lastPrResult.nextState, {
      sha: "1234567",
      heroine: "asuka",
      eventLabel: lastPrResult.storyEvent.label,
      sceneTitle: "テストシーン",
      affection: lastPrResult.nextState.affection.asuka,
      routeStatus: aff.routeStatus,
      summary: "テスト会話",
    });
  }

  assert.equal(lastPrResult.prHistory.length, 3);
  assert.equal(lastPrResult.storyEvent.id, "AKABANEDAI_WALK_HOME");
  assert.equal(state.recentMemories.length, 3);

  const issueBody = renderDiaryIssueBody(state);
  const restored = extractStateFromIssueBody(issueBody);
  assert.equal(restored.totalCommits, 3);
  assert.equal(restored.recentMemories.length, 3);

  // Advance to Season 1 ending (commit 20)
  let endingResult = null;
  while (state.commitsInSeason < SEASON_LENGTH) {
    const aff = calculateAffection({
      currentAffection: state.affection.asuka,
      lintCounts: { critical: 0, error: 0, warning: 0 },
      previousLintCounts: state.lastLintCounts,
      stats: baseGitContext.stats,
    });
    endingResult = advanceStory({
      state,
      heroineId: "asuka",
      affectionResult: aff,
      lintResult: {
        counts: { critical: 0, error: 0, warning: 0 },
        signals: {},
        findings: [],
        source: "builtin",
      },
      gitContext: baseGitContext,
      eventMode: "push",
    });
    state = endingResult.nextState;
  }

  assert.equal(endingResult.seasonCompleted, true);
  assert.match(endingResult.ending.title, /TRUE END/);

  // 21st commit rolls over to Season 2
  const affNext = calculateAffection({
    currentAffection: state.affection.asuka,
    lintCounts: { critical: 0, error: 0, warning: 0 },
    previousLintCounts: state.lastLintCounts,
    stats: baseGitContext.stats,
  });
  const season2Start = advanceStory({
    state,
    heroineId: "asuka",
    affectionResult: affNext,
    lintResult: {
      counts: { critical: 0, error: 0, warning: 0 },
      signals: {},
      findings: [],
      source: "builtin",
    },
    gitContext: baseGitContext,
    eventMode: "push",
  });
  assert.equal(season2Start.rolledOverNewSeason, true);
  assert.equal(season2Start.nextState.season, 2);
  assert.equal(season2Start.nextState.commitsInSeason, 1);
});

test("resolveHeroine maps tsundere alias to asuka and supports PR labels & auto mode", () => {
  assert.equal(resolveHeroine({ envHeroine: "tsundere" }), "asuka");
  assert.equal(
    resolveHeroine({
      prLabels: [{ name: "heroine:oneesan" }],
      envHeroine: "asuka",
    }),
    "oneesan"
  );
  assert.equal(
    resolveHeroine({
      envHeroine: "auto",
      stats: { hasTests: true },
    }),
    "kohai"
  );
});

test("renderer uses numeric affection display and sanitizes duplicate quotes / multiline dialogue", () => {
  const formatted = formatDialogueBlockquote(
    "明日香「ちょっと待ってよ！」\n明日香「一緒に直そ！」",
    "明日香"
  );
  assert.equal(formatted, "> 「ちょっと待ってよ！\n> 一緒に直そ！」");

  const fenced = wrapCodeBlock("```js\nconst a = 1;\n```", "md");
  assert.ok(fenced.startsWith("````md\n"));
  assert.ok(fenced.endsWith("\n````"));

  const state = createInitialState("asuka");
  const lintResult = {
    source: "builtin",
    counts: { critical: 0, error: 1, warning: 0 },
    signals: {},
    findings: [
      {
        source: "builtin",
        severity: "error",
        ruleId: "builtin/debugger-statement",
        file: "src/app.js",
        line: 12,
        message: "デバッグ用の `debugger` 文が残っています。",
      },
    ],
  };
  const affectionResult = calculateAffection({
    currentAffection: state.affection.asuka,
    lintCounts: lintResult.counts,
    previousLintCounts: null,
    stats: { isGoodCommitMessage: true },
  });
  const gitContext = {
    headSha: "abcdef1234567890",
    shortSha: "abcdef1",
    commitSubject: "feat: add handler",
    commitTimestamp: "2026-12-09T02:00:00+09:00",
    timeBand: "late_night",
    jstHour: 2,
    files: [{ path: "src/app.js", additions: 5, deletions: 0 }],
    diffExcerpt: "+debugger;",
    stats: {
      filesChanged: 1,
      additions: 5,
      deletions: 0,
      hasTests: false,
      hasDocs: false,
      isRefactor: false,
      isFixCommit: false,
      isHugeCommit: false,
      isGoodCommitMessage: true,
    },
  };
  const storyResult = advanceStory({
    state,
    heroineId: "asuka",
    affectionResult,
    lintResult,
    gitContext,
    eventMode: "pull_request",
    prNumber: "7",
  });

  const sysPrompt = buildPsychologicalSafetySystemPrompt({
    heroineId: "asuka",
    affectionResult,
    storyEvent: storyResult.storyEvent,
    chapter: storyResult.chapter,
    ending: null,
    recentMemories: [],
  });
  assert.match(sysPrompt, /藤堂 明日香/);
  assert.match(sysPrompt, /INIAD HUB-1/);
  assert.match(sysPrompt, /話者名/);

  const userPrompt = buildUserPrompt({
    eventMode: "pull_request",
    prNumber: "7",
    gitContext,
    lintResult,
    affectionResult,
    storyEvent: storyResult.storyEvent,
    hasPreviousCommit: false,
  });
  assert.match(userPrompt, /初回コミットのため比較対象なし/);

  const { narrative, usedFallback } = buildFallbackNarrative({
    heroineId: "asuka",
    affectionResult,
    lintResult,
    gitContext,
    storyEvent: storyResult.storyEvent,
    ending: null,
  });

  const prComment = renderPrReviewComment({
    heroineId: "asuka",
    narrative,
    usedFallback,
    affectionResult,
    lintResult,
    gitContext,
    storyResult,
    diaryIssueNumber: 3,
    repoFullName: "owner/repo",
  });
  assert.match(prComment, /`40 → 30 \/ 100`/);
  assert.doesNotMatch(prComment, /[█░]/);

  const issueBody = renderDiaryIssueBody(storyResult.nextState);
  assert.match(issueBody, /\*\*30 \/ 100\*\*/);
  assert.match(issueBody, /\*\*1 \/ 20 コミット\*\*/);
  assert.doesNotMatch(issueBody, /[█░]/);

  const episodeComment = renderDiaryEpisodeComment({
    heroineId: "asuka",
    narrative,
    usedFallback,
    affectionResult,
    lintResult,
    gitContext,
    storyResult,
    eventMode: "pull_request",
    prNumber: "7",
    repoFullName: "owner/repo",
  });
  assert.match(episodeComment, /藤堂 明日香/);
  assert.match(episodeComment, /`40 → 30 \/ 100`/);
});
