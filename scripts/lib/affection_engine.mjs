export const AFFECTION_MIN = 0;
export const AFFECTION_MAX = 100;
export const DEFAULT_INITIAL_AFFECTION = 40;

export const DEFAULT_SCORING_RULES = {
  deltaMin: -50,
  deltaMax: 35,
  criticalPenalty: 35,
  criticalPenaltyCap: 70,
  errorPenalty: 12,
  errorPenaltyCap: 36,
  warningPenalty: 3,
  warningPenaltyCap: 15,
  fixCriticalBonus: 25,
  fixCriticalBonusCap: 50,
  fixErrorBonus: 15,
  fixErrorBonusCap: 30,
  fixWarningBonus: 4,
  fixWarningBonusCap: 12,
  cleanCommitBonus: 10,
  errorFreeBonus: 3,
  testBonus: 5,
  refactorBonus: 4,
  docsBonus: 2,
  goodMessageBonus: 2,
};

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
  rules: customRules = {},
} = {}) {
  const rules = { ...DEFAULT_SCORING_RULES, ...customRules };
  const breakdown = [];
  let rawDelta = 0;

  const critical = lintCounts.critical || 0;
  const error = lintCounts.error || 0;
  const warning = lintCounts.warning || 0;

  // 1. Lint severity penalties (deterministic)
  if (critical > 0) {
    const penalty = -Math.min(
      rules.criticalPenaltyCap,
      critical * rules.criticalPenalty
    );
    rawDelta += penalty;
    breakdown.push({
      reason: `Critical / Security 検出 (${critical}件)`,
      delta: penalty,
    });
  }
  if (error > 0) {
    const penalty = -Math.min(
      rules.errorPenaltyCap,
      error * rules.errorPenalty
    );
    rawDelta += penalty;
    breakdown.push({
      reason: `Lint Error 検出 (${error}件)`,
      delta: penalty,
    });
  }
  if (warning > 0) {
    const penalty = -Math.min(
      rules.warningPenaltyCap,
      warning * rules.warningPenalty
    );
    rawDelta += penalty;
    breakdown.push({
      reason: `Lint Warning 検出 (${warning}件)`,
      delta: penalty,
    });
  }

  // 2. Fix / redemption bonus (positive reinforcement)
  let fixedCritical = 0;
  let fixedError = 0;
  let fixedWarning = 0;

  if (previousLintCounts) {
    fixedCritical = Math.max(0, (previousLintCounts.critical || 0) - critical);
    fixedError = Math.max(0, (previousLintCounts.error || 0) - error);
    fixedWarning = Math.max(0, (previousLintCounts.warning || 0) - warning);

    if (fixedCritical > 0) {
      const bonus = Math.min(
        rules.fixCriticalBonusCap,
        fixedCritical * rules.fixCriticalBonus
      );
      rawDelta += bonus;
      breakdown.push({
        reason: `Critical 問題の解消 (${fixedCritical}件)`,
        delta: bonus,
      });
    }
    if (fixedError > 0) {
      const bonus = Math.min(
        rules.fixErrorBonusCap,
        fixedError * rules.fixErrorBonus
      );
      rawDelta += bonus;
      breakdown.push({
        reason: `Lint Error の解消ボーナス (${fixedError}件)`,
        delta: bonus,
      });
    }
    if (fixedWarning > 0) {
      const bonus = Math.min(
        rules.fixWarningBonusCap,
        fixedWarning * rules.fixWarningBonus
      );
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
    rawDelta += rules.cleanCommitBonus;
    breakdown.push({
      reason: "Clean Commit（Lint指摘ゼロ）",
      delta: rules.cleanCommitBonus,
    });
  } else if (critical === 0 && error === 0) {
    rawDelta += rules.errorFreeBonus;
    breakdown.push({
      reason: "Error-free コミット",
      delta: rules.errorFreeBonus,
    });
  }

  if (stats.hasTests) {
    rawDelta += rules.testBonus;
    breakdown.push({
      reason: "テストコードの追加・更新",
      delta: rules.testBonus,
    });
  }

  if (stats.isRefactor) {
    rawDelta += rules.refactorBonus;
    breakdown.push({
      reason: "コード整理・リファクタリング（削除行 > 追加行）",
      delta: rules.refactorBonus,
    });
  }

  if (stats.hasDocs) {
    rawDelta += rules.docsBonus;
    breakdown.push({
      reason: "ドキュメント整備",
      delta: rules.docsBonus,
    });
  }

  if (stats.isGoodCommitMessage) {
    rawDelta += rules.goodMessageBonus;
    breakdown.push({
      reason: "丁寧なコミットメッセージ",
      delta: rules.goodMessageBonus,
    });
  }

  let delta;
  let nextAffection;
  if (critical > 0) {
    nextAffection = AFFECTION_MIN;
    delta = AFFECTION_MIN - currentAffection;
    breakdown.push({
      reason: "即バッドエンド判定（Critical検出により好感度を最低値へリセット）",
      delta,
    });
  } else {
    delta = clamp(rawDelta, rules.deltaMin, rules.deltaMax);
    nextAffection = clamp(
      currentAffection + delta,
      AFFECTION_MIN,
      AFFECTION_MAX
    );
  }
  const actualDelta = nextAffection - currentAffection;

  let routeStatus = "NORMAL";
  if (critical > 0 || nextAffection <= 10) {
    routeStatus = "BAD_END";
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
