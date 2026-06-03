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

### 2.2 Artifact Registry リポジトリの作成
Cloud Build でビルドしたコンテナイメージを保存するためのリポジトリを作成します。
1. GCP コンソールの「Artifact Registry」に移動します。
2. 「リポジトリを作成」をクリックします。
3. **名前**: 任意の名前（例: `say-the-word`）
4. **形式**: `Docker`
5. **ロケーション**: 任意のリージョン（例: `asia-northeast1` (東京)）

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
      - 'asia-northeast1-docker.pkg.dev/$PROJECT_ID/$_REPO_NAME/$_SERVICE_NAME:$COMMIT_SHA'
      - '.'

  # 2. Artifact Registry へのプッシュ
  - name: 'gcr.io/cloud-builders/docker'
    args: 
      - 'push'
      - 'asia-northeast1-docker.pkg.dev/$PROJECT_ID/$_REPO_NAME/$_SERVICE_NAME:$COMMIT_SHA'

  # 3. Cloud Run へのデプロイ
  - name: 'gcr.io/google.com/cloudsdktool/cloud-sdk'
    entrypoint: gcloud
    args:
      - 'run'
      - 'deploy'
      - '$_SERVICE_NAME'
      - '--image'
      - 'asia-northeast1-docker.pkg.dev/$PROJECT_ID/$_REPO_NAME/$_SERVICE_NAME:$COMMIT_SHA'
      - '--region'
      - 'asia-northeast1'
      - '--allow-unauthenticated'

images:
  - 'asia-northeast1-docker.pkg.dev/$PROJECT_ID/$_REPO_NAME/$_SERVICE_NAME:$COMMIT_SHA'

options:
  logging: CLOUD_LOGGING_ONLY
```

### 4.1 置換変数（Substitution variables）の設定

`cloudbuild.yaml` 内の `$_REPO_NAME` や `$_SERVICE_NAME` は、リポジトリに直接書き込むのではなく、GCP 側のトリガー設定で動的に値を注入することが推奨されています。（これにより、リポジトリ名などをハードコードせずに `cloudbuild.yaml` をそのまま安全に GitHub へプッシュできます）

**設定手順:**
1. GCP コンソールの「Cloud Build」>「トリガー」に移動し、トリガーを作成（または既存トリガーの編集画面を）開きます。
2. 画面下部にある **「詳細」** セクションを展開し、**「置換変数」** の項目を見つけます。
3. 「変数を追加」をクリックし、以下の変数と値を設定します：
   - **変数 1:** `_REPO_NAME`  
     **値 1:** 手順 2.2 で作成した Artifact Registry のリポジトリ名（例: `say-the-word` ※必ず手順2.2の「名前」と完全に一致させてください）
   - 「変数を追加」を再度クリックして追加：
   - **変数 2:** `_SERVICE_NAME`  
     **値 2:** デプロイ先の Cloud Run サービス名（例: `say-the-word`）
4. 「作成」（または「保存」）をクリックしてトリガーの設定を完了します。

## 5. サービスアカウントの権限設定
Cloud Build が Cloud Run へのデプロイを行えるようにするため、Cloud Build のサービスアカウントに IAM 権限を付与します。

1. GCP コンソールの「IAM と管理」>「IAM」に移動します。
2. Cloud Build のサービスアカウント（例: `[PROJECT_NUMBER]@cloudbuild.gserviceaccount.com`）の「プリンシパルを編集（鉛筆アイコン）」をクリックします。（存在しない場合は「アクセス権を付与」から追加します）
3. 以下のロールを追加します：
   - **Cloud Run 開発者** (`roles/run.developer`)
   - **サービス アカウント ユーザー** (`roles/iam.serviceAccountUser`)
   - **Artifact Registry 書き込み** (`roles/artifactregistry.writer`)
   - **ログ書き込み** (`roles/logging.logWriter`) ※Cloud Build の実行ログを出力するために必要です

## 6. デプロイの確認
1. コードを GitHub の対象ブランチ（例: `main`）にプッシュします。
2. GCP コンソールの「Cloud Build」>「履歴」でビルドが実行されていることを確認します。
3. ビルドが成功したら、「Cloud Run」に移動し、デプロイされたサービスが起動していることを確認します。
4. Cloud Run コンソールで提供されたサービスの URL にアクセスし、アプリケーションが正常に表示されればデプロイ成功です。
