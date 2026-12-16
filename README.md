# PLANINVEST Compass（コンパス）

**コンパスは、PLANINVESTの人材育成と内部統制を支える自社開発の学習管理システム（LMS）を目指します。** KDDIの「ラーニングスター」での学習体験を参考に、新入社員から既存社員まで、必要な業務を練習し、配属後も学び直せる場をつくります。

[開発方針を読む（2026年12月16日）](docs/PRODUCT_VISION.md) — 社員と管理者の使い方、教材の内製化、受講記録、プライバシーマーク取得・維持に向けた支援の範囲をまとめています。

現在の学習版は、新入社員向けの模擬演習と確認クイズが中心です。学習履歴はブラウザ内に保存され、全社の受講管理は今後の開発対象です。

> **現在の状態：再構築版のアプリコードを実装・保存済み。** 旧Sites版から元ソースを回収できなかったため、Notionに残った要件に基づく別実装です。旧版との機能・内容の完全一致は未検証です。GitHub Pagesはリポジトリ側で有効化されておらず、Actionsの公開ステップは停止しています。

## リンク

- [学習版アプリ（所有者限定）](https://planinvest-campus-waka-20261204.e2001527.chatgpt.site)
- [Notion：開発タスク](https://app.notion.com/p/42de1617599a81e8a902e4365f845196)
- [Notion：仕様書・開発引継ぎ](https://app.notion.com/p/42de1617599a81a5becdfd9046924a60)
- [Notion：研修整備の親タスク](https://app.notion.com/p/42be1617599a81b0b5b8fc013462c88b)

## 既存アプリの仕様

2026-12-05時点のNotion記録では、6分野・45講座・180問。社内システム、IT・セキュリティ、AI活用、一般／金融コンプライアンス、宅建業法を収録し、たくだんの休憩コーナーもあります。模擬画面操作と確認クイズ、フォルダ型教材一覧、ブラウザ保存の学習履歴を含みます。社内規程との照合やiPhone実機検証、社員ごとの進捗管理は未完了です。

## 実装ファイル

- `index.html`：エントリーポイント
- `assets/styles.css`：レスポンシブUI
- `assets/app.js`：教材一覧、サイボウズ模擬操作、Authenticator模擬演習、判断練習、4問クイズ、ローカル学習履歴
- `assets/courses.js`：6分野45講座、各講座4問を生成する教材データ
- `scripts/check.mjs`：45講座・180問の整合性検証
- `.github/workflows/pages.yml`：検証と静的Pages配信の設定

GitHub Actionsの「Validate curriculum and JavaScript」は2026-12-06に成功しました。Pages公開は`Configure Pages`で `Get Pages site failed` と表示され停止しました。GitHubの **Settings → Pages → Source: GitHub Actions** を有効にしてください。GitHub Freeの非公開リポジトリはPagesの対象外の場合があります。GitHub Pagesを公開すると、Privateリポジトリでもサイト自体は原則インターネット公開です。

## 旧ソースの移行について

- 既存アプリは静的HTML/CSS/JavaScriptで、出力ディレクトリは `dist` と記録されています。
- 旧環境の参照コミット：`0ecd01d37e4232e46ee7703133448531023f18bb`（**本GitHubリポジトリ上のコミットではありません**）。
- 再構築版の `node scripts/check.mjs` とJS構文テストはGitHub Actions上で成功しています。元Sites版の完全移行は別途、元ソースの取得が必要です。
- **GitHub→旧Sitesアプリへの自動配信は未設定**です。GitHub Pagesは新たな公開先として設定中です。

## 情報管理

社内規程、顧客情報、認証情報・アクセストークン、実際の個人データを無確認でコミットしないでください。公開範囲はPrivateを維持してください。

移行の手順と完了条件は [docs/SOURCE_MIGRATION.md](docs/SOURCE_MIGRATION.md) を参照してください。
