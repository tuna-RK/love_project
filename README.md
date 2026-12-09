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

## 他の人が自分のリポジトリに導入する手順（最短 2 分）

### 方法 A：Reusable Workflow として導入する（おすすめ）

自分のリポジトリに **YAML ファイルを 1 つ追加するだけ** で導入できます。スクリプトやテスト一式をコピーする必要はありません。

#### Step 1. ワークフローファイルを作成する

導入したいリポジトリに `.github/workflows/love-sim.yml` を作成し、以下を貼り付けます。

```yaml
name: Love Sim
on:
  pull_request:
    types: [opened, synchronize, reopened]
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  issues: write
  pull-requests: write

jobs:
  love-sim:
    uses: tuna-RK/love_project/.github/workflows/reusable-love-sim.yml@main
    secrets:
      # OpenAI API を使わない場合（ローカルフォールバック / GitHub Models）は省略可
      OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

> **Note**: リポジトリのデフォルトブランチが `master` などの場合は `branches: [main]` を合わせて変更してください。

#### Step 2. AI セリフ生成方式を選ぶ（3 パターン）

1. **API キーなしでそのまま使う（ローカルフォールバック）**
   - 追加設定は不要です。Step 1 のまま push するだけで、Lint 重大度に応じた好感度計算・イベント分岐・内蔵セリフで動作します。
2. **OpenAI API で毎回オリジナルのセリフを生成する**
   - 導入先リポジトリの `Settings > Secrets and variables > Actions > Secrets` で **`OPENAI_API_KEY`** を登録します。
3. **GitHub Models を使う（OpenAI キー不要）**
   - `love-sim.yml` に `with: llm_provider: github-models` と `permissions: models: read` を追加します（利用するモデル例：`gpt-4o-mini` 等）。

```yaml
permissions:
  contents: read
  issues: write
  pull-requests: write
  models: read

jobs:
  love-sim:
    uses: tuna-RK/love_project/.github/workflows/reusable-love-sim.yml@main
    with:
      llm_provider: github-models
      llm_model: gpt-4o-mini
```

#### Step 3. Actions の権限を確認する

導入先リポジトリの `Settings > Actions > General > Workflow permissions` が **Read repository contents and packages permissions** 以上になっており、ワークフローの `permissions` で `issues: write` / `pull-requests: write` が許可されていることを確認してください。

#### Step 4. 動作確認する

- `main` へ何か 1 コミット push するか、テスト用の PR を作成します。
- 成功すると **Issues** タブに **`[Love Sim] 開発恋愛日誌 — 藤堂 明日香（INIAD）`** が自動作成され、ステータス画面と Ep.1 のコメントが投稿されます（`main` ブランチの Git 履歴は汚れません）。

---

### Reusable Workflow オプション一覧（`with:`）

| パラメータ | 既定値 | 説明 |
| :--- | :--- | :--- |
| `llm_provider` | `openai` | `openai` / `github-models` / `openai-compatible` |
| `llm_model` | `gpt-4.1-mini` | 使用するモデル名 |
| `llm_base_url` | `""` | `openai-compatible` 利用時のカスタムエンドポイント URL |
| `config_path` | `love-sim.config.json` | カスタム設定ファイルのパス |
| `eslint_report_path` | `eslint-report.json` | ESLint JSON レポート出力パス |
| `ruff_report_path` | `ruff-report.json` | Ruff (Python) JSON レポート出力パス |
| `biome_report_path` | `biome-report.json` | Biome JSON レポート出力パス |
| `engine_ref` | `main` | エンジン側リポジトリの参照ブランチ / タグ |

---

### 方法 B：Fork してキャラやイベントを独自に作り変えて使う

ヒロインの性格・世界観・セリフを自分好みに書き換えたい場合は、このリポジトリを Fork して以下を編集してください。

1. `scripts/lib/story_engine.mjs`: ヒロイン設定（`ASUKA_PROFILE`）・舞台（`INIAD_WORLD`）・イベント条件（`STORY_EVENT_RULES`）
2. `scripts/lib/prompt_builder.mjs`: プロンプト（`buildPsychologicalSafetySystemPrompt`）とローカルフォールバック台本
3. 他リポから自分の Fork を Reusable Workflow として呼ぶ場合は、`.github/workflows/reusable-love-sim.yml` 内の `repository: tuna-RK/love_project` を自分の `<owner>/<repo>` に書き換えてください。

---

### `love-sim.config.json` によるノーコードカスタマイズ

導入先リポジトリのルートに `love-sim.config.json` を置くと、コードを書き換えずにシーズン長・スコア係数・独自 Lint ルール等を調整できます。

```json
{
  "seasonLength": 20,
  "initialAffection": 40,
  "scoringRules": {
    "cleanCommitBonus": 10,
    "testBonus": 5
  },
  "extraLintRules": [
    {
      "id": "custom/no-alert",
      "severity": "warning",
      "regex": "\\balert\\(",
      "message": "本番コードでの alert() 使用は避けてください。"
    }
  ],
  "llm": {
    "provider": "openai",
    "model": "gpt-4.1-mini"
  }
}
```

- **対応 Linter アダプター**: ESLint（`eslint.config.*` / `.eslintrc*` があれば自動実行）、Python Ruff（Runner に `ruff` が入っていれば自動実行）、Biome（`biome.json` とローカル導入があれば自動実行）、組み込み静的チェッカー（設定不要で常時動作）。
- **トラブルシューティング**:
  - Fork からの PR では GitHub のセキュリティ仕様により `GITHUB_TOKEN` が読み取り専用になるため、Issue / PR コメントはスキップされ、**Actions の Summary タブ**にレビュー結果が出力されます。
  - 恋愛日誌 Issue を閉じると、次回の push / PR 時に新しい日誌 Issue が新規作成されます（リセットしたいときに便利です）。

---

## ローカルでのテスト・ドライラン

```bash
# ユニットテストを実行
node --test tests/love_sim.test.mjs

# 現在の HEAD コミットを対象にドライラン（GitHub / OpenAI API 通信なし）
DRY_RUN=true EVENT_NAME=pull_request PR_NUMBER=2 BASE_REF=HEAD~1 HEAD_REF=HEAD node scripts/love_review.mjs
```
