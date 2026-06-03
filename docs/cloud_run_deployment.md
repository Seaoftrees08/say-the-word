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
3. 形式: `Docker`
4. ロケーション: 任意のリージョン（例: `asia-northeast1` (東京)）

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
```

※ 代替変数の設定として、Cloud Build のトリガー設定画面の「代入変数」で以下を定義するか、環境に合わせて `$_REPO_NAME` や `$_SERVICE_NAME` などを直接書き換えてください。
- `_REPO_NAME`: Artifact Registry のリポジトリ名
- `_SERVICE_NAME`: Cloud Run のサービス名

## 5. サービスアカウントの権限設定
Cloud Build が Cloud Run へのデプロイを行えるようにするため、Cloud Build のサービスアカウントに IAM 権限を付与します。

1. GCP コンソールの「IAM と管理」>「IAM」に移動します。
2. Cloud Build のサービスアカウント（例: `[PROJECT_NUMBER]@cloudbuild.gserviceaccount.com`）の「プリンシパルを編集（鉛筆アイコン）」をクリックします。（存在しない場合は「アクセス権を付与」から追加します）
3. 以下のロールを追加します：
   - **Cloud Run 管理者** (`roles/run.admin`)
   - **サービス アカウント ユーザー** (`roles/iam.serviceAccountUser`)

## 6. デプロイの確認
1. コードを GitHub の対象ブランチ（例: `main`）にプッシュします。
2. GCP コンソールの「Cloud Build」>「履歴」でビルドが実行されていることを確認します。
3. ビルドが成功したら、「Cloud Run」に移動し、デプロイされたサービスが起動していることを確認します。
4. Cloud Run コンソールで提供されたサービスの URL にアクセスし、アプリケーションが正常に表示されればデプロイ成功です。
