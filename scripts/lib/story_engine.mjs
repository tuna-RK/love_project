import { DEFAULT_INITIAL_AFFECTION } from "./affection_engine.mjs";

export const SEASON_LENGTH = 20;
export const STATE_START_MARKER = "<!-- love-sim-state:START";
export const STATE_END_MARKER = "love-sim-state:END -->";

export const HEROINE_CATALOG = {
  tsundere: {
    id: "tsundere",
    name: "美咲（幼馴染）",
    archetype: "ツンデレ幼馴染",
    shortLabel: "tsundere",
    profile:
      "高校時代からの幼馴染。口調は少しぶっきらぼうで照れ隠しが多いが、本当は開発者の体調やコード品質を誰よりも気にかけている。人格を傷つける言い方はせず、厳しく言うときも必ず『心配だから』『もっと良くできるから』という温度感を残す。",
    phaseTones: {
      cautious:
        "少し慌てつつも心配が先に立つトーン。強い非難は避け、まず落ち着いて一緒に直そうと寄り添う。",
      warming:
        "照れ隠しのツッコミを交えつつ、修正や進捗をしっかり見て応援してくれるツンデレらしい距離感。",
      close:
        "素直な褒め言葉が増え、時折照れながらも開発者の実力を認めていることが伝わる親密なトーン。",
      dere:
        "照れつつも全面的な信頼と好意がにじむデレ全開トーン。一緒に開発できることを心から喜ぶ。",
    },
  },
  oneesan: {
    id: "oneesan",
    name: "紗良（先輩エンジニア）",
    archetype: "包容力のあるお姉さん先輩",
    shortLabel: "oneesan",
    profile:
      "同じ開発サークルの優しい先輩。穏やかで肯定的なコミュニケーションで心理的安全性を守りつつ、保守性・可読性・設計の抜け漏れを的確に見抜く。焦らず一歩ずつ進められるよう導いてくれる。",
    phaseTones: {
      cautious:
        "落ち着いて安心感を与えつつ、安全面の重要ポイントを丁寧に説明する頼れる先輩トーン。",
      warming:
        "努力を労いながら、次のステップを優しく提案してくれる温かなトーン。",
      close:
        "対等な開発パートナーとして頼りにしていることが伝わる、柔らかく少し距離の近いトーン。",
      dere:
        "深い信頼と特別感を込め、開発者の成長を誰より嬉しそうに見守る親愛あふれるトーン。",
    },
  },
  kohai: {
    id: "kohai",
    name: "凛（クール後輩）",
    archetype: "論理的なクール後輩",
    shortLabel: "kohai",
    profile:
      "テストや静的解析が大好きな論理派の後輩。淡々としていて無駄がないが、相手を尊重する敬語ベースで決して見下さない。良いリファクタやテスト追加には小さく目を輝かせて素直に評価する。",
    phaseTones: {
      cautious:
        "感情を煽らず事実ベースで淡々とリスクと修正手順を提示し、すぐリカバリできると示すトーン。",
      warming:
        "的確な分析に加え、良い改善点を率直に評価してくれる誠実な後輩トーン。",
      close:
        "尊敬の念が言葉の端々に表れ、少しだけ砕けた柔らかい表現が混ざる信頼トーン。",
      dere:
        "クールな仮面が少し緩み、先輩（開発者）と一緒にコードを書く時間が特別だと素直に伝えるトーン。",
    },
  },
};

export const CHAPTERS = [
  {
    number: 1,
    minCommit: 1,
    maxCommit: 4,
    title: "出会い — 初めてのリポジトリ",
    description: "ぎこちない初レビューから始まる、二人の開発生活。",
  },
  {
    number: 2,
    minCommit: 5,
    maxCommit: 9,
    title: "日常 — バグと過ごす放課後",
    description: "Lint と向き合いながら、少しずつ息が合ってくる日々。",
  },
  {
    number: 3,
    minCommit: 10,
    maxCommit: 14,
    title: "接近 — リファクタと本音",
    description: "コードの癖も、頑張りも、お互い分かってきた頃。",
  },
  {
    number: 4,
    minCommit: 15,
    maxCommit: 19,
    title: "前夜 — リリース直前の決戦",
    description: "積み上げたコミットが形になり、距離がぐっと近づく。",
  },
  {
    number: 5,
    minCommit: 20,
    maxCommit: 20,
    title: "エンディング — そして次のブランチへ",
    description: "1シーズンの開発を走り抜けた先で迎える結末。",
  },
];

export function createInitialState(defaultHeroine = "tsundere") {
  const validHeroine = HEROINE_CATALOG[defaultHeroine] ? defaultHeroine : "tsundere";
  return {
    version: 1,
    season: 1,
    chapter: 1,
    commitsInSeason: 0,
    totalCommits: 0,
    activeHeroine: validHeroine,
    affection: {
      tsundere: DEFAULT_INITIAL_AFFECTION,
      oneesan: DEFAULT_INITIAL_AFFECTION,
      kohai: DEFAULT_INITIAL_AFFECTION,
    },
    lastCommitAt: null,
    lastLintCounts: null,
    streakDays: 0,
    totalFixedErrors: 0,
    cleanCommitCount: 0,
    badges: [],
    endings: [],
    prStates: {},
  };
}

export function extractStateFromIssueBody(body, defaultHeroine = "tsundere") {
  if (!body || typeof body !== "string") {
    return createInitialState(defaultHeroine);
  }
  const startIdx = body.indexOf(STATE_START_MARKER);
  const endIdx = body.indexOf(STATE_END_MARKER);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return createInitialState(defaultHeroine);
  }

  const rawJson = body
    .slice(startIdx + STATE_START_MARKER.length, endIdx)
    .trim();

  try {
    const parsed = JSON.parse(rawJson);
    const base = createInitialState(defaultHeroine);
    return {
      ...base,
      ...parsed,
      affection: {
        ...base.affection,
        ...(parsed.affection || {}),
      },
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
      endings: Array.isArray(parsed.endings) ? parsed.endings : [],
      prStates:
        parsed.prStates && typeof parsed.prStates === "object"
          ? parsed.prStates
          : {},
    };
  } catch {
    return createInitialState(defaultHeroine);
  }
}

export function serializeStateMarker(state) {
  return `${STATE_START_MARKER}\n${JSON.stringify(state)}\n${STATE_END_MARKER}`;
}

export function resolveHeroine({
  prLabels = [],
  envHeroine = "",
  stateHeroine = "tsundere",
  stats = {},
  timeBand = "daytime",
} = {}) {
  for (const label of prLabels) {
    const name = typeof label === "string" ? label : label?.name || "";
    const match = name.match(/^heroine:(tsundere|oneesan|kohai)$/i);
    if (match) {
      return match[1].toLowerCase();
    }
  }

  const normalizedEnv = (envHeroine || "").trim().toLowerCase();
  if (normalizedEnv === "auto") {
    if (stats.hasTests) return "kohai";
    if (stats.hasDocs || stats.isRefactor) return "oneesan";
    if (timeBand === "late_night" || stats.isFixCommit) return "tsundere";
    return HEROINE_CATALOG[stateHeroine] ? stateHeroine : "tsundere";
  }

  if (HEROINE_CATALOG[normalizedEnv]) {
    return normalizedEnv;
  }

  return HEROINE_CATALOG[stateHeroine] ? stateHeroine : "tsundere";
}

export function getChapterForCommit(commitsInSeason) {
  const clamped = Math.max(1, Math.min(SEASON_LENGTH, commitsInSeason));
  return (
    CHAPTERS.find((c) => clamped >= c.minCommit && clamped <= c.maxCommit) ||
    CHAPTERS[0]
  );
}

function toJstDateKey(isoString) {
  const date = isoString ? new Date(isoString) : new Date();
  const jstMs = date.getTime() + 9 * 60 * 60 * 1000;
  return new Date(jstMs).toISOString().slice(0, 10);
}

function diffDaysJst(prevIso, currentIso) {
  if (!prevIso) return null;
  const prevKey = toJstDateKey(prevIso);
  const currKey = toJstDateKey(currentIso);
  const prevDate = new Date(`${prevKey}T00:00:00Z`);
  const currDate = new Date(`${currKey}T00:00:00Z`);
  return Math.round((currDate - prevDate) / (24 * 60 * 60 * 1000));
}

function evaluateEnding(affection, totalFixedErrors) {
  if (affection >= 80 && totalFixedErrors >= 3) {
    return {
      code: "TRUE_END",
      title: "TRUE END「完璧なマージ、隣でずっと」",
      summary: "数々のバグとLint指摘を二人で乗り越え、揺るぎない信頼で結ばれた。",
    };
  }
  if (affection >= 60) {
    return {
      code: "HAPPY_END",
      title: "HAPPY END「最高のペアプロパートナー」",
      summary: "気持ちよく開発を続けられる関係になり、次の機能開発も楽しみになった。",
    };
  }
  if (affection >= 30) {
    return {
      code: "NORMAL_END",
      title: "NORMAL END「また次のイシューで」",
      summary: "少しずつ距離が縮まった1シーズン。次のシーズンでさらに仲良くなれそう。",
    };
  }
  return {
    code: "DEBUG_END",
    title: "DEBUG END「終わらないホットフィックス（リベンジ編）」",
    summary: "波乱の開発シーズンだったけれど、ここから挽回すればきっと距離は縮まる。",
  };
}

export function detectStoryEvent({
  seasonCompleted,
  chapterAdvanced,
  lintResult,
  affectionResult,
  gitContext,
  daysSinceLastCommit,
  streakDays,
  previousLintCounts,
}) {
  if (seasonCompleted) {
    return {
      id: "SEASON_ENDING",
      label: "シーズン完結エンディング",
      description: "20コミット目の節目に到達し、1シーズンの結末を迎える。",
    };
  }
  if (lintResult.counts.critical > 0) {
    return {
      id: "CRITICAL_ALERT",
      label: "緊急セキュリティ回避イベント",
      description: "重大なリスクが検出され、ヒロインが慌てて危険を知らせてくれる。",
    };
  }
  if (
    previousLintCounts &&
    (previousLintCounts.critical > 0 || previousLintCounts.error > 0) &&
    lintResult.counts.critical === 0 &&
    lintResult.counts.error === 0
  ) {
    return {
      id: "ERROR_REDEMPTION",
      label: "全エラー解消・挽回デレイベント",
      description: "前回の指摘エラーをすべて解消し、ヒロインが素直に見直してくれる。",
    };
  }
  if (chapterAdvanced) {
    return {
      id: "CHAPTER_UP",
      label: "新チャプター突入イベント",
      description: "積み重ねたコミットにより、二人の物語が新しい章へ進む。",
    };
  }
  if (daysSinceLastCommit !== null && daysSinceLastCommit >= 7) {
    return {
      id: "LONG_TIME_NO_SEE",
      label: `${daysSinceLastCommit}日ぶりの再会イベント`,
      description: "しばらくぶりのコミットに、待っていたヒロインが反応する。",
    };
  }
  if (gitContext.timeBand === "late_night") {
    return {
      id: "LATE_NIGHT_CARE",
      label: `深夜${gitContext.jstHour}時の差し入れイベント`,
      description: "遅い時間までコードを書く開発者を気遣って声をかけてくれる。",
    };
  }
  if (streakDays === 3 || streakDays === 7 || (streakDays > 7 && streakDays % 7 === 0)) {
    return {
      id: "STREAK_MILESTONE",
      label: `${streakDays}日連続開発マイルストーン`,
      description: "コツコツ開発を続けている継続力にヒロインが感心する。",
    };
  }
  if (gitContext.stats.isRefactor) {
    return {
      id: "REFACTOR_CLEANUP",
      label: "コードお片付けイベント",
      description: "不要なコードを減らしてスッキリさせたリファクタリングを褒めてくれる。",
    };
  }
  if (gitContext.stats.hasTests) {
    return {
      id: "TEST_DEVOTION",
      label: "堅実なテスト追加イベント",
      description: "品質を守るテストコードの追加に信頼感が高まる。",
    };
  }
  if (gitContext.stats.isHugeCommit) {
    return {
      id: "HUGE_COMMIT_PANIC",
      label: "大規模変更・心配イベント",
      description: "一度に大量の変更を入れた開発者を気遣い、分割も優しく提案する。",
    };
  }
  if (affectionResult.isCleanCommit) {
    return {
      id: "CLEAN_COMMIT",
      label: "クリーンコミット称賛イベント",
      description: "Lint指摘ゼロの綺麗なコミットを素直に褒めてくれる。",
    };
  }
  return {
    id: "DAILY_COMMIT",
    label: "日常の開発イベント",
    description: "いつもの開発作業の中で交わされる、ささやかなやり取り。",
  };
}

export function getPreviousLintCounts(state, eventMode, prNumber) {
  if (eventMode === "pull_request" && prNumber) {
    const prKey = String(prNumber);
    if (state.prStates?.[prKey]?.lastLintCounts) {
      return state.prStates[prKey].lastLintCounts;
    }
  }
  return state.lastLintCounts || null;
}

export function advanceStory({
  state,
  heroineId,
  affectionResult,
  lintResult,
  gitContext,
  eventMode = "push",
  prNumber = null,
  previousLintCounts = null,
}) {
  const next = JSON.parse(JSON.stringify(state));

  // If previous run finished a season (20/20), roll over cleanly to next season
  let rolledOverNewSeason = false;
  if (next.commitsInSeason >= SEASON_LENGTH) {
    next.season += 1;
    next.commitsInSeason = 0;
    rolledOverNewSeason = true;
    // Soft carryover for replayability while keeping progress feeling fresh
    const carry = Math.round(
      DEFAULT_INITIAL_AFFECTION +
        ((affectionResult.nextAffection - DEFAULT_INITIAL_AFFECTION) * 0.25)
    );
    next.affection[heroineId] = Math.max(30, Math.min(60, carry));
  } else {
    next.affection[heroineId] = affectionResult.nextAffection;
  }

  const prevChapter = next.chapter || 1;
  next.commitsInSeason += 1;
  next.totalCommits += 1;
  next.activeHeroine = heroineId;

  const chapterObj = getChapterForCommit(next.commitsInSeason);
  next.chapter = chapterObj.number;
  const chapterAdvanced = !rolledOverNewSeason && next.chapter > prevChapter && next.commitsInSeason > 1;

  const daysSinceLastCommit = diffDaysJst(
    state.lastCommitAt,
    gitContext.commitTimestamp
  );

  if (daysSinceLastCommit === null) {
    next.streakDays = 1;
  } else if (daysSinceLastCommit === 0) {
    next.streakDays = Math.max(1, next.streakDays || 1);
  } else if (daysSinceLastCommit === 1) {
    next.streakDays = (next.streakDays || 0) + 1;
  } else {
    next.streakDays = 1;
  }

  next.lastCommitAt = gitContext.commitTimestamp || new Date().toISOString();
  next.lastLintCounts = { ...lintResult.counts };
  next.totalFixedErrors =
    (next.totalFixedErrors || 0) + affectionResult.fixedCounts.totalSevereFixed;
  if (affectionResult.isCleanCommit) {
    next.cleanCommitCount = (next.cleanCommitCount || 0) + 1;
  }

  const badgeSet = new Set(next.badges || []);
  if (next.cleanCommitCount >= 1) badgeSet.add("First Clean Commit");
  if (next.totalFixedErrors >= 5) badgeSet.add("Bug Slayer");
  if (gitContext.timeBand === "late_night") badgeSet.add("Night Owl");
  if (gitContext.stats.isRefactor) badgeSet.add("Refactor Master");
  if (gitContext.stats.hasTests) badgeSet.add("Test Guardian");
  if (next.streakDays >= 3) badgeSet.add("3-Day Streak");

  const seasonCompleted = next.commitsInSeason >= SEASON_LENGTH;
  let ending = null;
  if (seasonCompleted) {
    ending = evaluateEnding(next.affection[heroineId], next.totalFixedErrors);
    badgeSet.add(`Season ${next.season} Clear`);
    next.endings.push({
      season: next.season,
      heroine: heroineId,
      code: ending.code,
      title: ending.title,
      affection: next.affection[heroineId],
      achievedAt: next.lastCommitAt,
    });
    if (next.endings.length > 20) {
      next.endings = next.endings.slice(-20);
    }
  }

  next.badges = Array.from(badgeSet);

  const storyEvent = detectStoryEvent({
    seasonCompleted,
    chapterAdvanced,
    lintResult,
    affectionResult,
    gitContext,
    daysSinceLastCommit,
    streakDays: next.streakDays,
    previousLintCounts,
  });

  // Track per-PR commit timeline for PR comment visualization
  let prHistory = [];
  if (eventMode === "pull_request" && prNumber) {
    const prKey = String(prNumber);
    const existingPr = next.prStates[prKey] || { lastLintCounts: null, history: [] };
    existingPr.lastLintCounts = { ...lintResult.counts };
    existingPr.updatedAt = next.lastCommitAt;
    existingPr.history = [
      ...(existingPr.history || []),
      {
        sha: gitContext.shortSha,
        subject: gitContext.commitSubject.slice(0, 60),
        delta: affectionResult.delta,
        affection: next.affection[heroineId],
        routeStatus: affectionResult.routeStatus,
        critical: lintResult.counts.critical,
        error: lintResult.counts.error,
        warning: lintResult.counts.warning,
        eventLabel: storyEvent.label,
      },
    ].slice(-20);
    next.prStates[prKey] = existingPr;
    prHistory = existingPr.history;

    // Trim old PR states to keep Issue state JSON compact
    const prKeys = Object.keys(next.prStates);
    if (prKeys.length > 10) {
      prKeys
        .sort((a, b) =>
          (next.prStates[a].updatedAt || "").localeCompare(
            next.prStates[b].updatedAt || ""
          )
        )
        .slice(0, prKeys.length - 10)
        .forEach((oldKey) => {
          delete next.prStates[oldKey];
        });
    }
  }

  return {
    nextState: next,
    chapter: chapterObj,
    storyEvent,
    ending,
    seasonCompleted,
    rolledOverNewSeason,
    daysSinceLastCommit,
    prHistory,
  };
}
