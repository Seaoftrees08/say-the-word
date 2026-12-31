# GCP Firestore / Gemini API セットアップガイド

このプロジェクトでは、データベースとして **Google Cloud Platform (GCP) の Firestore (ネイティブ モード)** を使用し、AI機能として **Gemini Helium（思考レベル `LOW`）** を使用します。

以下の手順に従って、GCP プロジェクトおよびデータベースをセットアップしてください。

---

## 1. GCP プロジェクトの作成と初期設定

1. **[Google Cloud コンソール](https://console.cloud.google.com/)** にアクセスします。
2. 画面上部のプロジェクト選択ドロップダウンから **「新しいプロジェクト」** を作成します（例: `say-the-word`）。
3. 作成したプロジェクトを選択します。

---

## 2. Firestore データベースの作成（ネイティブ モード）

このアプリケーションは、リアルタイム同期のために Firestore の「ネイティブ モード」を使用します。

1. GCP コンソールのナビゲーションメニューから **「Firestore」** を検索して選択します。
2. **「データベースの作成」** をクリックします。
3. 以下の設定を選択します：
   - **データベースのタイプ:** **Firestore ネイティブ モード (Native mode)** を選択します（※データストア モードでは動作しません）。
   - **ロケーション:** アプリケーションの利用者に最も近いリージョンを選択します（例: 東京リージョン `asia-northeast1`）。
   - **セキュリティ ルール:** 初期開発時は **「テストモード」** を選択します（※本番運用時は適切なルールに変更してください）。
4. **「データベースを作成」** をクリックして作成を完了します。

---

## 3. 必要な API の有効化

プロジェクトで Firestore API を有効化します。

1. GCP コンソールの **「API とサービス」 > 「有効な API とサービス」** に移動します。
2. 画面上部の **「API とサービスの有効化」** をクリックします。
3. 以下の API を検索して有効化します：
   - **Firestore API** (すでに有効化されている場合があります)

---

## 4. サービス アカウントの作成と秘密鍵の生成 (サーバー側)

サーバー側（Next.js の API ルート等）から Firestore にアクセスするためのサービスアカウントを作成します。

### Step 1: サービスアカウントの作成とロールの付与
1. GCP コンソールの **「IAM と管理」 > 「サービス アカウント」** に移動します。
2. **「サービス アカウントを作成」** をクリックします。
3. サービスアカウント名を入力し（例: `say-the-word-backend`）、**「作成して続行」** をクリックします。
4. このサービスアカウントに、Next.js バックエンドから Firestore にアクセスするための以下のロールを付与します。

   - **Cloud Datastore ユーザー** (ロール ID: `roles/datastore.user`)
     - Firestore データベースの読み書きを行うための権限です。

5. **「続行」**、**「完了」** の順にクリックします。

### Step 2: 秘密鍵の生成とダウンロード
1. 作成したサービスアカウントのメールアドレスをクリックして詳細画面を開きます。
2. **「キー (Keys)」** タブを選択します。
3. **「鍵を追加」 > 「新しい鍵を作成」** をクリックします。
4. キーのタイプとして **「JSON」** を選択し、**「作成」** をクリックします。
5. 秘密鍵ファイル（JSON 形式）がローカルにダウンロードされます。
   > ⚠️ **セキュリティ警告**: ダウンロードした JSON ファイルは認証用の秘密鍵が含まれています。絶対に Git リポジトリにコミット（プッシュ）しないでください。

### Step 3: `.env` への反映
ダウンロードした JSON ファイル内のキーと値を元に、プロジェクトの `.env` ファイルに以下のように設定します：

```env
FIREBASE_PROJECT_ID="GCPのプロジェクトID"
FIREBASE_CLIENT_EMAIL="サービスアカウントのメールアドレス"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQ...\n-----END PRIVATE KEY-----\n"
```

> 💡 **各環境変数の詳細と確認方法**:
> - **`FIREBASE_PROJECT_ID`**: Google Cloud プロジェクト自体の識別子（ID）です。
>   - **取得方法**: ダウンロードした JSON ファイル内の `"project_id"` の値（例: `say-the-word-12345`）をそのままコピーします。
>   - ⚠️ **注意**: これは Firestore のデータベース名/ID（通常は `(default)`）や、Firestore のテーブル（コレクション）名（`rooms` や `messages` など）のことではありません。
> - **`FIREBASE_CLIENT_EMAIL`**: 作成したサービスアカウントのメールアドレスです。
>   - **取得方法**: ダウンロードした JSON ファイル内の `"client_email"` の値（例: `say-the-word-backend@your-project-id.iam.gserviceaccount.com`）をコピーします。
> - **`FIREBASE_PRIVATE_KEY`**: 認証用の秘密鍵です。
>   - **取得方法**: ダウンロードした JSON ファイル内の `"private_key"` の値（`-----BEGIN PRIVATE KEY-----\n...` で始まる非常に長い文字列）をコピーします。
>   - ⚠️ **貼り付け時の注意**: 値をダブルクォーテーションで囲み、改行を表す文字 `\n` がそのまま 1 行の文字列として含まれるように貼り付けてください。

---

## 5. Web アプリケーション認証情報の設定 (クライアント側)

クライアント側の Firebase SDK で Firestore に直接接続するために、API キー等の設定が必要です。
GCP プロジェクトは裏側で Firebase プロジェクトと紐づいているため、以下のいずれかの方法で設定情報を取得できます。

### 推奨: Firebase コンソールから取得する手順
1. **[Firebase コンソール](https://console.firebase.google.com/)** にアクセスします。
2. **「プロジェクトを追加」** をクリックし、**「既存の Google Cloud プロジェクトを追加」** の一覧から、先ほど作成した GCP プロジェクトを選択して追加します。
3. プロジェクト設定（⚙️マーク）を開き、**「アプリを追加」 > 「Web アプリ (</>)」** を選択します。
4. アプリ登録後、表示される `firebaseConfig` の値を `.env` に設定します：

```env
NEXT_PUBLIC_FIREBASE_API_KEY="AIzaSy..."
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your-project-id.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-project-id"
```

### GCP コンソールのみで完結させる場合 (代替手段)
GCP コンソールから直接 API キーを取得することも可能です。
1. **「API とサービス」 > 「認証情報」** に移動します。
2. **「認証情報を作成」 > 「API キー」** をクリックし、作成されたキーを `NEXT_PUBLIC_FIREBASE_API_KEY` に設定します。
3. 残りの環境変数は以下のように手動で設定します：
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`: `[GCPのプロジェクトID].firebaseapp.com`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`: `[GCPのプロジェクトID]`

---

## 6. Gemini API キーの設定

[Google AI Studio](https://aistudio.google.com/apikey) で、Gemini Helium を利用できるプロジェクトの API キーを発行し、`.env` に設定します。

```env
GEMINI_API_KEY="AI Studio で発行した API キー"
```

`GEMINI_API_KEY` はサーバー側で使用します。Cloud Run では Secret Manager のシークレットを環境変数として参照します。

---

## 7. Firestore セキュリティルールの設定

初期設定時に「テストモード」を選択した場合、ルールは以下のようになります。本番環境や安定稼働時は適切な読み書きルールに設定してください。

GCP コンソールの **「Firestore」 > 「ルール (Rules)」** タブから編集が可能です。

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /rooms/{roomId} {
      allow read, write: if true;

      match /messages/{messageId} {
        allow read, write: if true;
      }
    }
  }
}
```

---

## 8. Firestore TTL（有効期限）による自動クリーンアップの設定

プレイヤーが途中でブラウザを閉じたりして正常にクリーンアップ処理が走らなかった古いルームデータを自動的に削除するため、Firestore の TTL（Time to Live）機能を使用します。

### 設定手順

1. **[Google Cloud コンソール](https://console.cloud.google.com/)** にアクセスし、プロジェクトを開きます。
2. ナビゲーションメニューから **「Firestore」** を検索して選択します。
3. データベース一覧が表示されるので、対象のデータベース（例: **`say-the-word`**）をクリックして選択します。
4. 左側のナビゲーションメニューから **「Time-to-live (TTL)」** を選択します。
5. 画面上部の **「ポリシーを作成 (Create Policy)」** をクリックします。
6. 以下の通り設定を入力します：
   - **コレクション グループ (Collection group):** `rooms`
   - **タイムスタンプ フィールド (Timestamp field):** `expireAt`
7. **「作成 (Create)」** をクリックします。

> 💡 **補足**:
> - 現在、Firebase コンソールはマルチデータベース（名前付きデータベース）の一部の管理機能（TTL設定のUIなど）に対応していません。そのため、GCP コンソールから設定を行う必要があります。
> - TTL ポリシーが反映されるまで、最大で数時間〜24時間程度かかる場合があります。
> - 反映後は、`expireAt` に設定された日時（ルーム作成の24時間後）を過ぎたドキュメントが Google 側によって自動的にクリーンアップされるようになります。

---

## 確認チェックリスト

- [ ] GCP プロジェクトが作成されている
- [ ] Firestore が **「ネイティブ モード」** で有効化されている
- [ ] AI Studio で発行した **`GEMINI_API_KEY`** が設定されている
- [ ] クライアント用環境変数（`NEXT_PUBLIC_FIREBASE_`）が `.env` に設定されている
- [ ] IAM でサービスアカウントが作成され、**「Cloud Datastore ユーザー」** ロールが付与されている
- [ ] サービスアカウントから JSON 秘密鍵が生成され、サーバー用環境変数（`FIREBASE_`）が `.env` に設定されている
- [ ] Firestore の `rooms` コレクションに対して `expireAt` フィールドを使用した **TTL ポリシー** が設定されている

