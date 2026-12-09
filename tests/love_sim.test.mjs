import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  analyzeLint,
  getRegisteredLintAdapters,
  parseAddedLinesFromDiff,
  registerLintAdapter,
} from "../scripts/lib/lint_analyzer.mjs";
import { calculateAffection } from "../scripts/lib/affection_engine.mjs";
import { loadLoveSimConfig } from "../scripts/lib/config_loader.mjs";
import {
  advanceStory,
  appendMemoryToState,
  clearCustomStoryEventRules,
  createInitialState,
  extractStateFromIssueBody,
  getPreviousLintCounts,
  INIAD_EVENT_CATALOG,
  registerStoryEventRule,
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

test("lint_analyzer detects INIAD security incidents, dependency tangle, and avoids test-file false positives", () => {
  const sampleDiff = [
    "diff --git a/src/login.ts b/src/login.ts",
    "--- a/src/login.ts",
    "+++ b/src/login.ts",
    "@@ -1,2 +1,11 @@",
    " const x = 1;",
    "+import { helper } from '../../../shared/util';",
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
  assert.equal(added.length, 9);

  const result = analyzeLint({ rawDiff: sampleDiff });
  assert.equal(result.source, "builtin");
  assert.equal(result.counts.critical, 4);
  assert.equal(result.counts.error, 2);
  assert.equal(result.counts.warning, 4);
  assert.equal(result.signals.hasSecurityIncident, true);
  assert.equal(result.signals.hasAnyOrEmptyCatch, true);
  assert.equal(result.signals.hasDependencyTangle, true);
  assert.equal(result.signals.hasTodoComment, true);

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

test("story_engine triggers all 7 signature INIAD events for Asuka", () => {
  const state = createInitialState();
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

  // 1. Security incident -> BAD_END & immediate reset to minimum (0) even from 100
  const affSec = calculateAffection({
    currentAffection: 100,
    lintCounts: { critical: 1, error: 0, warning: 0 },
    stats: baseGit.stats,
  });
  assert.equal(affSec.nextAffection, 0);
  assert.equal(affSec.delta, -100);
  assert.equal(affSec.routeStatus, "BAD_END");
  const resSec = advanceStory({
    state,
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

  // 2. Team演習デスマ回避
  const resDeath = advanceStory({
    state,
    affectionResult: calculateAffection({
      currentAffection: 50,
      lintCounts: { critical: 0, error: 1, warning: 1 },
      stats: { ...baseGit.stats, isHugeCommit: true },
    }),
    lintResult: {
      counts: { critical: 0, error: 1, warning: 1 },
      signals: { hasAnyOrEmptyCatch: true },
      findings: [],
      source: "builtin",
    },
    gitContext: { ...baseGit, stats: { ...baseGit.stats, isHugeCommit: true } },
  });
  assert.equal(resDeath.storyEvent.id, "INIAD_TEAM_DEATHMARCH");

  // 3. 科目群選択・履修登録の迷走 (dependency tangle)
  const resCourse = advanceStory({
    state,
    affectionResult: calculateAffection({
      currentAffection: 50,
      lintCounts: { critical: 0, error: 0, warning: 2 },
      stats: baseGit.stats,
    }),
    lintResult: {
      counts: { critical: 0, error: 0, warning: 2 },
      signals: { hasDependencyTangle: true },
      findings: [],
      source: "builtin",
    },
    gitContext: baseGit,
  });
  assert.equal(resCourse.storyEvent.id, "INIAD_COURSE_REGISTRATION_MAZE");

  // 4. 出席確認・締切ギリギリ駆け込み
  const resRush = advanceStory({
    state,
    affectionResult: calculateAffection({
      currentAffection: 50,
      lintCounts: { critical: 0, error: 0, warning: 1 },
      stats: baseGit.stats,
    }),
    lintResult: {
      counts: { critical: 0, error: 0, warning: 1 },
      signals: { hasTodoComment: true },
      findings: [],
      source: "builtin",
    },
    gitContext: { ...baseGit, timeBand: "late_night", jstHour: 2 },
  });
  assert.equal(resRush.storyEvent.id, "INIAD_DEADLINE_RUSH");

  // 5. 赤羽台坂道・キャンパス帰り (critical/error resolved)
  const resWalk = advanceStory({
    state,
    affectionResult: calculateAffection({
      currentAffection: 50,
      lintCounts: { critical: 0, error: 0, warning: 0 },
      previousLintCounts: { critical: 1, error: 0, warning: 0 },
      stats: { ...baseGit.stats, hasTests: true },
    }),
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

  // 6. 必修・演習の「単位落としそう」危機回避 (NORMAL帯でバグ修正・テスト追加により危機脱出)
  const resCredit = advanceStory({
    state,
    affectionResult: calculateAffection({
      currentAffection: 35,
      lintCounts: { critical: 0, error: 0, warning: 0 },
      previousLintCounts: { critical: 0, error: 1, warning: 0 },
      stats: { ...baseGit.stats, hasTests: true, isFixCommit: true },
    }),
    lintResult: {
      counts: { critical: 0, error: 0, warning: 0 },
      signals: {},
      findings: [],
      source: "builtin",
    },
    gitContext: {
      ...baseGit,
      commitSubject: "fix: add edge case tests",
      stats: { ...baseGit.stats, hasTests: true, isFixCommit: true },
    },
    previousLintCounts: { critical: 0, error: 1, warning: 0 },
  });
  assert.equal(resCredit.storyEvent.id, "INIAD_CREDIT_CRISIS_AVOIDED");

  // 7. 生協・学食の購買＆空きコマ雑談 (small steady commit)
  const resCoop = advanceStory({
    state,
    affectionResult: calculateAffection({
      currentAffection: 50,
      lintCounts: { critical: 0, error: 0, warning: 0 },
      stats: baseGit.stats,
    }),
    lintResult: {
      counts: { critical: 0, error: 0, warning: 0 },
      signals: {},
      findings: [],
      source: "builtin",
    },
    gitContext: {
      ...baseGit,
      commitSubject: "chore: refine button copy",
      stats: { ...baseGit.stats, additions: 5, deletions: 2 },
    },
  });
  assert.equal(resCoop.storyEvent.id, "INIAD_COOP_BREAK_CHAT");

  // 8. 深夜(late_night)の通常コミットでも確定で締切イベントにならず、内容に応じたイベントへ進む
  const resLateNightSteady = advanceStory({
    state,
    affectionResult: calculateAffection({
      currentAffection: 45,
      lintCounts: { critical: 0, error: 0, warning: 0 },
      stats: baseGit.stats,
    }),
    lintResult: {
      counts: { critical: 0, error: 0, warning: 0 },
      signals: {},
      findings: [],
      source: "builtin",
    },
    gitContext: {
      ...baseGit,
      timeBand: "late_night",
      jstHour: 3,
      commitSubject: "chore: refine wording",
      stats: { ...baseGit.stats, additions: 5, deletions: 2 },
    },
  });
  assert.equal(resLateNightSteady.storyEvent.id, "INIAD_COOP_BREAK_CHAT");
});

test("story_engine migrates v2 state, tracks unlocked INIAD events, and rolls over season at commit 20", () => {
  const v2Body = [
    "<!-- love-sim-state:START",
    JSON.stringify({
      version: 2,
      activeHeroine: "asuka",
      affection: { asuka: 35, oneesan: 40, kohai: 40 },
    }),
    "love-sim-state:END -->",
  ].join("\n");
  const migrated = extractStateFromIssueBody(v2Body);
  assert.equal(migrated.version, 3);
  assert.equal(migrated.affection, 35);

  let state = createInitialState();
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

  const prSteps = [
    { critical: 0, error: 2, warning: 1 },
    { critical: 0, error: 1, warning: 0 },
    { critical: 0, error: 0, warning: 0 },
  ];

  let lastPrResult;
  for (const counts of prSteps) {
    const prevCounts = getPreviousLintCounts(state, "pull_request", "42");
    const aff = calculateAffection({
      currentAffection: state.affection,
      lintCounts: counts,
      previousLintCounts: prevCounts,
      stats: baseGitContext.stats,
    });
    lastPrResult = advanceStory({
      state,
      affectionResult: aff,
      lintResult: { counts, signals: {}, findings: [], source: "builtin" },
      gitContext: baseGitContext,
      eventMode: "pull_request",
      prNumber: "42",
      previousLintCounts: prevCounts,
    });
    state = appendMemoryToState(lastPrResult.nextState, {
      sha: "1234567",
      eventLabel: lastPrResult.storyEvent.label,
      sceneTitle: "テストシーン",
      affection: lastPrResult.nextState.affection,
      routeStatus: aff.routeStatus,
      summary: "テスト会話",
    });
  }

  assert.equal(lastPrResult.prHistory.length, 3);
  assert.ok(state.unlockedEvents.includes("INIAD_TEAM_DEATHMARCH"));
  assert.ok(state.unlockedEvents.includes("INIAD_CREDIT_CRISIS_AVOIDED"));

  const issueBody = renderDiaryIssueBody(state);
  assert.match(issueBody, new RegExp(`INIAD イベント回収図鑑（2 / ${INIAD_EVENT_CATALOG.length}）`));
  const restored = extractStateFromIssueBody(issueBody);
  assert.equal(restored.totalCommits, 3);
  assert.equal(restored.unlockedEvents.length, 2);

  let endingResult = null;
  while (state.commitsInSeason < SEASON_LENGTH) {
    const aff = calculateAffection({
      currentAffection: state.affection,
      lintCounts: { critical: 0, error: 0, warning: 0 },
      previousLintCounts: state.lastLintCounts,
      stats: baseGitContext.stats,
    });
    endingResult = advanceStory({
      state,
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
  assert.match(endingResult.ending.title, /TRUE END.*吟風/);

  const season2Start = advanceStory({
    state,
    affectionResult: calculateAffection({
      currentAffection: state.affection,
      lintCounts: { critical: 0, error: 0, warning: 0 },
      previousLintCounts: state.lastLintCounts,
      stats: baseGitContext.stats,
    }),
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

test("prompt_builder & renderer enforce INIAD lore rules, numeric affection, and clean quotes", () => {
  const formatted = formatDialogueBlockquote(
    "明日香「ちょっと待ってよ！」\n明日香「一緒に直そ！」"
  );
  assert.equal(formatted, "> 「ちょっと待ってよ！\n> 一緒に直そ！」");

  const fenced = wrapCodeBlock("```js\nconst a = 1;\n```", "md");
  assert.ok(fenced.startsWith("````md\n"));

  const state = createInitialState();
  const lintResult = {
    source: "builtin",
    hasEslintReport: false,
    counts: { critical: 0, error: 0, warning: 0 },
    signals: {},
    findings: [],
  };
  const affectionResult = calculateAffection({
    currentAffection: state.affection,
    lintCounts: lintResult.counts,
    previousLintCounts: null,
    stats: { isGoodCommitMessage: true },
  });
  const gitContext = {
    headSha: "abcdef1234567890",
    shortSha: "abcdef1",
    commitSubject: "chore: polish copy",
    commitTimestamp: "2026-12-09T12:30:00+09:00",
    timeBand: "daytime",
    jstHour: 12,
    files: [{ path: "src/app.js", additions: 5, deletions: 2 }],
    diffExcerpt: "+const label = 'ok';",
    stats: {
      filesChanged: 1,
      additions: 5,
      deletions: 2,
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
    affectionResult,
    lintResult,
    gitContext,
    eventMode: "pull_request",
    prNumber: "7",
  });

  const sysPrompt = buildPsychologicalSafetySystemPrompt({
    affectionResult,
    storyEvent: storyResult.storyEvent,
    chapter: storyResult.chapter,
    ending: null,
    recentMemories: [],
    hasEslintReport: false,
    gitContext,
  });
  assert.match(sysPrompt, /吟風/);
  assert.match(sysPrompt, /糖朝カフェ/);
  assert.match(sysPrompt, /油淋鶏/);
  assert.match(sysPrompt, /2食/);
  assert.match(sysPrompt, /カッコ書きの解説は絶対に付けない/);
  assert.match(sysPrompt, /外部Linterは未実行/);

  const lateNightPrompt = buildPsychologicalSafetySystemPrompt({
    affectionResult,
    storyEvent: storyResult.storyEvent,
    chapter: storyResult.chapter,
    ending: null,
    recentMemories: [],
    hasEslintReport: false,
    gitContext: { ...gitContext, timeBand: "late_night", jstHour: 3 },
  });
  assert.match(lateNightPrompt, /各自の自宅（Discord通話中）/);
  assert.match(lateNightPrompt, /深夜の外出・合流・閉館後施設にいる描写は絶対に書かない/);

  const userPrompt = buildUserPrompt({
    eventMode: "pull_request",
    prNumber: "7",
    gitContext,
    lintResult,
    affectionResult,
    storyEvent: storyResult.storyEvent,
    hasPreviousCommit: false,
  });
  assert.match(userPrompt, /組み込み静的チェッカーのみ（ESLint 未実行）/);

  const { narrative, usedFallback } = buildFallbackNarrative({
    affectionResult,
    lintResult,
    gitContext,
    storyEvent: storyResult.storyEvent,
    ending: null,
  });

  const prComment = renderPrReviewComment({
    narrative,
    usedFallback,
    affectionResult,
    lintResult,
    gitContext,
    storyResult,
    diaryIssueNumber: 3,
    repoFullName: "owner/repo",
  });
  assert.match(prComment, /### Love Sim Code Review : 藤堂 明日香（とうどう あすか）/);
  assert.match(prComment, /`40 → 52 \/ 100`/);
  assert.match(prComment, /生協で焼きそば/);
  assert.doesNotMatch(prComment, /ルート判定:/);
  assert.doesNotMatch(prComment, /Chapter \d/);
  assert.doesNotMatch(prComment, /[█░]/);

  const episodeComment = renderDiaryEpisodeComment({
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
  assert.match(episodeComment, /Ep\.1/);
  assert.doesNotMatch(episodeComment, /ルート:/);
  assert.doesNotMatch(episodeComment, /Chapter \d/);
});

test("extensibility: supports Ruff/Biome/custom lint adapters, love-sim.config.json, and custom story event rules", () => {
  assert.ok(getRegisteredLintAdapters().includes("eslint"));
  assert.ok(getRegisteredLintAdapters().includes("ruff"));
  assert.ok(getRegisteredLintAdapters().includes("biome"));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "love-sim-ext-"));
  const ruffPath = path.join(tmpDir, "ruff-report.json");
  const biomePath = path.join(tmpDir, "biome-report.json");
  const customPath = path.join(tmpDir, "custom-report.json");
  const configPath = path.join(tmpDir, "love-sim.config.json");

  fs.writeFileSync(
    ruffPath,
    JSON.stringify([
      {
        filename: "app.py",
        code: "S105",
        location: { row: 10 },
        message: "Possible hardcoded password",
      },
    ]),
    "utf8"
  );
  fs.writeFileSync(
    biomePath,
    JSON.stringify({
      diagnostics: [
        {
          category: "lint/suspicious/noExplicitAny",
          severity: "warning",
          location: { path: { file: "src/index.ts" }, span: [4] },
          description: "Unexpected any.",
        },
      ],
    }),
    "utf8"
  );
  fs.writeFileSync(
    customPath,
    JSON.stringify([{ file: "src/index.ts", line: 1, message: "Custom check" }]),
    "utf8"
  );
  fs.writeFileSync(
    configPath,
    JSON.stringify({
      seasonLength: 10,
      initialAffection: 55,
      scoringRules: { cleanCommitBonus: 15 },
      extraLintRules: [
        {
          id: "custom/no-alert",
          severity: "warning",
          regex: "\\balert\\(",
          message: "Avoid window.alert in production.",
        },
      ],
      llm: { provider: "github-models", model: "gpt-4.1-mini" },
    }),
    "utf8"
  );

  registerLintAdapter("custom-tool", (json) =>
    json.map((item) => ({
      source: "custom-tool",
      severity: "warning",
      category: "general",
      ruleId: "custom-tool/rule",
      file: item.file,
      line: item.line,
      message: item.message,
    }))
  );

  const cfg = loadLoveSimConfig({ cwd: tmpDir });
  assert.equal(cfg.seasonLength, 10);
  assert.equal(cfg.initialAffection, 55);
  assert.equal(cfg.scoringRules.cleanCommitBonus, 15);
  assert.equal(cfg.llm.provider, "github-models");

  const lintResult = analyzeLint({
    rawDiff: "diff --git a/src/index.ts b/src/index.ts\n--- a/src/index.ts\n+++ b/src/index.ts\n@@ -1,0 +1,1 @@\n+alert('hi');\n",
    reports: { ruff: ruffPath, biome: biomePath, "custom-tool": customPath },
    extraRules: cfg.extraLintRules,
    cwd: tmpDir,
  });

  fs.rmSync(tmpDir, { recursive: true, force: true });

  assert.equal(lintResult.counts.critical, 1); // ruff S105
  assert.equal(lintResult.counts.warning, 3); // biome any + custom-tool + extraRule alert

  registerStoryEventRule({
    id: "CUSTOM_CIRCLE_EVENT",
    match: (ctx) => ctx.gitContext.commitSubject.includes("[circle]"),
    build: () => ({
      id: "CUSTOM_CIRCLE_EVENT",
      label: "サークル限定イベント",
      situation: "アドベントカレンダー公開記念イベント",
      sampleLine: "記事の公開おめでとう！",
    }),
  });

  const aff = calculateAffection({
    currentAffection: cfg.initialAffection,
    lintCounts: { critical: 0, error: 0, warning: 0 },
    rules: cfg.scoringRules,
  });
  assert.equal(aff.nextAffection, 70); // 55 + 15

  const story = advanceStory({
    state: createInitialState(cfg.initialAffection),
    affectionResult: aff,
    lintResult: { counts: { critical: 0, error: 0, warning: 0 }, signals: {}, findings: [] },
    gitContext: {
      headSha: "1111111",
      shortSha: "1111111",
      commitSubject: "[circle] publish advent post",
      commitTimestamp: "2026-12-09T15:00:00+09:00",
      timeBand: "daytime",
      jstHour: 15,
      stats: { additions: 5, deletions: 0 },
    },
    seasonLength: cfg.seasonLength,
    initialAffection: cfg.initialAffection,
  });
  clearCustomStoryEventRules();

  assert.equal(story.storyEvent.id, "CUSTOM_CIRCLE_EVENT");
});
