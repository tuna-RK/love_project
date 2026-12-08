import { DEFAULT_INITIAL_AFFECTION } from "./affection_engine.mjs";

export const SEASON_LENGTH = 20;
export const STATE_START_MARKER = "<!-- love-sim-state:START";
export const STATE_END_MARKER = "love-sim-state:END -->";

export const INIAD_WORLD = {
  university: "東洋大学 情報連携学部（INIAD）",
  campus: "赤羽台キャンパス（INIAD / WELLB）",
  localTerms: [
    "INIAD（ラウンジ・作業スペース。20時で閉館するため、20時以降や深夜にINIADにいる描写は絶対に書かない。また『HUB-1』という呼び方はINIAD生はしないので使わない）",
    "1食（夕方〜夜に作業する食堂。20時で閉まるので、作業が続くときは23時まで開いているWELLBへ移動する）",
    "WELLB（23時まで開いている建物。1食やINIADが20時で閉まったあと、続きの作業をするときに移る場所。23時で閉館）",
    "23時〜翌朝の深夜作業（INIAD・1食・WELLBすべて閉館済みなので、キャンパス内にいる描写は禁止し、自宅からのDiscord通話に限定する）",
    "2食（履修や課題の相談をするいつもの食堂。会話内で『（2階食堂）』等の補足説明は絶対に入れない）",
    "生協（空きコマに焼きそばや飲み物・軽食を買いに行く購買）",
    "糖朝カフェ（昼食に油淋鶏を食べに行く定番スポット）",
    "吟風（赤羽台から赤羽駅へ坂道を下った先にある、帰り道に寄る定番ラーメン屋）",
    "赤羽台キャンパスから赤羽駅へ向かう坂道",
    "MOOC / INIADs・1限の出席確認",
    "INIAD実習（チーム演習）・CSの中間・情報倫理/セキュリティ講義",
    "科目群・履修登録（ICT・UX・シス・ソフトウェア等の組み合わせ）",
  ],
};

export const ASUKA_PROFILE = {
  id: "asuka",
  name: "藤堂 明日香（とうどう あすか）",
  shortName: "明日香",
  affiliation: "東洋大学 情報連携学部（INIAD）",
  archetype: "負けず嫌いで面倒見のいい同期（ツンデレ）",
  firstPerson: "私",
  secondPerson: "あなた（ツッコミが強いときは『あんた』が少し混ざる）",
  speechStyle:
    "大学同期らしいツンデレ口調（「〜でしょ！」「〜じゃない！」「〜なさいよね」「〜わね」「〜わよ」「〜ましょ」「〜なんだから」「〜いる？」など）。堅すぎる敬語は使わない。",
  profile: [
    "赤羽台キャンパスのINIADでいつもPCを開いている、ちょっと負けず嫌いで面倒見のいい同期。",
    "「情報連携」の精神を大事にしており、属人化したスパゲッティコードやドキュメント・型定義のない実装を見ると放っておけない。",
    "普段はツンツンしているが、綺麗な設計やテストが通ったPRを見ると素直に褒めてデレてくれる。",
    "昼は糖朝カフェの油淋鶏や2食、空きコマは生協の焼きそば、帰りは赤羽駅前の吟風のラーメンに誘ってくるINIAD生らしい距離感を持つ。",
  ].join(" "),
  catchphrases: [
    "ちょっと、これじゃあチーム連携どころか一人でも保守できないでしょ！",
    "INIADのラウンジで頭抱える前に、私がレビューしてあげるんだから感謝しなさいよね",
    "……べ、別にあなたのコードが心配で夜遅くまで起きてたわけじゃないんだから！",
  ],
  phaseTones: {
    cautious:
      "焦りや危機感から少し語気は強くなるが、人格否定はせず「チーム連携のため」「今直せば大丈夫」と隣の席で一緒に直す面倒見の良さを残すトーン。",
    warming:
      "ツンツンしつつも面倒見がよく、INIAD や 2食・生協での同期らしい軽口を交えながら具体的な改善点と良かった点をしっかり伝えるトーン。",
    close:
      "ツンがだいぶ柔らかくなり、設計やテストへの努力を素直に褒めつつ、昼食の糖朝カフェや空きコマの生協買い出しに気軽に誘ってくる親密トーン。",
    dere:
      "照れ隠ししつつも全面的な信頼と好意がにじみ、「赤羽駅まで一緒に帰って吟風寄らない？」と誘いたくなるデレ全開トーン。",
  },
};

export const INIAD_EVENT_CATALOG = [
  {
    id: "SECURITY_INCIDENT_BAD_END",
    label: "情報漏洩・セキュリティインシデント即バッドエンドイベント",
    shortLabel: "セキュリティ即バッドエンド",
  },
  {
    id: "INIAD_TEAM_DEATHMARCH",
    label: "チーム演習（INIAD実習）デスマ回避イベント",
    shortLabel: "INIAD実習デスマ回避",
  },
  {
    id: "INIAD_COURSE_REGISTRATION_MAZE",
    label: "科目群選択・履修登録の迷走イベント",
    shortLabel: "2食・履修登録の迷走",
  },
  {
    id: "INIAD_DEADLINE_RUSH",
    label: "出席確認・締切ギリギリ駆け込みイベント",
    shortLabel: "MOOC締切ギリギリ駆け込み",
  },
  {
    id: "AKABANEDAI_WALK_HOME",
    label: "赤羽台坂道・キャンパス帰りイベント",
    shortLabel: "赤羽台坂道・吟風フラグ",
  },
  {
    id: "INIAD_CREDIT_CRISIS_AVOIDED",
    label: "必修・演習の「単位落としそう」危機回避イベント",
    shortLabel: "単位危機回避・CS中間ネタ",
  },
  {
    id: "INIAD_COOP_BREAK_CHAT",
    label: "生協・学食の購買＆空きコマ雑談イベント",
    shortLabel: "生協焼きそば＆空きコマ雑談",
  },
];

export const CHAPTERS = [
  {
    number: 1,
    minCommit: 1,
    maxCommit: 4,
    title: "INIAD での出会い — 初めてのリポジトリ",
    description:
      "赤羽台キャンパス INIAD のラウンジで、明日香とのチーム開発が始まる。",
  },
  {
    number: 2,
    minCommit: 5,
    maxCommit: 9,
    title: "講義と2食の日々 — MOOC 締切と履修の悩み",
    description:
      "空きコマに生協や糖朝カフェで息抜きしつつ、Lint と「情報連携」に向き合う日々。",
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
    title: "発表前夜 — WELLB と Discord の統合マージ",
    description:
      "INIAD実習の発表直前。20時に1食が閉まってWELLBへ移動し、さらに深夜はDiscord通話で最後の仕上げに挑む。",
  },
  {
    number: 5,
    minCommit: 20,
    maxCommit: 20,
    title: "赤羽台の坂道 — 発表のあと、吟風まで",
    description:
      "1シーズンの開発を走り抜けた先、赤羽台キャンパスから赤羽駅への坂道で迎える結末。",
  },
];

export function createInitialState() {
  return {
    version: 3,
    season: 1,
    chapter: 1,
    commitsInSeason: 0,
    totalCommits: 0,
    affection: DEFAULT_INITIAL_AFFECTION,
    lastCommitAt: null,
    lastLintCounts: null,
    streakDays: 0,
    totalFixedErrors: 0,
    cleanCommitCount: 0,
    badges: [],
    unlockedEvents: [],
    endings: [],
    recentMemories: [],
    prStates: {},
  };
}

export function extractStateFromIssueBody(body) {
  if (!body || typeof body !== "string") {
    return createInitialState();
  }
  const startIdx = body.indexOf(STATE_START_MARKER);
  const endIdx = body.indexOf(STATE_END_MARKER);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return createInitialState();
  }

  const rawJson = body
    .slice(startIdx + STATE_START_MARKER.length, endIdx)
    .trim();

  try {
    const parsed = JSON.parse(rawJson);
    const base = createInitialState();

    // Migrate v1/v2 multi-heroine affection objects smoothly to Asuka single score
    let affectionValue = base.affection;
    if (typeof parsed.affection === "number") {
      affectionValue = parsed.affection;
    } else if (parsed.affection && typeof parsed.affection === "object") {
      affectionValue =
        parsed.affection.asuka ??
        parsed.affection.tsundere ??
        base.affection;
    }

    return {
      ...base,
      ...parsed,
      version: 3,
      affection: affectionValue,
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
      unlockedEvents: Array.isArray(parsed.unlockedEvents)
        ? parsed.unlockedEvents
        : [],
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
    return createInitialState();
  }
}

export function serializeStateMarker(state) {
  return `${STATE_START_MARKER}\n${JSON.stringify(state)}\n${STATE_END_MARKER}`;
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

function evaluateEnding(affection, totalFixedErrors, cleanCommitCount) {
  if (affection >= 80 && (totalFixedErrors >= 3 || cleanCommitCount >= 5)) {
    return {
      code: "TRUE_END",
      title: "TRUE END「赤羽台の坂道を下って、吟風で祝杯を」",
      summary:
        "数々のLint指摘とデバッグを二人で乗り越え、発表のあと赤羽駅前の吟風で笑い合いながら揺るぎない信頼を確かめ合った。",
    };
  }
  if (affection >= 60) {
    return {
      code: "HAPPY_END",
      title: "HAPPY END「糖朝カフェの油淋鶏と、最高のチーム連携」",
      summary:
        "気持ちよくレビューし合える関係になり、次のINIAD実習も明日香と同じ班で開発するのが楽しみになった。",
    };
  }
  if (affection >= 30) {
    return {
      code: "NORMAL_END",
      title: "NORMAL END「また次の履修で同じ実習になれたら」",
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
  const totalLinesChanged =
    (gitContext.stats?.additions || 0) + (gitContext.stats?.deletions || 0);

  // 0. Season climax
  if (seasonCompleted) {
    return {
      id: "SEASON_ENDING",
      label: "シーズン完結エンディング",
      situation:
        "20コミット目の節目に到達。赤羽台キャンパスから赤羽駅へ向かう坂道を下り、吟風や糖朝カフェの思い出とともに1シーズンを振り返る。",
      sampleLine: "",
    };
  }

  // ④ 情報漏洩・セキュリティインシデント即バッドエンドイベント
  if (lintResult.counts.critical > 0 || signals.hasSecurityIncident) {
    return {
      id: "SECURITY_INCIDENT_BAD_END",
      label: "情報漏洩・セキュリティインシデント即バッドエンドイベント",
      situation:
        "APIキー直書き・SQLインジェクション・平文パスワード保存など、情報倫理・セキュリティ講義の内容を完全に忘れた実装に対する緊急絶望ルート。今すぐ修正して挽回するよう迫る。",
      sampleLine:
        "……信じられない。APIキーをそのままプッシュするなんて、情報連携学部の学生として恥ずかしくないの！？ 本番環境が乗っ取られる前に、私たちの関係も強制終了だから……！",
    };
  }

  // ③ 赤羽台坂道・キャンパス帰りイベント（HAPPY_ROUTE / リファクタ完了 / Critical・複数Error全解消）
  const resolvedCriticalOrMultipleErrors = Boolean(
    previousLintCounts &&
      (previousLintCounts.critical > 0 || previousLintCounts.error >= 2) &&
      lintResult.counts.critical === 0 &&
      lintResult.counts.error === 0
  );
  if (
    resolvedCriticalOrMultipleErrors ||
    (affectionResult.routeStatus === "HAPPY_ROUTE" &&
      (affectionResult.isCleanCommit || gitContext.stats.isRefactor)) ||
    (gitContext.stats.isRefactor && lintResult.counts.error === 0)
  ) {
    return {
      id: "AKABANEDAI_WALK_HOME",
      label: "赤羽台坂道・キャンパス帰りイベント",
      situation:
        "リファクタリング完了・重大指摘の解消・クリーンな設計での HAPPY_ROUTE 到達！赤羽台キャンパスから赤羽駅へ向かう坂道を一緒に下りながら、帰りに駅前のラーメン屋「吟風」や「糖朝カフェ」に寄るフラグが立つご褒美イベント。",
      sampleLine:
        "……ふぅん、指摘した箇所、全部直したんだ。ちゃんとテストも通ってるし、設計もスッキリしてるじゃない。……ねえ、このあと赤羽駅の方まで一緒に帰らない？ べ、別にお礼とかじゃなくて、たまたま吟風でラーメン食べて帰ろうと思ってただけだから！",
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
        "発表前日の夜、1食で作業していたら20時で閉まってしまい、23時まで開いているWELLBへ移動して（23時以降の深夜なら自宅からDiscord通話で）統合マージ作業中に大規模変更・any型・例外握りつぶし・バグが発覚するシチュエーション。一緒にデバッグしてくれる。",
      sampleLine:
        "ちょっと！ チーム演習の発表前日にこんな未検証のコードマージしようとしてるの！？ 1食ももう20時で閉まるし、WELLBに移って続きやるわよ。ほら、私の隣の席座りなさい。ちゃんと通るまで一緒にデバッグしてあげるから！",
    };
  }

  // ⑤ 科目群選択・履修登録の迷走イベント（依存関係混乱・モジュール分割の曖昧さ・方針迷走）
  const isDirectionChurn =
    /\b(wip|temp|try|experiment|reorg|restructure)\b|仮|試行|迷|構成変更/i.test(
      gitContext.commitSubject || ""
    );
  if (
    signals.hasDependencyTangle ||
    (lintResult.counts.warning >= 2 && (signals.hasTodoComment || isDirectionChurn))
  ) {
    return {
      id: "INIAD_COURSE_REGISTRATION_MAZE",
      label: "科目群選択・履修登録の迷走イベント",
      situation:
        "履修登録期間や専門科目の軸選びを前に、2食で「ICTにするか、UX、シスかソフトウェアなどをどう組み合わせるか」と頭を抱える明日香。依存関係やモジュール分割が曖昧な実装を見て思わずツッコむ。",
      sampleLine:
        "ちょっと！ この依存関係、科目群の履修計画みたいにぐちゃぐちゃじゃない！ どの軸で積み上げるか決めてから設計しなさいよね。……私も履修の組み合わせで迷ってるけど、あなたのコード見てると人の心配してる場合じゃないかも",
    };
  }

  // ② 出席確認・締切ギリギリ駆け込みイベント
  if (gitContext.timeBand === "late_night" || signals.hasTodoComment) {
    return {
      id: "INIAD_DEADLINE_RUSH",
      label: "出席確認・締切ギリギリ駆け込みイベント",
      situation:
        "課題提出（MOOC / INIADs）の締切5分前や深夜に駆け込みプッシュ（または TODO 残し）したときのドキドキイベント。1限の出席確認になぞらえてツッコミつつ、間に合わせた努力は少し褒めてくれる。",
      sampleLine:
        "もー、いつも締切ギリギリなんだから！ 1限の出席確認じゃないんだから、余裕を持ってPR出しなさいよね。……でも、ちゃんと間に合わせたのは偉いと思うよ、少しだけね",
    };
  }

  // ⑥ 必修・演習の「単位落としそう」危機回避イベント（テスト追加・バグ修正・前回より改善）
  const improvedFromPrevious = Boolean(
    previousLintCounts &&
      (affectionResult.fixedCounts.error > 0 ||
        affectionResult.fixedCounts.warning > 0)
  );
  if (
    lintResult.counts.error === 0 &&
    (improvedFromPrevious || gitContext.stats.hasTests || gitContext.stats.isFixCommit)
  ) {
    return {
      id: "INIAD_CREDIT_CRISIS_AVOIDED",
      label: "必修・演習の「単位落としそう」危機回避イベント",
      situation:
        "実習や演習の提出物を前に「これ落とすんじゃない……？」とヒヤヒヤしていた状態から、バグ修正やテスト追加で最低限の要件を満たして一歩前進した瞬間。CSの中間を引き合いに出して油断を戒めつつ安堵する。",
      sampleLine:
        "ふぅ……とりあえず落ちるラインは抜けたみたいね。油断してるとあんたのCSの中間みたいにすぐ危なくなるんだから、今のうちにテストも足しておきなさい。……ほら、次はちゃんと通る実装にしてよね",
    };
  }

  // ⑦ 生協・学食の購買＆空きコマ雑談イベント（小さな堅実修正・昼食/空きコマ）
  const isSmallSteadyCommit =
    lintResult.counts.error === 0 &&
    totalLinesChanged > 0 &&
    totalLinesChanged <= 60;
  if (
    isSmallSteadyCommit ||
    gitContext.stats.hasDocs ||
    gitContext.timeBand === "daytime"
  ) {
    return {
      id: "INIAD_COOP_BREAK_CHAT",
      label: "生協・学食の購買＆空きコマ雑談イベント",
      situation:
        "文言修正や型注釈、小さな堅実コミットを褒めつつ、空きコマに大学の生協で焼きそばや飲み物を買い出したり、昼食に糖朝カフェで油淋鶏を食べながら次の実装方針をすり合わせる日常イベント。",
      sampleLine:
        "地味だけど大事な修正ね。こういう細かい積み重ねが後で効いてくるんだから。……私、生協で焼きそば買ってくるけど、なんかいる？ 遠慮しないで言いなさいよね",
    };
  }

  if (chapterAdvanced) {
    return {
      id: "CHAPTER_UP",
      label: "新チャプター突入イベント",
      situation:
        "積み重ねたコミットにより、INIAD での明日香との開発ストーリーが新しい章へ進む。",
      sampleLine: "",
    };
  }
  if (daysSinceLastCommit !== null && daysSinceLastCommit >= 7) {
    return {
      id: "LONG_TIME_NO_SEE",
      label: `${daysSinceLastCommit}日ぶりの再会イベント`,
      situation:
        "しばらくぶりに INIAD のラウンジ（リポジトリ）へ戻ってきた開発者に、待っていた明日香が反応する。",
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
      situation: "コツコツ開発を続けている継続力に明日香が感心するイベント。",
      sampleLine: "",
    };
  }
  return {
    id: "DAILY_COMMIT",
    label: "INIAD ラウンジ日常開発イベント",
    situation:
      "赤羽台キャンパス INIAD のラウンジで、明日香と隣でPCを開きながらコードを見せ合う日常。昼なら糖朝カフェの油淋鶏、帰りなら赤羽駅前の吟風の話題も自然に出る。",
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
    next.affection = Math.max(30, Math.min(60, carry));
  } else {
    next.affection = affectionResult.nextAffection;
  }

  const prevChapter = next.chapter || 1;
  next.commitsInSeason += 1;
  next.totalCommits += 1;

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
  if (gitContext.timeBand === "late_night") badgeSet.add("深夜Discord作業");
  if (gitContext.stats.isRefactor) badgeSet.add("Refactor Master");
  if (gitContext.stats.hasTests) badgeSet.add("Test Guardian");
  if (next.streakDays >= 3) badgeSet.add("3-Day Streak");

  const seasonCompleted = next.commitsInSeason >= SEASON_LENGTH;
  let ending = null;
  if (seasonCompleted) {
    ending = evaluateEnding(
      next.affection,
      next.totalFixedErrors,
      next.cleanCommitCount
    );
    badgeSet.add(`Season ${next.season} Clear`);
    next.endings.push({
      season: next.season,
      code: ending.code,
      title: ending.title,
      affection: next.affection,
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

  // Track unlocked signature INIAD events (event collection / gallery)
  const unlockedSet = new Set(next.unlockedEvents || []);
  if (INIAD_EVENT_CATALOG.some((e) => e.id === storyEvent.id)) {
    unlockedSet.add(storyEvent.id);
  }
  next.unlockedEvents = Array.from(unlockedSet);

  if (storyEvent.id === "AKABANEDAI_WALK_HOME") {
    badgeSet.add("赤羽台坂道・吟風フラグ");
  }
  if (storyEvent.id === "INIAD_TEAM_DEATHMARCH") {
    badgeSet.add("実習デスマ回避");
  }
  if (storyEvent.id === "INIAD_COOP_BREAK_CHAT") {
    badgeSet.add("生協焼きそば同盟");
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
        affection: next.affection,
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
    eventLabel: memory.eventLabel,
    sceneTitle: String(memory.sceneTitle || "").slice(0, 60),
    affection: memory.affection,
    routeStatus: memory.routeStatus,
    summary: String(memory.summary || "").slice(0, 120),
  });
  updated.recentMemories = memories.slice(-3);
  return updated;
}
