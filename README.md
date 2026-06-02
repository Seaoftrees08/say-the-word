# Say the Word - AI説得協力ゲーム

3〜6人のプレイヤーが協力して、敵AIに秘密の言葉（キラーワード）を言わせるリアルタイムブラウザゲームです。  
Discord等で音声通話をしながら遊んでください！

## ゲーム内容

- **敵AI** を説得して「キラーワード」を言わせたら勝利
- **神AI** にヒントを聞いて、チームで戦略を練ろう
- 制限時間内にクリアできなければ敗北…
- 残り1分で「ラストスパートヒント」が自動発動！

## 開発者へ

### 使用ライブラリ

- **[Next.js](https://nextjs.org/) (App Router):** UIおよびアプリケーションフレームワーク。
- **[TypeScript](https://www.typescriptlang.org/):** 静的型付けによりコードの堅牢性を確保。
- **[Firebase (Firestore)](https://firebase.google.com/):** リアルタイムデータベース（ゲーム状態、メッセージの保存・同期用）。
- **[Firebase Admin SDK](https://firebase.google.com/docs/admin/setup):** サーバーサイドのFirestore操作。
- **[Google Cloud Vertex AI](https://cloud.google.com/vertex-ai):** Gemini 2.0 Flash-Lite を用いたAI応答生成。
- **[Tailwind CSS](https://tailwindcss.com/):** UIのスタイリング用。
- **[Lucide React](https://lucide.dev/):** UIアイコン用。

### セットアップ

1. リポジトリをクローン
2. `npm install` で依存パッケージをインストール
3. [Firebase セットアップガイド](./docs/firebase_setup.md) に従って `.env` を設定
4. `npm run dev` で開発サーバーを起動

### 環境変数

`.env` ファイルに以下の環境変数を設定してください。  
詳細は [Firebase セットアップガイド](./docs/firebase_setup.md) を参照。

| 変数名 | 説明 |
|--------|------|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase API キー |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase Auth ドメイン |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase プロジェクトID |
| `FIREBASE_PROJECT_ID` | Firebase プロジェクトID (サーバー用) |
| `FIREBASE_CLIENT_EMAIL` | サービスアカウント メールアドレス |
| `FIREBASE_PRIVATE_KEY` | サービスアカウント 秘密鍵 |
| `GOOGLE_CLOUD_PROJECT` | GCP プロジェクトID |
| `GOOGLE_CLOUD_LOCATION` | GCP リージョン (例: us-central1) |
