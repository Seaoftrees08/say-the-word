# Google Cloud Run への自動デプロイ設定ガイド (GitHub x Cloud Build)

このドキュメントでは、GitHub の特定ブランチ（例: `main`）にプッシュされた際に、Cloud Build を通じて Google Cloud Run に自動でデプロイする（CI/CD）方法について解説します。

## 1. 前提条件
- Google Cloud (GCP) アカウントがあること。
- Google Cloud プロジェクトが作成済みであること。
- デプロイ対象のソースコードが GitHub リポジトリで管理されていること。
- プロジェクトのルートディレクトリに `Dockerfile` が配置されていること。

## 2. Google Cloud プロジェクトの準備

### 2.1 必要な API の有効化
GCP コンソール（[Google Cloud Console](https://console.cloud.google.com/)）にアクセスし、以下の API を有効化します。
1. **Cloud Run API**
2. **Cloud Build API**
3. **Artifact Registry API** (コンテナイメージの保存先として推奨)
4. **Vertex AI API** (AI機能の利用に必須)

### 2.2 Artifact Registry リポジトリの作成
Cloud Build でビルドしたコンテナイメージを保存するためのリポジトリを作成します。
1. GCP コンソールの「Artifact Registry」に移動します。
2. 「リポジトリを作成」をクリックします。
3. **名前**: 任意の名前（例: `say-the-word`）
4. **形式**: `Docker`
5. **ロケーション**: 任意のリージョン（例: `us-central1` (アイオワ)）

> [!WARNING]
> ここで設定した「名前」は、後述の手順（4.1）で設定する Cloud Build のトリガー変数 `_REPO_NAME` と**完全に一致**している必要があります。一致していない場合、ビルドのプッシュ時に `name unknown: Repository "..." not found` エラーが発生します。

## 3. GitHub と Cloud Build の連携設定

### 3.1 Cloud Build アプリのインストール (GitHub)
1. GitHub Marketplace から [Google Cloud Build アプリ](https://github.com/marketplace/google-cloud-build) をインストールします。
2. インストール先の GitHub アカウント/Organization を選択し、対象のリポジトリへのアクセス権を付与します。

### 3.2 Cloud Build トリガーの作成
1. GCP コンソールの「Cloud Build」>「トリガー」に移動します。
2. 「トリガーを作成」をクリックします。
3. 以下の設定を入力します：
   - **名前**: 任意の名前（例: `deploy-to-cloudrun`）
   - **イベント**: `ブランチに push する`
   - **ソース**: 第1世代のソース または 第2世代のソースから対象の GitHub リポジトリとブランチ（例: `^main$`）を選択
   - **構成**: 「Cloud Build 構成ファイル (yaml または json)」を選択
   - **場所**: `/cloudbuild.yaml` (リポジトリルートに配置する場合)

## 4. `cloudbuild.yaml` の作成

プロジェクトのルートディレクトリに `cloudbuild.yaml` を作成し、以下のような設定を記述します。

```yaml
steps:
  # 1. コンテナイメージのビルド
  - name: 'gcr.io/cloud-builders/docker'
    args: 
      - 'build'
      - '-t'
      - 'us-central1-docker.pkg.dev/$PROJECT_ID/$_REPO_NAME/$_SERVICE_NAME:$COMMIT_SHA'
      - '.'

  # 2. Artifact Registry へのプッシュ
  - name: 'gcr.io/cloud-builders/docker'
    args: 
      - 'push'
      - 'us-central1-docker.pkg.dev/$PROJECT_ID/$_REPO_NAME/$_SERVICE_NAME:$COMMIT_SHA'

  # 3. Cloud Run へのデプロイ
  - name: 'gcr.io/google.com/cloudsdktool/cloud-sdk'
    entrypoint: gcloud
    args:
      - 'run'
      - 'deploy'
      - '$_SERVICE_NAME'
      - '--image'
      - 'us-central1-docker.pkg.dev/$PROJECT_ID/$_REPO_NAME/$_SERVICE_NAME:$COMMIT_SHA'
      - '--region'
      - 'us-central1'
      - '--allow-unauthenticated'
      - '--service-account'
      - '$_SERVICE_ACCOUNT'

images:
  - 'us-central1-docker.pkg.dev/$PROJECT_ID/$_REPO_NAME/$_SERVICE_NAME:$COMMIT_SHA'

options:
  logging: CLOUD_LOGGING_ONLY
```

### 4.1 置換変数（Substitution variables）の設定

`cloudbuild.yaml` 内の `$_REPO_NAME` や `$_SERVICE_NAME` は、リポジトリに直接書き込むのではなく、GCP 側のトリガー設定で動的に値を注入することが推奨されています。（これにより、リポジトリ名などをハードコードせずに `cloudbuild.yaml` をそのまま安全に GitHub へプッシュできます）

**設定手順:**
1. GCP コンソールの「Cloud Build」>「トリガー」に移動し、トリガーを作成（または既存トリガーの編集画面を）開きます。
2. 画面下部にある **「詳細」** セクションを展開し、**「置換変数」** の項目を見つけます。
3. 「変数を追加」をクリックし、以下の変数と値をすべて設定します：
   - **変数:** `_REPO_NAME`  
     **値:** 手順 2.2 で作成した Artifact Registry のリポジトリ名（例: `say-the-word` ※必ず一致させてください）
   - **変数:** `_SERVICE_NAME`  
     **値:** デプロイ先の Cloud Run サービス名（例: `say-the-word`）
   - **変数:** `_NEXT_PUBLIC_FIREBASE_API_KEY`
     **値:** `.env` の `NEXT_PUBLIC_FIREBASE_API_KEY` の値
   - **変数:** `_NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
     **値:** `.env` の `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` の値
   - **変数:** `_NEXT_PUBLIC_FIREBASE_PROJECT_ID`
     **値:** `.env` の `NEXT_PUBLIC_FIREBASE_PROJECT_ID` の値
   - **変数:** `_SERVICE_ACCOUNT`
     **値:** Cloud Run で使用するサービスアカウント（例: `say-the-word-serviceaccount@your-project-id.iam.gserviceaccount.com`）
4. 「作成」（または「保存」）をクリックしてトリガーの設定を完了します。

## 5. サービスアカウントの権限設定（Cloud Build用）
Cloud Build が Cloud Run へのデプロイを行えるようにするため、Cloud Build のサービスアカウントに IAM 権限を付与します。

1. GCP コンソールの「IAM と管理」>「IAM」に移動します。
2. Cloud Build のサービスアカウント（例: `[PROJECT_NUMBER]@cloudbuild.gserviceaccount.com`）の「プリンシパルを編集（鉛筆アイコン）」をクリックします。（存在しない場合は「アクセス権を付与」から追加します）
3. 以下のロールを追加します：
   - **Cloud Run 開発者** (`roles/run.developer`)
   - **サービス アカウント ユーザー** (`roles/iam.serviceAccountUser`)
   - **Artifact Registry 書き込み** (`roles/artifactregistry.writer`)
   - **ログ書き込み** (`roles/logging.logWriter`) ※Cloud Build の実行ログを出力するために必要です

## 6. サービスアカウントの権限設定（Cloud Run / Vertex AI用）
Cloud Run 上で動くアプリケーションが Vertex AI を利用してキラーワードやヒントを生成できるようにするため、Cloud Run の実行サービスアカウントに権限を付与します。

1. GCP コンソールの「IAM と管理」>「IAM」に移動します。
2. Cloud Run が使用しているサービスアカウント（デフォルトでは `[PROJECT_NUMBER]-compute@developer.gserviceaccount.com`）の「プリンシパルを編集」をクリックします。
3. ロールの選択画面で、検索バーに直接 **`roles/aiplatform.user`** と入力して検索します。
   （※現在のGCPの表示名では「Vertex AI ユーザー」や「Agent Platform User」などと表示される場合がありますが、IDが `roles/aiplatform.user` のものを選択してください）
   
> [!NOTE]
> `roles/aiplatform.user` が検索しても出てこない場合は、対象のGoogle Cloudプロジェクトで **「Vertex AI API」が有効化されていない** ことが原因です。
> GCPコンソールの検索バーで「Vertex AI API」と検索し、「有効にする」をクリックしてから再度お試しください。

## 7. Cloud Run の環境変数とアクセス権限の設定

Cloud Build によって初回デプロイが完了した時点では、Cloud Run 側に必要な環境変数が設定されておらず、またパブリックアクセス（未認証の呼び出し）も許可されていない場合があります。

以下の手順で設定を行ってください。

### 6.1 環境変数の設定
1. GCP コンソールの「Cloud Run」に移動し、デプロイされたサービス（例: `say-the-word`）をクリックします。
2. 画面上部の **「新しいリビジョンの編集とデプロイ」** をクリックします。
3. **「コンテナ、ボリューム、ネットワーキング、セキュリティ」** タブを展開し、**「変数とシークレット」** タブを選択します。
4. **「変数を追加」** をクリックし、ローカルの `.env` ファイルに設定している以下の環境変数をすべて追加します：
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_CLIENT_EMAIL`
   - `FIREBASE_PRIVATE_KEY` （※改行 `\n` がそのまま1行の文字列として入るようにコピペしてください）
   - `GOOGLE_CLOUD_PROJECT`
   - `GEMINI_LOCATION`（任意。省略時は `global`。米国マルチリージョンを使う場合は `us`）
5. すべて入力したら、画面下部の **「デプロイ」** をクリックします。
   （※次回以降、GitHub にプッシュして Cloud Build が自動デプロイを行う際も、これらの環境変数は引き継がれます）

### 6.2 パブリックアクセス（未認証の呼び出し）の許可
Webブラウザから誰でもゲームにアクセスできるようにするため、アクセス権限を変更します。
1. Cloud Run のサービス詳細画面（`say-the-word`）の上部タブから **「セキュリティ」** を選択します。
2. **「認証」** の項目で、**「未認証の呼び出しを許可」** を選択します。（※これを設定しないとアクセス時に `Error: Forbidden` になります）
3. **「保存」** をクリックします。

## 7. デプロイの確認
1. コードを GitHub の対象ブランチ（例: `main`）にプッシュしてビルドを完了させます。
2. 上記の手順で Cloud Run に環境変数を設定し、デプロイを完了させます。
3. Cloud Run コンソールで提供されたサービスの URL にアクセスし、アプリケーションが正常に表示され、AIとのチャット等が動作すればデプロイ成功です。

> NOTE  
Cloud Runは初期でスケーリングなどが20になっていたりするので、デプロイ後設定を見直すことを推奨。
特に、最小インスタンス数を1にすることでコールドスタートを軽減できます。
