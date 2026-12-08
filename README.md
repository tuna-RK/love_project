# Love Sim Review & Commit Story — INIAD HUB-1 Edition

PR のコードレビューや普段の `main` へのコミットが進むごとに、**Lint の重大度と連動した好感度システム**でストーリーが進展する恋愛シミュレーション風 GitHub Actions です。

## コンセプト

- **課題**: PR を出すたびに Linter やレビュアーにボコボコにされ、開発者のメンタルが削られてしまう。
- **解決策**: 技術的指摘の正確さを損なうことなく、**心理的安全性（好感度）を最大化する 4 層プロンプトエンジニアリング**と、**「修正すれば必ず報われる」決定論的好感度システム**を提唱。
- **趣味リポ運用への配慮**:
  - セーブデータは **専用の固定 Issue（`[Love Sim] 開発恋愛日誌`）** に保存するため、**`main` ブランチの Git 履歴を一切汚しません**。
  - `OPENAI_API_KEY` 未設定時や API 障害時はローカルフォールバックで動作し、CI を赤く止めません。

---

## メインヒロイン設定

- **藤堂 明日香（とうどう あすか）**（`asuka` / 既定）
- **所属**: 東洋大学 情報連携学部（INIAD）
- **舞台**: 赤羽台キャンパス（INIAD HUB-1）
- **性格**: いつも HUB-1 で PC を開いている、負けず嫌いで面倒見のいい同期。「情報連携」の精神を大事にし、属人コードや型・テストのない実装を見ると放っておけないが、綺麗に直すと素直に褒めてデレてくれる。

> PR ラベル（`heroine:asuka` / `heroine:oneesan` / `heroine:kohai`）やリポジトリ変数 `LOVE_SIM_HEROINE`（`auto` 対応）で別キャラへの切替も可能です。

### 4 つの INIAD 専用イベント

| イベント | 発生条件 | シチュエーション |
| :--- | :--- | :--- |
| **① チーム演習（INIAD実習）デスマ回避イベント** | 大規模 PR、`any` 型・空 `catch`・マージコンフリクト・複数 Error 検出時 | 発表前日の深夜、HUB-1（または Discord 通話）で隣の席に座って朝まで一緒にデバッグ |
| **② 出席確認・締切ギリギリ駆け込みイベント** | 深夜（0〜4時）コミット、または `TODO` / `FIXME` 残し時 | MOOC / INIADs の締切 5 分前・1 限の出席確認のような駆け込みプッシュにツッコミつつ労う |
| **③ 赤羽台坂道・キャンパス帰りイベント** | 前回の Error / Critical 解消、リファクタ完了、`HAPPY_ROUTE` 到達時 | 赤羽台キャンパスから赤羽駅へ向かう坂道を一緒に下り、ラーメンやカフェに寄るフラグが立つ |
| **④ 情報漏洩・セキュリティインシデント即バッドエンドイベント** | API キー直書き、SQL インジェクション、平文パスワード比較、`eval` 等（`BAD_END`） | 情報倫理・セキュリティ講義を忘れた実装に絶望しつつ、今すぐ修正して挽回するよう迫る |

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
   │        （APIキー露出 / SQLi / 平文パスワード / eval / debugger / 空catch / any / TODO 等）
   │
   ├── 3. Affection & Story Engine   (scripts/lib/affection_engine.mjs, story_engine.mjs)
   │        重大度ペナルティ・修正ボーナス・クリーンボーナスを再現性100%で計算
   │        専用固定 Issue に累計好感度・チャプター(全5章/20コミット完結)・直近エピソード記憶・PR推移ログを保存
   │
   └── 4. Psychological Safety Layer (scripts/lib/prompt_builder.mjs, renderer.mjs)
            4層プロンプト（INIAD世界観×好感度フェーズ / 心理的安全性ガードレール / 技術忠実性 / 直近記憶・イベント文脈）
            OpenAI Responses API（未設定時はローカルフォールバック）でセリフと修正案を生成
```

### Lint 重大度 × 好感度スコア設計

| 項目 | 条件 | スコア変化 |
| :--- | :--- | :---: |
| Critical / Security | API キー・秘密鍵露出、SQLi、平文パスワード、`eval` / `innerHTML` | `-35 / 件`（上限 `-70`） |
| Lint Error | ESLint Error、`debugger;`、空 `catch`、コンフリクトマーカー | `-12 / 件`（上限 `-36`） |
| Lint Warning | ESLint Warning、`console.log`、`TODO/FIXME`、`any` 型、160文字超 | `-3 / 件`（上限 `-15`） |
| **修正ボーナス** | 前回コミットより Critical / Error / Warning を解消 | **`+25` / `+15` / `+4` / 件** |
| **Clean Commit** | Critical 0 / Error 0 / Warning 0 | **`+10`** |
| **開発衛生ボーナス** | テスト追加(`+5`) / リファクタ(`+4`) / ドキュメント(`+2`) / 丁寧なメッセージ(`+2`) | 加算 |

---

## セットアップ

1. **（任意）OpenAI API キーの設定**
   - `Settings > Secrets and variables > Actions > Secrets` に `OPENAI_API_KEY` を登録（未登録時はローカルフォールバックで動作）。
2. **（任意）変数設定**
   - `LOVE_SIM_HEROINE`: `asuka`（既定） / `oneesan` / `kohai` / `auto`
   - `LOVE_SIM_OPENAI_MODEL`: `gpt-4.1-mini`（既定）
3. **ESLint 連携（任意）**
   - ルートに `package.json` と `eslint.config.*`（または `.eslintrc*`）がある場合、ワークフローが自動で ESLint JSON レポートを取り込みます。

---

## ローカルでのテスト・ドライラン

```bash
# ユニットテストを実行
node --test tests/love_sim.test.mjs

# 現在の HEAD コミットを対象にドライラン（GitHub / OpenAI API 通信なし）
DRY_RUN=true EVENT_NAME=pull_request PR_NUMBER=2 BASE_REF=HEAD~1 HEAD_REF=HEAD HEROINE=asuka node scripts/love_review.mjs
```
