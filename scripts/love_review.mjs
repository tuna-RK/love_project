import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { collectGitContext } from "./lib/git_context.mjs";
import { analyzeLint } from "./lib/lint_analyzer.mjs";
import { calculateAffection } from "./lib/affection_engine.mjs";
import {
  advanceStory,
  appendMemoryToState,
  createInitialState,
  extractStateFromIssueBody,
  getPreviousLintCounts,
  resolveHeroine,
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
    OPENAI_MODEL = "gpt-4.1-mini",
    GH_TOKEN = "",
    REPO_FULL_NAME = "",
    EVENT_NAME = "push",
    PR_NUMBER = "",
    BASE_REF = "",
    HEAD_REF = "HEAD",
    HEROINE = "",
    ESLINT_REPORT_PATH = "eslint-report.json",
    DRY_RUN = "false",
  } = env;

  const isDryRun = DRY_RUN === "true" || DRY_RUN === "1";
  const eventMode =
    EVENT_NAME === "pull_request" && PR_NUMBER ? "pull_request" : "push";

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
  });

  if (!gitContext.rawDiff.trim() && gitContext.stats.filesChanged === 0) {
    console.log("No reviewable diff found. Skipping Love Sim update.");
    return { skipped: true };
  }

  // 2. Load persistent story state from dedicated Diary Issue (without polluting main branch)
  let diaryIssue = null;
  let currentState = createInitialState(HEROINE || "asuka");
  let prLabels = [];

  if (gh) {
    try {
      diaryIssue = await gh.findDiaryIssue();
      if (diaryIssue) {
        currentState = extractStateFromIssueBody(
          diaryIssue.body,
          HEROINE || "asuka"
        );
      }
      if (eventMode === "pull_request" && PR_NUMBER) {
        prLabels = await gh.getPullRequestLabels(PR_NUMBER);
      }
    } catch (err) {
      console.warn(
        `Could not read GitHub state (continuing with ephemeral state): ${err.message}`
      );
    }
  }

  // 3. Resolve active heroine
  const heroineId = resolveHeroine({
    prLabels,
    envHeroine: HEROINE,
    stateHeroine: currentState.activeHeroine,
    stats: gitContext.stats,
    timeBand: gitContext.timeBand,
  });

  // 4. Deterministic Lint & static check analysis
  const lintResult = analyzeLint({
    rawDiff: gitContext.rawDiff,
    eslintReportPath: ESLINT_REPORT_PATH,
    changedFiles: gitContext.files,
  });

  // 5. Deterministic affection scoring (severity penalties + fix bonuses + hygiene bonuses)
  const previousLintCounts = getPreviousLintCounts(
    currentState,
    eventMode,
    PR_NUMBER
  );
  const currentAffection = currentState.affection?.[heroineId] ?? 40;
  const affectionResult = calculateAffection({
    currentAffection,
    lintCounts: lintResult.counts,
    previousLintCounts,
    stats: gitContext.stats,
  });

  // 6. Advance story (chapters, events, badges, season endings, PR timeline)
  const storyResult = advanceStory({
    state: currentState,
    heroineId,
    affectionResult,
    lintResult,
    gitContext,
    eventMode,
    prNumber: PR_NUMBER || null,
    previousLintCounts,
  });

  // 7. Generate psychological-safety narrative (OpenAI API with deterministic local fallback)
  const { narrative, usedFallback } = await generateNarrative({
    apiKey: OPENAI_API_KEY,
    model: OPENAI_MODEL,
    dryRun: isDryRun,
    heroineId,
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
    heroine: heroineId,
    eventLabel: storyResult.storyEvent.label,
    sceneTitle: narrative.scene_title,
    affection: storyResult.nextState.affection[heroineId],
    routeStatus: affectionResult.routeStatus,
    summary: narrative.dialogue,
  });

  // 8. Persist state & post outputs (Diary Issue + PR comment if pull_request)
  const diaryBody = renderDiaryIssueBody(storyResult.nextState);
  let diaryIssueNumber = diaryIssue?.number || null;

  const diaryEpisodeBody = renderDiaryEpisodeComment({
    heroineId,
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
          heroineId,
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

  // Always write to GitHub Actions Step Summary so users can view it even without PR/Issue write perms
  appendStepSummary(prCommentBody || diaryEpisodeBody);

  if (isDryRun) {
    console.log("========== DRY RUN OUTPUT ==========");
    console.log(prCommentBody || diaryEpisodeBody);
    console.log("====================================");
  }

  return {
    skipped: false,
    heroineId,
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

// Run when invoked directly via CLI (`node scripts/love_review.mjs`)
const isDirectExecution =
  Boolean(process.argv[1]) &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectExecution) {
  runLoveSim().catch((err) => {
    console.error(`Love Sim encountered an unexpected error: ${err.stack || err.message}`);
    // Do not break user CI for a fun hobby action unless explicitly strict
    if (process.env.LOVE_SIM_STRICT === "true") {
      process.exit(1);
    }
  });
}
