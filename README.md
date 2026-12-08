# Love Sim Review & Commit Story — 藤堂 明日香（INIAD Edition）

PR のコードレビューや普段の `main` へのコミットが進むごとに、**Lint の重大度と連動した好感度システム**でストーリーが進展する恋愛シミュレーション風 GitHub Actions です。

## コンセプト

- **課題**: PR を出すたびに Linter やレビュアーにボコボコにされ、開発者のメンタルが削られてしまう。
- **解決策**: 技術的指摘の正確さを損なうことなく、**心理的安全性（好感度）を最大化する 4 層プロンプトエンジニアリング**と、**「修正すれば必ず報われる」決定論的好感度システム**を提唱。
- **趣味リポ運用への配慮**:
  - セーブデータは **専用の固定 Issue（`[Love Sim] 開発恋愛日誌`）** に保存するため、**`main` ブランチの Git 履歴を一切汚しません**。
  - `OPENAI_API_KEY` 未設定時や API 障害時はローカルフォールバックで動作し、CI を赤く止めません。

---

## ヒロイン設定（単独特化）

- **藤堂 明日香（とうどう あすか）**
- **所属**: 東洋大学 情報連携学部（INIAD）
- **舞台**: 赤羽台キャンパス（INIAD・1食は20時まで、20時〜23時は WELLB、23時〜翌朝はすべて閉館済みのため自宅からの Discord 通話）、2食、生協、糖朝カフェ（昼食の油淋鶏）、赤羽駅への坂道・吟風（帰り道のラーメン）
- **人物造形**: INIAD でいつも PC を開いている、負けず嫌いで面倒見のいい同期。「情報連携」の精神を大事にしており、属人化したコードや型・ドキュメント不足を見ると放っておけないが、綺麗に直すと素直に褒めてデレてくれる。

### 7 つの INIAD 専用イベント（イベント回収図鑑つき）

| イベント | 発生条件 | シチュエーション |
| :--- | :--- | :--- |
| **情報漏洩・セキュリティインシデント即バッドエンドイベント** | API キー直書き、SQL インジェクション、平文パスワード比較、`eval` 等（`BAD_END`） | 情報倫理・セキュリティ講義を忘れた実装に絶望しつつ、今すぐ直して挽回するよう迫る |
| **チーム演習（INIAD実習）デスマ回避イベント** | 大規模変更、`any` 型、空 `catch`、コンフリクトマーカー、複数 Error | 発表前日の夜、1食が20時で閉まって WELLB へ移動（23時以降の深夜は Discord 通話）し、一緒にデバッグ |
| **科目群選択・履修登録の迷走イベント** | 深い相対パス参照・循環依存・多ディレクトリ横断警告・方針迷走コミット | 2食で ICT / UX / シス / ソフトウェアの履修計画に頭を抱えながら依存関係にツッコむ |
| **出席確認・締切ギリギリ駆け込みイベント** | 深夜（0〜4時）コミット、または `TODO` / `FIXME` 残し | MOOC / INIADs の締切 5 分前・1 限の出席確認のような駆け込みプッシュにツッコむ |
| **赤羽台坂道・キャンパス帰りイベント** | 前回の重大指摘解消、リファクタ完了、`HAPPY_ROUTE` 到達 | 赤羽台から赤羽駅への坂道を一緒に下り、吟風や糖朝カフェに寄るフラグが立つ |
| **必修・演習の「単位落としそう」危機回避イベント** | バグ修正やテスト追加で前回より健全性が向上・Error ゼロで前進 | 単位を落とすラインを抜けた安堵と、CS の中間を引き合いに出した油断防止の激励 |
| **生協・学食の購買＆空きコマ雑談イベント** | 文言修正・型注釈・小さな堅実コミットや昼間の開発 | 空きコマに生協で焼きそばを買い出したり、昼の糖朝カフェの油淋鶏の話題で和む |

---

## アーキテクチャ（責務分離）

```text
GitHub Actions (pull_request / push to main / workflow_dispatch)
   │
   ├── 1. Git Context Collector      (scripts/lib/git_context.mjs)
   │        コミットメッセージ・差分・時刻(JST)・テスト/リファクタ等の衛生行動を収集
   │
   ├── 2. Deterministic Lint Layer   (scripts/lib/lint_analyzer.mjs)
   │        ESLint JSON レポート（存在時）＋ 組み込み軽量静的チェッカーで重大度分類
   │        （APIキー露出 / SQLi / 平文パスワード / eval / debugger / 空catch / any / 深い相対import / TODO 等）
   │
   ├── 3. Affection & Story Engine   (scripts/lib/affection_engine.mjs, story_engine.mjs)
   │        重大度ペナルティ・修正ボーナス・クリーンボーナスを再現性100%で計算
   │        専用固定 Issue に好感度・チャプター(全5章/20コミット完結)・イベント図鑑(7種)・直近記憶・PR推移ログを保存
   │
   └── 4. Psychological Safety Layer (scripts/lib/prompt_builder.mjs, renderer.mjs)
            4層プロンプト（INIAD世界観＆明日香口調 / 心理的安全性ガードレール / 技術忠実性 / 直近記憶・イベント文脈）
            OpenAI Responses API（未設定時はローカルフォールバック）でセリフと修正案を生成
```

---

## 他リポジトリでの再利用（Reusable Workflow）

他の趣味リポジトリでも、`.github/workflows/love-sim.yml` を置くだけで同じ仕組みを導入できます。

```yaml
name: Love Sim
on:
  pull_request:
    types: [opened, synchronize, reopened]
  push:
    branches: [main]

permissions:
  contents: read
  issues: write
  pull-requests: write

jobs:
  love-sim:
    uses: tuna-RK/love_project/.github/workflows/reusable-love-sim.yml@main
    secrets:
      OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

### カスタマイズ（`love-sim.config.json` / 変数）

リポジトリルートに `love-sim.config.json` を置くと、シーズン長・初期好感度・スコア係数・独自 Lint ルール・LLM プロバイダー（`openai` / `github-models` / `openai-compatible`）を上書きできます。

- **対応 Linter アダプター**: ESLint (`eslint-report.json`), Python Ruff (`ruff-report.json`), Biome (`biome-report.json`), 組み込み静的チェッカー（`registerLintAdapter()` で拡張可能）
- **LLM なしでも動作**: `OPENAI_API_KEY` 未設定時はローカルフォールバックで動作します。`LOVE_SIM_LLM_PROVIDER=github-models` を指定すると `GITHUB_TOKEN` を使った GitHub Models API 経由でも生成できます。

---

## ローカルでのテスト・ドライラン

```bash
# ユニットテストを実行
node --test tests/love_sim.test.mjs

# 現在の HEAD コミットを対象にドライラン（GitHub / OpenAI API 通信なし）
DRY_RUN=true EVENT_NAME=pull_request PR_NUMBER=2 BASE_REF=HEAD~1 HEAD_REF=HEAD node scripts/love_review.mjs
```
