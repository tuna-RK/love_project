export const AFFECTION_MIN = 0;
export const AFFECTION_MAX = 100;
export const DEFAULT_INITIAL_AFFECTION = 40;

const DELTA_MIN = -50;
const DELTA_MAX = 35;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function getAffectionPhase(affection) {
  if (affection >= 80) return "dere";
  if (affection >= 60) return "close";
  if (affection >= 30) return "warming";
  return "cautious";
}

export function getAffectionPhaseLabel(phase) {
  switch (phase) {
    case "dere":
      return "デレ期（深い信頼）";
    case "close":
      return "親密期（信頼関係）";
    case "warming":
      return "打ち解け期";
    default:
      return "警戒・心配期";
  }
}

export function calculateAffection({
  currentAffection = DEFAULT_INITIAL_AFFECTION,
  lintCounts = { critical: 0, error: 0, warning: 0 },
  previousLintCounts = null,
  stats = {},
} = {}) {
  const breakdown = [];
  let rawDelta = 0;

  const critical = lintCounts.critical || 0;
  const error = lintCounts.error || 0;
  const warning = lintCounts.warning || 0;

  // 1. Lint severity penalties (deterministic)
  if (critical > 0) {
    const penalty = -Math.min(70, critical * 35);
    rawDelta += penalty;
    breakdown.push({
      reason: `Critical / Security 検出 (${critical}件)`,
      delta: penalty,
    });
  }
  if (error > 0) {
    const penalty = -Math.min(36, error * 12);
    rawDelta += penalty;
    breakdown.push({
      reason: `Lint Error 検出 (${error}件)`,
      delta: penalty,
    });
  }
  if (warning > 0) {
    const penalty = -Math.min(15, warning * 3);
    rawDelta += penalty;
    breakdown.push({
      reason: `Lint Warning 検出 (${warning}件)`,
      delta: penalty,
    });
  }

  // 2. Fix / redemption bonus (core of psychological safety & positive reinforcement)
  let fixedCritical = 0;
  let fixedError = 0;
  let fixedWarning = 0;

  if (previousLintCounts) {
    fixedCritical = Math.max(0, (previousLintCounts.critical || 0) - critical);
    fixedError = Math.max(0, (previousLintCounts.error || 0) - error);
    fixedWarning = Math.max(0, (previousLintCounts.warning || 0) - warning);

    if (fixedCritical > 0) {
      const bonus = Math.min(50, fixedCritical * 25);
      rawDelta += bonus;
      breakdown.push({
        reason: `Critical 問題の解消 (${fixedCritical}件)`,
        delta: bonus,
      });
    }
    if (fixedError > 0) {
      const bonus = Math.min(30, fixedError * 15);
      rawDelta += bonus;
      breakdown.push({
        reason: `Lint Error の解消ボーナス (${fixedError}件)`,
        delta: bonus,
      });
    }
    if (fixedWarning > 0) {
      const bonus = Math.min(12, fixedWarning * 4);
      rawDelta += bonus;
      breakdown.push({
        reason: `Lint Warning の解消ボーナス (${fixedWarning}件)`,
        delta: bonus,
      });
    }
  }

  // 3. Clean commit & engineering hygiene bonuses
  const isCleanCommit = critical === 0 && error === 0 && warning === 0;
  if (isCleanCommit) {
    rawDelta += 10;
    breakdown.push({
      reason: "Clean Commit（Lint指摘ゼロ）",
      delta: 10,
    });
  } else if (critical === 0 && error === 0) {
    rawDelta += 3;
    breakdown.push({
      reason: "Error-free コミット",
      delta: 3,
    });
  }

  if (stats.hasTests) {
    rawDelta += 5;
    breakdown.push({
      reason: "テストコードの追加・更新",
      delta: 5,
    });
  }

  if (stats.isRefactor) {
    rawDelta += 4;
    breakdown.push({
      reason: "コード整理・リファクタリング（削除行 > 追加行）",
      delta: 4,
    });
  }

  if (stats.hasDocs) {
    rawDelta += 2;
    breakdown.push({
      reason: "ドキュメント整備",
      delta: 2,
    });
  }

  if (stats.isGoodCommitMessage) {
    rawDelta += 2;
    breakdown.push({
      reason: "丁寧なコミットメッセージ",
      delta: 2,
    });
  }

  const delta = clamp(rawDelta, DELTA_MIN, DELTA_MAX);
  const nextAffection = clamp(currentAffection + delta, AFFECTION_MIN, AFFECTION_MAX);
  const actualDelta = nextAffection - currentAffection;

  let routeStatus = "NORMAL";
  if (critical > 0 || nextAffection <= 10) {
    routeStatus = "BAD_END_CRISIS";
  } else if (error > 0) {
    routeStatus = "WARNING";
  } else if (nextAffection >= 75) {
    routeStatus = "HAPPY_ROUTE";
  }

  const phase = getAffectionPhase(nextAffection);

  return {
    previousAffection: currentAffection,
    nextAffection,
    delta,
    actualDelta,
    routeStatus,
    phase,
    phaseLabel: getAffectionPhaseLabel(phase),
    isCleanCommit,
    fixedCounts: {
      critical: fixedCritical,
      error: fixedError,
      warning: fixedWarning,
      totalSevereFixed: fixedCritical + fixedError,
    },
    breakdown,
  };
}
