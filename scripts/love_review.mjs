import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { collectGitContext } from "./lib/git_context.mjs";
import { analyzeLint } from "./lib/lint_analyzer.mjs";
import { calculateAffection } from "./lib/affection_engine.mjs";
import { loadLoveSimConfig } from "./lib/config_loader.mjs";
import {
  advanceStory,
  appendMemoryToState,
  createInitialState,
  extractStateFromIssueBody,
  getPreviousLintCounts,
} from "./lib/story_engine.mjs";
import { generateNarrative } from "./lib/prompt_builder.mjs";
import {
  renderDiaryEpisodeComment,
  renderDiaryIssueBody,
  renderPrReviewComment,
} from "./lib/renderer.mjs";
import { GitHubClient } from "./lib/github_client.mjs";

function appendStepSummary(markdown) {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) return;
  try {
    fs.appendFileSync(summaryPath, `${markdown}\n\n`, "utf8");
  } catch (err) {
    console.warn(`Failed to write GITHUB_STEP_SUMMARY: ${err.message}`);
  }
}

export async function runLoveSim(env = process.env) {
  const {
    OPENAI_API_KEY = "",
    OPENAI_MODEL = "",
    LLM_PROVIDER = "",
    LLM_BASE_URL = "",
    GH_TOKEN = "",
    REPO_FULL_NAME = "",
    EVENT_NAME = "push",
    PR_NUMBER = "",
    BASE_REF = "",
    HEAD_REF = "HEAD",
    ESLINT_REPORT_PATH = "eslint-report.json",
    RUFF_REPORT_PATH = "ruff-report.json",
    BIOME_REPORT_PATH = "biome-report.json",
    TARGET_REPO_DIR = process.cwd(),
    LOVE_SIM_CONFIG_PATH = "love-sim.config.json",
    DRY_RUN = "false",
  } = env;

  const isDryRun = DRY_RUN === "true" || DRY_RUN === "1";
  const eventMode =
    EVENT_NAME === "pull_request" && PR_NUMBER ? "pull_request" : "push";

  const config = loadLoveSimConfig({
    cwd: TARGET_REPO_DIR,
    configPath: LOVE_SIM_CONFIG_PATH,
  });

  const [owner, repo] = REPO_FULL_NAME.split("/");
  const canUseGitHub = Boolean(!isDryRun && GH_TOKEN && owner && repo);
  const gh = canUseGitHub
    ? new GitHubClient({ token: GH_TOKEN, owner, repo })
    : null;

  // 1. Collect git diff & development metadata
  const gitContext = collectGitContext({
    baseRef: BASE_REF,
    headRef: HEAD_REF,
    eventMode,
    cwd: TARGET_REPO_DIR,
  });

  if (!gitContext.rawDiff.trim() && gitContext.stats.filesChanged === 0) {
    console.log("No reviewable diff found. Skipping Love Sim update.");
    return { skipped: true };
  }

  // 2. Load persistent story state from dedicated Diary Issue (without polluting main branch)
  let diaryIssue = null;
  let currentState = createInitialState(config.initialAffection);

  if (gh) {
    try {
      diaryIssue = await gh.findDiaryIssue();
      if (diaryIssue) {
        currentState = extractStateFromIssueBody(
          diaryIssue.body,
          config.initialAffection
        );
      }
    } catch (err) {
      console.warn(
        `Could not read GitHub state (continuing with ephemeral state): ${err.message}`
      );
    }
  }

  // 3. Deterministic Lint & static check analysis (multi-linter adapter registry)
  const resolveReportPath = (p) =>
    p ? (path.isAbsolute(p) ? p : path.join(TARGET_REPO_DIR, p)) : "";

  const lintResult = analyzeLint({
    rawDiff: gitContext.rawDiff,
    reports: {
      eslint: resolveReportPath(ESLINT_REPORT_PATH),
      ruff: resolveReportPath(RUFF_REPORT_PATH),
      biome: resolveReportPath(BIOME_REPORT_PATH),
    },
    extraRules: config.extraLintRules,
    changedFiles: gitContext.files,
    cwd: TARGET_REPO_DIR,
  });

  // 4. Deterministic affection scoring (severity penalties + fix bonuses + hygiene bonuses)
  const previousLintCounts = getPreviousLintCounts(
    currentState,
    eventMode,
    PR_NUMBER
  );
  const affectionResult = calculateAffection({
    currentAffection: currentState.affection,
    lintCounts: lintResult.counts,
    previousLintCounts,
    stats: gitContext.stats,
    rules: config.scoringRules,
  });

  // 5. Advance Asuka's INIAD story (chapters, 7 INIAD events, badges, endings, PR timeline)
  const storyResult = advanceStory({
    state: currentState,
    affectionResult,
    lintResult,
    gitContext,
    eventMode,
    prNumber: PR_NUMBER || null,
    previousLintCounts,
    seasonLength: config.seasonLength,
    initialAffection: config.initialAffection,
  });

  // 6. Generate psychological-safety narrative (OpenAI / GitHub Models / OpenAI-compatible / Fallback)
  const { narrative, usedFallback } = await generateNarrative({
    provider: LLM_PROVIDER || config.llm.provider,
    apiKey: OPENAI_API_KEY,
    ghToken: GH_TOKEN,
    baseUrl: LLM_BASE_URL || config.llm.baseUrl,
    model: OPENAI_MODEL || config.llm.model,
    dryRun: isDryRun,
    eventMode,
    prNumber: PR_NUMBER || null,
    gitContext,
    lintResult,
    affectionResult,
    storyEvent: storyResult.storyEvent,
    chapter: storyResult.chapter,
    ending: storyResult.ending,
    recentMemories: currentState.recentMemories || [],
    hasPreviousCommit: Boolean(previousLintCounts),
  });

  // Persist short memory of this episode so future commits stay narratively connected
  storyResult.nextState = appendMemoryToState(storyResult.nextState, {
    sha: gitContext.shortSha,
    eventLabel: storyResult.storyEvent.label,
    sceneTitle: narrative.scene_title,
    affection: storyResult.nextState.affection,
    routeStatus: affectionResult.routeStatus,
    summary: narrative.dialogue,
  });

  // 7. Persist state & post outputs (Diary Issue + PR comment if pull_request)
  const diaryBody = renderDiaryIssueBody(storyResult.nextState, {
    seasonLength: config.seasonLength,
  });
  let diaryIssueNumber = diaryIssue?.number || null;

  const diaryEpisodeBody = renderDiaryEpisodeComment({
    narrative,
    usedFallback,
    affectionResult,
    lintResult,
    gitContext,
    storyResult,
    eventMode,
    prNumber: PR_NUMBER || null,
    repoFullName: REPO_FULL_NAME,
  });

  if (gh) {
    try {
      if (!diaryIssue) {
        const created = await gh.createDiaryIssue(diaryBody);
        diaryIssueNumber = created.number;
        console.log(`Created dedicated Love Sim Diary Issue #${diaryIssueNumber}`);
      } else {
        await gh.updateIssueBody(diaryIssue.number, diaryBody);
        diaryIssueNumber = diaryIssue.number;
        console.log(`Updated Love Sim Diary Issue #${diaryIssueNumber}`);
      }

      await gh.postIssueComment(diaryIssueNumber, diaryEpisodeBody);
      console.log(`Posted new episode to Diary Issue #${diaryIssueNumber}`);
    } catch (err) {
      console.warn(
        `Could not write Diary Issue (possibly restricted Fork PR token): ${err.message}`
      );
    }
  }

  const prCommentBody =
    eventMode === "pull_request"
      ? renderPrReviewComment({
          narrative,
          usedFallback,
          affectionResult,
          lintResult,
          gitContext,
          storyResult,
          diaryIssueNumber,
          repoFullName: REPO_FULL_NAME,
        })
      : null;

  if (gh && eventMode === "pull_request" && PR_NUMBER && prCommentBody) {
    try {
      await gh.upsertPrReviewComment(PR_NUMBER, prCommentBody);
      console.log(`Upserted Love Sim review comment on PR #${PR_NUMBER}`);
    } catch (err) {
      console.warn(
        `Could not post PR comment (falling back to Job Summary only): ${err.message}`
      );
    }
  }

  // Always write to GitHub Actions Step Summary
  appendStepSummary(prCommentBody || diaryEpisodeBody);

  if (isDryRun) {
    console.log("========== DRY RUN OUTPUT ==========");
    console.log(prCommentBody || diaryEpisodeBody);
    console.log("====================================");
  }

  return {
    skipped: false,
    config,
    lintResult,
    affectionResult,
    storyResult,
    narrative,
    usedFallback,
    prCommentBody,
    diaryIssueBody: diaryBody,
    diaryEpisodeBody,
  };
}

const isDirectExecution =
  Boolean(process.argv[1]) &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectExecution) {
  runLoveSim().catch((err) => {
    console.error(
      `Love Sim encountered an unexpected error: ${err.stack || err.message}`
    );
    if (process.env.LOVE_SIM_STRICT === "true") {
      process.exit(1);
    }
  });
}
