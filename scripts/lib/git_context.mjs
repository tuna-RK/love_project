import { execFileSync } from "node:child_process";

const ZERO_SHA = "0000000000000000000000000000000000000000";
const MAX_DIFF_CHARS = 8000;

const DIFF_EXCLUDES = [
  ":!package-lock.json",
  ":!pnpm-lock.yaml",
  ":!yarn.lock",
  ":!.env*",
  ":!eslint-report.json",
];

function runGit(args, cwd) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  });
}

function classifyTimeBand(isoDate) {
  const date = isoDate ? new Date(isoDate) : new Date();
  // Convert to JST (+09:00) for consistent Japanese dev time-of-day reactions
  const jstHour = (date.getUTCHours() + 9) % 24;
  if (jstHour >= 23 || jstHour <= 4) return { band: "late_night", hour: jstHour };
  if (jstHour >= 5 && jstHour <= 10) return { band: "morning", hour: jstHour };
  if (jstHour >= 11 && jstHour <= 17) return { band: "daytime", hour: jstHour };
  return { band: "evening", hour: jstHour };
}

function parseNumstat(numstatText) {
  const files = [];
  let additions = 0;
  let deletions = 0;

  for (const line of numstatText.split("\n")) {
    if (!line.trim()) continue;
    const parts = line.split("\t");
    if (parts.length < 3) continue;
    const added = parts[0] === "-" ? 0 : Number.parseInt(parts[0], 10) || 0;
    const deleted = parts[1] === "-" ? 0 : Number.parseInt(parts[1], 10) || 0;
    const filePath = parts.slice(2).join("\t");
    files.push({ path: filePath, additions: added, deletions: deleted });
    additions += added;
    deletions += deleted;
  }

  return { files, additions, deletions };
}

function isGoodCommitMessage(message) {
  const firstLine = (message || "").split("\n")[0].trim();
  if (!firstLine) return false;
  if (/^(wip|tmp|test|fix|update|a+|asdf|\.+)$/i.test(firstLine)) return false;
  const conventional = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore)(\(.+\))?:\s+\S+/.test(
    firstLine
  );
  return conventional || firstLine.length >= 12;
}

export function collectGitContext({
  baseRef,
  headRef = "HEAD",
  eventMode = "push",
  cwd = process.cwd(),
} = {}) {
  const effectiveHead = headRef || "HEAD";
  const hasValidBase = Boolean(baseRef && baseRef !== ZERO_SHA);

  let diffRangeArgs;
  if (hasValidBase) {
    diffRangeArgs =
      eventMode === "pull_request"
        ? [`${baseRef}...${effectiveHead}`]
        : [`${baseRef}..${effectiveHead}`];
  } else {
    // Initial commit or missing base SHA: diff against empty tree
    const emptyTree = "4b825dc642cb6eb9a060e54bf8d69288fbee4904";
    diffRangeArgs = [emptyTree, effectiveHead];
  }

  let rawDiff = "";
  let numstatText = "";
  try {
    rawDiff = runGit(["diff", ...diffRangeArgs, "--", ".", ...DIFF_EXCLUDES], cwd);
    numstatText = runGit(
      ["diff", "--numstat", ...diffRangeArgs, "--", ".", ...DIFF_EXCLUDES],
      cwd
    );
  } catch {
    // Fallback if baseRef is not reachable (e.g. shallow history or force push)
    rawDiff = runGit(
      ["show", "--format=", effectiveHead, "--", ".", ...DIFF_EXCLUDES],
      cwd
    );
    numstatText = runGit(
      ["show", "--format=", "--numstat", effectiveHead, "--", ".", ...DIFF_EXCLUDES],
      cwd
    );
  }

  const headSha = runGit(["rev-parse", effectiveHead], cwd).trim();
  const commitMessage = runGit(["log", "-1", "--pretty=%B", effectiveHead], cwd).trim();
  const commitTimestamp = runGit(["log", "-1", "--pretty=%cI", effectiveHead], cwd).trim();
  const authorName = runGit(["log", "-1", "--pretty=%an", effectiveHead], cwd).trim();

  let commitCountInRange = 1;
  if (hasValidBase) {
    try {
      const countText = runGit(
        ["rev-list", "--count", `${baseRef}..${effectiveHead}`],
        cwd
      ).trim();
      commitCountInRange = Math.max(1, Number.parseInt(countText, 10) || 1);
    } catch {
      commitCountInRange = 1;
    }
  }

  const { files, additions, deletions } = parseNumstat(numstatText);
  const { band: timeBand, hour: jstHour } = classifyTimeBand(commitTimestamp);

  const hasTests = files.some((f) =>
    /(^|\/)(__tests__|tests?|specs?)(\/|$)|\.(test|spec)\.[a-z0-9]+$/i.test(f.path)
  );
  const hasDocs = files.some((f) =>
    /(\.md$|^docs\/|readme)/i.test(f.path)
  );
  const isRefactor = deletions > additions && deletions >= 10;
  const isFixCommit = /\b(fix|bug|hotfix|patch)\b|修正|バグ|直/i.test(commitMessage);
  const isHugeCommit = additions + deletions >= 500;
  const goodMessage = isGoodCommitMessage(commitMessage);

  const diffTruncated = rawDiff.length > MAX_DIFF_CHARS;
  const diffExcerpt = diffTruncated
    ? `${rawDiff.slice(0, MAX_DIFF_CHARS)}\n\n... [diff truncated for token budget]`
    : rawDiff;

  return {
    headSha,
    shortSha: headSha.slice(0, 7),
    commitMessage,
    commitSubject: commitMessage.split("\n")[0].trim(),
    commitTimestamp,
    authorName,
    commitCountInRange,
    timeBand,
    jstHour,
    rawDiff,
    diffExcerpt,
    diffTruncated,
    files,
    stats: {
      filesChanged: files.length,
      additions,
      deletions,
      hasTests,
      hasDocs,
      isRefactor,
      isFixCommit,
      isHugeCommit,
      isGoodCommitMessage: goodMessage,
    },
  };
}
