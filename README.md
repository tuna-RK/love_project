# Love Sim Review & Commit Story (GitHub Actions)

PR のコードレビューや普段の `main` へのコミットが進むごとに、**Lint の重大度と連動した好感度システム**でストーリーが進展する恋愛シミュレーション風 GitHub Actions です。

## コンセプト

- **課題**: PR を出すたびに Linter やレビュアーにボコボコにされ、開発者のメンタルが削られてしまう。
- **解決策**: 技術的指摘の正確さを一切落とさずに、**心理的安全性（好感度）を最大化する 4 層プロンプトエンジニアリング**と、**「修正すれば必ず報われる」決定論的好感度システム**を導入。
- **趣味リポ運用への配慮**:
  - セーブデータは **専用の固定 Issue（`[Love Sim] 開発恋愛日誌`）** に保存するため、**`main` ブランチの Git 履歴を一切汚しません**。
  - `OPENAI_API_KEY` 未設定時や API 障害時はローカルフォールバックで動作し、お遊び Action で開発の CI を赤く止めません。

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
   │
   ├── 3. Affection & Story Engine   (scripts/lib/affection_engine.mjs, story_engine.mjs)
   │        重大度ペナルティ・修正ボーナス・クリーンボーナスを再現性100%で計算
   │        専用固定 Issue に累計好感度・チャプター(全5章/20コミット完結)・PR推移ログを永続化
   │
   └── 4. Psychological Safety Layer (scripts/lib/prompt_builder.mjs, renderer.mjs)
            4層プロンプト（ペルソナ×好感度フェーズ / 心理的安全性ガードレール / 技術忠実性 / イベント文脈）
            OpenAI Responses API（未設定時はローカルフォールバック）でセリフと修正案を生成
```

### Lint 重大度 × 好感度スコア設計

| 項目 | 条件 | スコア変化 |
| :--- | :--- | :---: |
| Critical / Security | 秘密鍵露出、`eval` / `innerHTML`、セキュリティ系 ESLint ルール | `-35 / 件`（上限 `-70`） |
| Lint Error | ESLint Error、`debugger;`、空 `catch`、コンフリクトマーカー | `-12 / 件`（上限 `-36`） |
| Lint Warning | ESLint Warning、`console.log`、`TODO/FIXME`、`any` 型、140文字超 | `-3 / 件`（上限 `-15`） |
| **修正ボーナス** | 前回コミットより Critical / Error / Warning を解消 | **`+25` / `+15` / `+4` / 件** |
| **Clean Commit** | Critical 0 / Error 0 / Warning 0 | **`+10`** |
| **開発衛生ボーナス** | テスト追加(`+5`) / リファクタ(`+4`) / ドキュメント(`+2`) / 丁寧なメッセージ(`+2`) | 加算 |

---

## 機能一覧

1. **PR レビューモード（`pull_request`）**
   - コミットを追加（`synchronize`）するたびに PR コメントを更新し、**コミットごとの好感度推移ログ（折りたたみ表）** と **好感度スコア計算内訳** を可視化します。
   - 同時に専用固定 Issue にもエピソードを追記します。
2. **`main` 直接 push モード（`push`）**
   - 趣味リポで普段通り `main` へ push するだけで、専用固定 Issue のステータス画面（全 3 ヒロインの好感度ゲージ・進捗バー・実績バッジ・エンディング記録）が自動更新され、コメント欄に新しいエピソードが積み上がります。
3. **20 コミット＝1 シーズン完結＆周回プレイ**
   - Chapter 1〜5 で進行し、20 コミット目に累計好感度と修正実績に応じたマルチエンディング（`TRUE END` / `HAPPY END` / `NORMAL END` / `DEBUG END`）に到達。21 コミット目から自動的に Season 2 へ周回します。
4. **3 人のヒロイン切替**
   - `tsundere`（美咲・ツンデレ幼馴染） / `oneesan`（紗良・包容力のある先輩） / `kohai`（凛・論理的なクール後輩） / `auto`（コミット内容で自動登場）
   - 切替方法：PR にラベル `heroine:oneesan` 等を付与、またはリポジトリ変数 `LOVE_SIM_HEROINE` を設定。

---

## セットアップ

1. **（任意）OpenAI API キーの設定**
   - リポジトリの `Settings > Secrets and variables > Actions > Secrets` に `OPENAI_API_KEY` を登録します。
   - 未登録のままでもローカルフォールバックモードで動作します。
2. **（任意）ヒロイン設定・モデル変更**
   - `Variables` に以下を設定できます：
     - `LOVE_SIM_HEROINE`: `tsundere`（既定） / `oneesan` / `kohai` / `auto`
     - `LOVE_SIM_OPENAI_MODEL`: `gpt-4.1-mini`（既定）
3. **ESLint 連携（任意）**
   - リポジトリルートに `package.json` と `eslint.config.*`（または `.eslintrc*`）がある場合、ワークフローが自動で ESLint JSON レポートを生成して取り込みます。
   - 未導入のリポジトリでも組み込み軽量チェッカーがそのまま動作します。

---

## ローカルでのテスト・ドライラン

外部パッケージのインストールは不要です（Node.js 22+ 標準機能のみ）。

```bash
# ユニットテストを実行
node --test tests/love_sim.test.mjs

# 現在の HEAD コミットを対象にドライラン（GitHub / OpenAI API 通信なし）
DRY_RUN=true EVENT_NAME=pull_request PR_NUMBER=1 BASE_REF=HEAD~1 HEAD_REF=HEAD HEROINE=tsundere node scripts/love_review.mjs
```

---

## アドベントカレンダー向けデモ手順（3 コミットでデレる実演）

1. 新しいブランチを切り、わざと `debugger;` や `console.log()` を含むコミットで PR を作成 → **ヒロインが心配しつつ正確に指摘（好感度ダウン・`WARNING`）**
2. `debugger;` を削除した 2 つ目のコミットを push → **「直してくれたんだ！」と修正ボーナスで好感度回復**
3. 残りの警告も解消してテストを追加した 3 つ目のコミットを push → **全エラー解消イベント発生＋好感度大幅アップでデレる！PR コメント内の推移ログ表に 3 コミットの変化が並ぶ**
