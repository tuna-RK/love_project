import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { analyzeLint, parseAddedLinesFromDiff } from "../scripts/lib/lint_analyzer.mjs";
import { calculateAffection } from "../scripts/lib/affection_engine.mjs";
import {
  advanceStory,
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
  renderDiaryEpisodeComment,
  renderDiaryIssueBody,
  renderPrReviewComment,
  wrapCodeBlock,
} from "../scripts/lib/renderer.mjs";

test("lint_analyzer detects critical, error, and warning findings from diff", () => {
  const sampleDiff = [
    "diff --git a/src/app.ts b/src/app.ts",
    "--- a/src/app.ts",
    "+++ b/src/app.ts",
    "@@ -1,2 +1,8 @@",
    " const x = 1;",
    "+const apiKey = \"super_secret_token_value_12345\";",
    "+eval(userInput);",
    "+debugger;",
    "+try { run(); } catch (e) {}",
    "+console.log(x);",
    "+const val: any = x; // TODO fix later",
  ].join("\n");

  const added = parseAddedLinesFromDiff(sampleDiff);
  assert.equal(added.length, 6);

  const result = analyzeLint({ rawDiff: sampleDiff });
  assert.equal(result.source, "builtin");
  assert.equal(result.counts.critical, 2);
  assert.equal(result.counts.error, 2);
  assert.equal(result.counts.warning, 3);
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
  assert.equal(result.counts.critical, 1); // no-eval elevated & builtin/dangerous-eval deduplicated
  assert.equal(result.counts.error, 1); // no-unused-vars
  assert.equal(result.counts.warning, 1); // no-console deduplicated against builtin/console-log
});

test("affection_engine penalizes errors and strongly rewards fixing them in subsequent commits", () => {
  // Commit 1: 2 lint errors -> affection drops, WARNING route
  const commit1 = calculateAffection({
    currentAffection: 50,
    lintCounts: { critical: 0, error: 2, warning: 1 },
    previousLintCounts: null,
    stats: { isGoodCommitMessage: true },
  });
  assert.equal(commit1.routeStatus, "WARNING");
  assert.ok(commit1.delta < 0);

  // Commit 2: Both errors resolved, clean commit + tests -> big recovery bonus!
  const commit2 = calculateAffection({
    currentAffection: commit1.nextAffection,
    lintCounts: { critical: 0, error: 0, warning: 0 },
    previousLintCounts: { critical: 0, error: 2, warning: 1 },
    stats: { hasTests: true, isGoodCommitMessage: true },
  });
  assert.ok(commit2.delta > 20);
  assert.ok(commit2.nextAffection > 50);
  assert.equal(commit2.fixedCounts.error, 2);
  assert.equal(commit2.isCleanCommit, true);
});

test("story_engine persists state cleanly in Diary Issue body and completes 20-commit season rollover", () => {
  let state = createInitialState("tsundere");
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

  // Simulate 3 PR commits: Error -> Partial Fix -> All Clear
  const prSteps = [
    { critical: 0, error: 2, warning: 1 },
    { critical: 0, error: 1, warning: 0 },
    { critical: 0, error: 0, warning: 0 },
  ];

  let lastPrResult;
  for (const counts of prSteps) {
    const prevCounts = getPreviousLintCounts(state, "pull_request", "42");
    const aff = calculateAffection({
      currentAffection: state.affection.tsundere,
      lintCounts: counts,
      previousLintCounts: prevCounts,
      stats: baseGitContext.stats,
    });
    lastPrResult = advanceStory({
      state,
      heroineId: "tsundere",
      affectionResult: aff,
      lintResult: { counts, findings: [], source: "builtin" },
      gitContext: baseGitContext,
      eventMode: "pull_request",
      prNumber: "42",
      previousLintCounts: prevCounts,
    });
    state = lastPrResult.nextState;
  }

  assert.equal(lastPrResult.prHistory.length, 3);
  assert.equal(lastPrResult.storyEvent.id, "ERROR_REDEMPTION");

  // Round-trip state through Diary Issue markdown
  const issueBody = renderDiaryIssueBody(state);
  const restored = extractStateFromIssueBody(issueBody);
  assert.equal(restored.totalCommits, 3);
  assert.equal(restored.prStates["42"].history.length, 3);

  // Advance to end of Season 1 (commit 20)
  let endingResult = null;
  while (state.commitsInSeason < SEASON_LENGTH) {
    const aff = calculateAffection({
      currentAffection: state.affection.tsundere,
      lintCounts: { critical: 0, error: 0, warning: 0 },
      previousLintCounts: state.lastLintCounts,
      stats: baseGitContext.stats,
    });
    endingResult = advanceStory({
      state,
      heroineId: "tsundere",
      affectionResult: aff,
      lintResult: { counts: { critical: 0, error: 0, warning: 0 }, findings: [], source: "builtin" },
      gitContext: baseGitContext,
      eventMode: "push",
    });
    state = endingResult.nextState;
  }

  assert.equal(endingResult.seasonCompleted, true);
  assert.ok(endingResult.ending);
  assert.equal(state.endings.length, 1);

  // Next commit (21st) should smoothly roll over to Season 2
  const affNext = calculateAffection({
    currentAffection: state.affection.tsundere,
    lintCounts: { critical: 0, error: 0, warning: 0 },
    previousLintCounts: state.lastLintCounts,
    stats: baseGitContext.stats,
  });
  const season2Start = advanceStory({
    state,
    heroineId: "tsundere",
    affectionResult: affNext,
    lintResult: { counts: { critical: 0, error: 0, warning: 0 }, findings: [], source: "builtin" },
    gitContext: baseGitContext,
    eventMode: "push",
  });
  assert.equal(season2Start.rolledOverNewSeason, true);
  assert.equal(season2Start.nextState.season, 2);
  assert.equal(season2Start.nextState.commitsInSeason, 1);
});

test("resolveHeroine prioritizes PR labels and supports auto mode", () => {
  assert.equal(
    resolveHeroine({
      prLabels: [{ name: "bug" }, { name: "heroine:oneesan" }],
      envHeroine: "tsundere",
    }),
    "oneesan"
  );
  assert.equal(
    resolveHeroine({
      prLabels: [],
      envHeroine: "auto",
      stats: { hasTests: true },
    }),
    "kohai"
  );
});

test("prompt_builder & renderer maintain psychological safety constraints and safe Markdown fencing", () => {
  const fenced = wrapCodeBlock("```js\nconst a = 1;\n```", "md");
  assert.ok(fenced.startsWith("````md\n"));
  assert.ok(fenced.endsWith("\n````"));

  const state = createInitialState("oneesan");
  const lintResult = {
    source: "builtin",
    counts: { critical: 0, error: 1, warning: 0 },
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
    currentAffection: state.affection.oneesan,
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
    heroineId: "oneesan",
    affectionResult,
    lintResult,
    gitContext,
    eventMode: "pull_request",
    prNumber: "7",
  });

  const sysPrompt = buildPsychologicalSafetySystemPrompt({
    heroineId: "oneesan",
    affectionResult,
    storyEvent: storyResult.storyEvent,
    chapter: storyResult.chapter,
    ending: null,
  });
  assert.match(sysPrompt, /PSYCHOLOGICAL SAFETY GUARDRAILS/);
  assert.match(sysPrompt, /TECHNICAL FIDELITY CONSTRAINTS/);
  assert.match(sysPrompt, /<untrusted_code_diff>/);

  const userPrompt = buildUserPrompt({
    eventMode: "pull_request",
    prNumber: "7",
    gitContext,
    lintResult,
    affectionResult,
    storyEvent: storyResult.storyEvent,
  });
  assert.match(userPrompt, /builtin\/debugger-statement/);

  const { narrative, usedFallback } = buildFallbackNarrative({
    heroineId: "oneesan",
    affectionResult,
    lintResult,
    gitContext,
    storyEvent: storyResult.storyEvent,
    ending: null,
  });

  const prComment = renderPrReviewComment({
    heroineId: "oneesan",
    narrative,
    usedFallback,
    affectionResult,
    lintResult,
    gitContext,
    storyResult,
    diaryIssueNumber: 1,
    repoFullName: "owner/repo",
  });
  assert.match(prComment, /このPRのコミット別 好感度推移ログ/);
  assert.match(prComment, /好感度スコア計算内訳/);
  assert.match(prComment, /<!-- love-sim-code-review-bot -->/);

  const episodeComment = renderDiaryEpisodeComment({
    heroineId: "oneesan",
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
  assert.match(episodeComment, /Season 1 - Ep\.1/);
});
