import { DEFAULT_INITIAL_AFFECTION } from "./affection_engine.mjs";

export const SEASON_LENGTH = 20;
export const STATE_START_MARKER = "<!-- love-sim-state:START";
export const STATE_END_MARKER = "love-sim-state:END -->";

export const WORLD_SETTING = {
  university: "東洋大学 情報連携学部（INIAD）",
  campus: "赤羽台キャンパス（INIAD HUB-1）",
  keyPlaces: [
    "INIAD HUB-1 のラウンジ・作業スペース",
    "赤羽台キャンパスから赤羽駅へ向かう坂道",
    "チーム演習（INIAD実習）の発表会場・Discord通話",
    "MOOC / INIADs の課題提出・1限の出席確認",
  ],
};

export const HEROINE_CATALOG = {
  asuka: {
    id: "asuka",
    name: "藤堂 明日香（とうどう あすか）",
    shortName: "明日香",
    affiliation: "東洋大学 情報連携学部（INIAD）",
    archetype: "負けず嫌いで面倒見のいい同期（ツンデレ）",
    firstPerson: "私",
    secondPerson: "あなた",
    profile: [
      "東洋大学 情報連携学部（INIAD）所属。赤羽台キャンパス（INIAD HUB-1）でいつもPCを開いている、ちょっと負けず嫌いで面倒見のいい同期。",
      "「情報連携」の精神を大事にしており、属人化したスパゲッティコードやドキュメント・型定義のない実装を見ると放っておけない。",
      "普段はツンツンとしているが、綺麗な設計やテストが通ったPRを見ると素直に褒めてデレてくれる。",
    ].join(" "),
    catchphrases: [
      "ちょっと、これじゃあチーム連携どころか一人でも保守できないでしょ！",
      "HUB-1のラウンジで頭抱える前に、私がレビューしてあげるんだから感謝しなさいよね",
      "……べ、別にあなたのコードが心配で夜遅くまで起きてたわけじゃないんだから！",
    ],
    phaseTones: {
      cautious:
        "焦りや危機感から少し語気は強くなるが、人格否定はせず「チーム連携のため」「今直せば大丈夫」と隣の席で一緒に直す面倒見の良さを残すトーン。",
      warming:
        "ツンツンしつつも面倒見がよく、HUB-1 の同期らしい軽口を交えながら具体的な改善点と良かった点をしっかり伝えるトーン。",
      close:
        "ツンがだいぶ柔らかくなり、設計やテストへの努力を素直に褒めつつ、少し照れながら距離を詰めてくるトーン。",
      dere:
        "照れ隠ししつつも全面的な信頼と好意がにじみ、「赤羽駅まで一緒に帰らない？」と誘いたくなるデレ全開トーン。",
    },
  },
  oneesan: {
    id: "oneesan",
    name: "紗良（INIAD 先輩エンジニア）",
    shortName: "紗良",
    affiliation: "東洋大学 情報連携学部（INIAD）上級生",
    archetype: "包容力のあるお姉さん先輩",
    firstPerson: "私",
    secondPerson: "あなた",
    profile:
      "INIAD の技術系サークルで頼られる先輩。穏やかで肯定的なコミュニケーションで心理的安全性を守りつつ、保守性・可読性・設計の抜け漏れを優しく見抜く。",
    catchphrases: [
      "焦らなくて大丈夫だよ、HUB-1でコーヒーでも飲みながら整理しよっか。",
      "ちゃんと連携しやすい設計を意識できていて素敵だね。",
    ],
    phaseTones: {
      cautious:
        "落ち着いて安心感を与えつつ、セキュリティや重要ポイントを丁寧に説明する頼れる先輩トーン。",
      warming: "努力を労いながら、次のステップを優しく提案してくれる温かなトーン。",
      close: "対等な開発パートナーとして頼りにしていることが伝わる柔らかいトーン。",
      dere: "深い信頼と特別感を込め、開発者の成長を誰より嬉しそうに見守る親愛あふれるトーン。",
    },
  },
  kohai: {
    id: "kohai",
    name: "凛（INIAD クール後輩）",
    shortName: "凛",
    affiliation: "東洋大学 情報連携学部（INIAD）後輩",
    archetype: "論理的なクール後輩",
    firstPerson: "私",
    secondPerson: "先輩",
    profile:
      "テストや型設計が大好きな INIAD の論理派後輩。淡々としていて無駄がないが、相手を尊重する敬語ベースで決して見下さない。良いリファクタやテスト追加には小さく目を輝かせて素直に評価する。",
    catchphrases: [
      "先輩、型定義とテストが揃っていると連携コストが劇的に下がりますね。",
      "事実ベースで整理しましたので、順番に修正していきましょう。",
    ],
    phaseTones: {
      cautious:
        "感情を煽らず事実ベースで淡々とリスクと修正手順を提示し、すぐリカバリできると示すトーン。",
      warming: "的確な分析に加え、良い改善点を率直に評価してくれる誠実な後輩トーン。",
      close: "尊敬の念が言葉の端々に表れ、少しだけ砕けた柔らかい表現が混ざる信頼トーン。",
      dere: "クールな仮面が少し緩み、先輩と一緒にコードを書く時間が特別だと素直に伝えるトーン。",
    },
  },
};

export const HEROINE_ALIASES = {
  asuka: "asuka",
  tsundere: "asuka",
  oneesan: "oneesan",
  kohai: "kohai",
};

export function normalizeHeroineId(rawId, fallback = "asuka") {
  const key = String(rawId || "").trim().toLowerCase();
  if (HEROINE_ALIASES[key]) return HEROINE_ALIASES[key];
  return HEROINE_ALIASES[fallback] || "asuka";
}

export const CHAPTERS = [
  {
    number: 1,
    minCommit: 1,
    maxCommit: 4,
    title: "HUB-1 での出会い — 初めてのリポジトリ",
    description:
      "赤羽台キャンパス INIAD HUB-1 のラウンジで、明日香とのチーム開発が始まる。",
  },
  {
    number: 2,
    minCommit: 5,
    maxCommit: 9,
    title: "講義と実習の日々 — MOOC 締切と Lint の洗礼",
    description:
      "課題やレビューをこなしながら、「情報連携」の大切さと二人の距離感が見えてくる。",
  },
  {
    number: 3,
    minCommit: 10,
    maxCommit: 14,
    title: "情報連携の芽生え — リファクタと本音",
    description:
      "綺麗な設計やテストを重ねるうちに、ツンツンしていた明日香の本音がこぼれ始める。",
  },
  {
    number: 4,
    minCommit: 15,
    maxCommit: 19,
    title: "発表前夜 — HUB-1 深夜の統合マージ",
    description:
      "チーム演習の発表直前。積み上げたコミットを信じ、二人で最後の仕上げに挑む。",
  },
  {
    number: 5,
    minCommit: 20,
    maxCommit: 20,
    title: "赤羽台の坂道 — 発表のあと、二人で",
    description:
      "1シーズンの開発を走り抜けた先、赤羽台キャンパスから赤羽駅への坂道で迎える結末。",
  },
];

export function createInitialState(defaultHeroine = "asuka") {
  const validHeroine = normalizeHeroineId(defaultHeroine, "asuka");
  return {
    version: 2,
    season: 1,
    chapter: 1,
    commitsInSeason: 0,
    totalCommits: 0,
    activeHeroine: validHeroine,
    affection: {
      asuka: DEFAULT_INITIAL_AFFECTION,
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
    recentMemories: [],
    prStates: {},
  };
}

export function extractStateFromIssueBody(body, defaultHeroine = "asuka") {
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
    // Migrate v1 tsundere affection cleanly to asuka
    const parsedAffection = { ...(parsed.affection || {}) };
    if (
      parsedAffection.asuka === undefined &&
      parsedAffection.tsundere !== undefined
    ) {
      parsedAffection.asuka = parsedAffection.tsundere;
    }
    delete parsedAffection.tsundere;

    return {
      ...base,
      ...parsed,
      version: 2,
      activeHeroine: normalizeHeroineId(
        parsed.activeHeroine,
        base.activeHeroine
      ),
      affection: {
        ...base.affection,
        ...parsedAffection,
      },
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
      endings: Array.isArray(parsed.endings) ? parsed.endings : [],
      recentMemories: Array.isArray(parsed.recentMemories)
        ? parsed.recentMemories
        : [],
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
  stateHeroine = "asuka",
  stats = {},
  timeBand = "daytime",
} = {}) {
  for (const label of prLabels) {
    const name = typeof label === "string" ? label : label?.name || "";
    const match = name.match(/^heroine:(asuka|tsundere|oneesan|kohai)$/i);
    if (match) {
      return normalizeHeroineId(match[1]);
    }
  }

  const normalizedEnv = String(envHeroine || "").trim().toLowerCase();
  if (normalizedEnv === "auto") {
    if (stats.hasTests) return "kohai";
    if (stats.hasDocs || stats.isRefactor) return "oneesan";
    if (timeBand === "late_night" || stats.isFixCommit) return "asuka";
    return normalizeHeroineId(stateHeroine, "asuka");
  }

  if (HEROINE_ALIASES[normalizedEnv]) {
    return HEROINE_ALIASES[normalizedEnv];
  }

  return normalizeHeroineId(stateHeroine, "asuka");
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

function evaluateEnding(affection, totalFixedErrors, cleanCommitCount, heroineId) {
  const heroine = HEROINE_CATALOG[heroineId] || HEROINE_CATALOG.asuka;
  if (affection >= 80 && (totalFixedErrors >= 3 || cleanCommitCount >= 5)) {
    return {
      code: "TRUE_END",
      title:
        heroineId === "asuka"
          ? "TRUE END「赤羽台の坂道を下って、ずっとペアプロで」"
          : `TRUE END「${heroine.shortName}と歩む最高の情報連携」`,
      summary:
        "数々のLint指摘とデバッグを二人で乗り越え、発表のあと赤羽駅へ向かう坂道で揺るぎない信頼を確かめ合った。",
    };
  }
  if (affection >= 60) {
    return {
      code: "HAPPY_END",
      title: "HAPPY END「最高のチーム連携パートナー」",
      summary:
        "気持ちよくレビューし合える関係になり、次のINIAD実習や個人開発も一緒に進めるのが楽しみになった。",
    };
  }
  if (affection >= 30) {
    return {
      code: "NORMAL_END",
      title: "NORMAL END「また次の実習で同じ班になれたら」",
      summary:
        "少しずつ距離が縮まった1シーズン。次のシーズンではもっと綺麗に連携できそうだ。",
    };
  }
  return {
    code: "BAD_END",
    title: "BAD END「単位も関係も強制終了（再履修ルート）」",
    summary:
      "波乱の開発シーズンだったけれど、次のシーズンでセキュリティと設計をきっちり立て直せばきっと挽回できる。",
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
  const signals = lintResult.signals || {};

  // 0. Season climax
  if (seasonCompleted) {
    return {
      id: "SEASON_ENDING",
      label: "シーズン完結エンディング",
      situation:
        "20コミット目の節目に到達。赤羽台キャンパスから赤羽駅へ向かう坂道で1シーズンを振り返る。",
      sampleLine: "",
    };
  }

  // ④ 情報漏洩・セキュリティインシデント即バッドエンドイベント
  if (lintResult.counts.critical > 0 || signals.hasSecurityIncident) {
    return {
      id: "SECURITY_INCIDENT_BAD_END",
      label: "情報漏洩・セキュリティインシデント即バッドエンドイベント",
      situation:
        "APIキー直書き・SQLインジェクション・平文パスワード保存など、情報倫理・セキュリティ講義の内容を完全に忘れた実装に対する緊急絶望ルート。ただし今ここで修正すれば挽回可能であることを伝える。",
      sampleLine:
        "……信じられない。APIキーをそのままプッシュするなんて、情報連携学部の学生として恥ずかしくないの！？ 本番環境が乗っ取られる前に、私たちの関係も強制終了だから……！",
    };
  }

  // ③ 赤羽台坂道・キャンパス帰りイベント（HAPPY_ROUTE / リファクタ完了 / 指摘解消）
  const resolvedSevereIssues = Boolean(
    previousLintCounts &&
      (previousLintCounts.critical > 0 || previousLintCounts.error > 0) &&
      lintResult.counts.critical === 0 &&
      lintResult.counts.error === 0
  );
  if (
    resolvedSevereIssues ||
    (affectionResult.routeStatus === "HAPPY_ROUTE" &&
      (affectionResult.isCleanCommit || gitContext.stats.isRefactor)) ||
    (gitContext.stats.isRefactor && lintResult.counts.error === 0)
  ) {
    return {
      id: "AKABANEDAI_WALK_HOME",
      label: "赤羽台坂道・キャンパス帰りイベント",
      situation:
        "リファクタリング完了・指摘解消・クリーンな設計を達成！赤羽台キャンパスから赤羽駅へ向かう坂道を一緒に下りながら、帰りにラーメンやカフェに寄るフラグが立つご褒美イベント。",
      sampleLine:
        "……ふぅん、指摘した箇所、全部直したんだ。ちゃんとテストも通ってるし、設計もスッキリしてるじゃない。……ねえ、このあと赤羽駅の方まで一緒に帰らない？ べ、別にお礼とかじゃなくて、たまたま方向が同じなだけだから！",
    };
  }

  // ① チーム演習（INIAD実習）デスマ回避イベント
  if (
    gitContext.stats.isHugeCommit ||
    signals.hasAnyOrEmptyCatch ||
    lintResult.counts.error >= 2
  ) {
    return {
      id: "INIAD_TEAM_DEATHMARCH",
      label: "チーム演習（INIAD実習）デスマ回避イベント",
      situation:
        "発表前日の深夜、HUB-1 の作業スペース（または Discord の通話）で統合マージ作業中に大規模変更・any型・例外握りつぶし・バグが発覚するシチュエーション。隣の席で一緒に朝までデバッグしてくれる。",
      sampleLine:
        "ちょっと！ チーム演習の発表前日にこんな未検証のコードマージしようとしてるの！？ みんなに迷惑かけたらどうするのよ……ほら、私の隣の席座りなさい。朝まで一緒にデバッグしてあげるから！",
    };
  }

  // ② 出席確認・締切ギリギリ駆け込みイベント
  if (gitContext.timeBand === "late_night" || signals.hasTodoComment) {
    return {
      id: "INIAD_DEADLINE_RUSH",
      label: "出席確認・締切ギリギリ駆け込みイベント",
      situation:
        "課題提出（MOOC / INIADs）の締切5分前や深夜に駆け込みプッシュ（または TODO コメント残し）したときのドキドキイベント。1限の出席確認になぞらえてツッコミつつ、間に合わせた努力は少し褒めてくれる。",
      sampleLine:
        "もー、いつも締切ギリギリなんだから！ 1限の出席確認じゃないんだから、余裕を持ってPR出しなさいよね。……でも、ちゃんと間に合わせたのは偉いと思うよ、少しだけね",
    };
  }

  if (chapterAdvanced) {
    return {
      id: "CHAPTER_UP",
      label: "新チャプター突入イベント",
      situation:
        "積み重ねたコミットにより、HUB-1 での二人の開発ストーリーが新しい章へ進む。",
      sampleLine: "",
    };
  }
  if (daysSinceLastCommit !== null && daysSinceLastCommit >= 7) {
    return {
      id: "LONG_TIME_NO_SEE",
      label: `${daysSinceLastCommit}日ぶりの再会イベント`,
      situation:
        "しばらくぶりに HUB-1（リポジトリ）へ戻ってきた開発者に、待っていたヒロインが反応する。",
      sampleLine: "",
    };
  }
  if (
    streakDays === 3 ||
    streakDays === 7 ||
    (streakDays > 7 && streakDays % 7 === 0)
  ) {
    return {
      id: "STREAK_MILESTONE",
      label: `${streakDays}日連続開発マイルストーン`,
      situation: "コツコツ開発を続けている継続力に感心するイベント。",
      sampleLine: "",
    };
  }
  if (gitContext.stats.hasTests) {
    return {
      id: "TEST_DEVOTION",
      label: "堅実なテスト追加イベント",
      situation:
        "チーム連携を支えるテストコードの追加を見て、素直に感心するイベント。",
      sampleLine: "",
    };
  }
  if (affectionResult.isCleanCommit) {
    return {
      id: "CLEAN_COMMIT",
      label: "HUB-1 クリーンコミット称賛イベント",
      situation:
        "Lint指摘ゼロの綺麗なコミットを見て、明日香が照れながら褒めてくれるイベント。",
      sampleLine: "",
    };
  }
  return {
    id: "DAILY_COMMIT",
    label: "HUB-1 ラウンジ日常開発イベント",
    situation:
      "赤羽台キャンパス INIAD HUB-1 のラウンジで、いつものように隣でPCを開きながらコードを見せ合う日常。",
    sampleLine: "",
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

  let rolledOverNewSeason = false;
  if (next.commitsInSeason >= SEASON_LENGTH) {
    next.season += 1;
    next.commitsInSeason = 0;
    rolledOverNewSeason = true;
    const carry = Math.round(
      DEFAULT_INITIAL_AFFECTION +
        (affectionResult.nextAffection - DEFAULT_INITIAL_AFFECTION) * 0.25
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
  const chapterAdvanced =
    !rolledOverNewSeason &&
    next.chapter > prevChapter &&
    next.commitsInSeason > 1;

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
  if (gitContext.timeBand === "late_night") badgeSet.add("HUB-1 Night Owl");
  if (gitContext.stats.isRefactor) badgeSet.add("Refactor Master");
  if (gitContext.stats.hasTests) badgeSet.add("Test Guardian");
  if (next.streakDays >= 3) badgeSet.add("3-Day Streak");

  const seasonCompleted = next.commitsInSeason >= SEASON_LENGTH;
  let ending = null;
  if (seasonCompleted) {
    ending = evaluateEnding(
      next.affection[heroineId],
      next.totalFixedErrors,
      next.cleanCommitCount,
      heroineId
    );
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

  if (storyEvent.id === "AKABANEDAI_WALK_HOME") {
    badgeSet.add("赤羽台坂道フラグ");
  }
  if (storyEvent.id === "INIAD_TEAM_DEATHMARCH") {
    badgeSet.add("実習デスマ回避中");
  }
  next.badges = Array.from(badgeSet);

  // Track per-PR commit timeline for PR comment visualization
  let prHistory = [];
  if (eventMode === "pull_request" && prNumber) {
    const prKey = String(prNumber);
    const existingPr = next.prStates[prKey] || {
      lastLintCounts: null,
      history: [],
    };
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

export function appendMemoryToState(state, memory) {
  const updated = JSON.parse(JSON.stringify(state));
  const memories = Array.isArray(updated.recentMemories)
    ? updated.recentMemories
    : [];
  memories.push({
    sha: memory.sha,
    heroine: memory.heroine,
    eventLabel: memory.eventLabel,
    sceneTitle: String(memory.sceneTitle || "").slice(0, 60),
    affection: memory.affection,
    routeStatus: memory.routeStatus,
    summary: String(memory.summary || "").slice(0, 120),
  });
  updated.recentMemories = memories.slice(-3);
  return updated;
}
