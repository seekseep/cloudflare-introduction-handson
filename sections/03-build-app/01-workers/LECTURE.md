---
title: Workers で API を動かす
docs: true
---

# Workers で API を動かす

![Workers で API を動かす](./images/00-thumbnail.svg)

[ウェブアプリの基本](../../01-publish/03-webapp/LECTURE.md) で見たとおり、アプリには「フロント」
「API（処理）」「データ」の層があります。フロント（見た目）はすでに Pages に公開しました。次は、投稿を
保存したり一覧を返したりする「処理」を作る番です。そこで登場するのが **Cloudflare Workers** です。

Workers は、リクエストを受けてプログラムを実行する **サーバーレス** の仕組みです。

サーバーの台数やOS を管理する必要はなく、コードを書いて `wrangler deploy` するだけで、世界中の Cloudflare の拠点で動きます。

ここでは [Hono](https://hono.dev/) という軽量フレームワークで API を作ります。

![ブラウザのリクエストがCloudflareの拠点で動くWorkerに届き、コードが処理してレスポンスを返す](./images/01-serverless-worker.svg)

この章ではまだデータベースを使いません。一覧は固定のサンプルを返し、投稿は「受け取るだけ」にします。保存は次章の D1 で実装します。

## プロジェクトを用意する

このレクチャーのサンプルを ZIP で配布しています。次の手順で手元に用意してください。

1. 下の「サンプルコードをダウンロード」ボタンからプロジェクト ZIP をダウンロードする
2. ダウンロードした ZIP を解凍する（展開すると `03-build-app-01-workers` フォルダができます）
3. その `03-build-app-01-workers` フォルダを VSCode で開く（File → Open Folder、またはフォルダをドラッグ&ドロップ）
4. VSCode で[ターミナルを開く](../../00-environment/01-tools/LECTURE.md)。以降のコマンドは、この開いたフォルダ（`03-build-app-01-workers`）の中で実行します。

:::download
[サンプルコードをダウンロード](./project.zip)
:::

## 2つのアプリを動かす

ここからは **フロントのアプリ（Pages）** と **API のアプリ（Workers）** の 2 つを組み合わせて使います。
役割が分かれた **別々のアプリ** で、動かす場所（URL・ポート）も別々です。

- **Pages** … 画面を表示するアプリ（例: `http://localhost:8788`）
- **Workers** … データを処理する API のアプリ（例: `http://localhost:8787`）

このように役割ごとにアプリを分けて、それぞれを独立して動かす構成を
**サーバーレスアーキテクチャ** と呼びます。1 つのサーバーに全部を載せるのではなく、
アプリが役割ごとに分かれているため、**ローカルで動かすときも 2 つのアプリを別々に立ち上げる** 必要があります。

![Pages（フロント）と Workers（API）は別々のポートで独立して起動し、リクエストとレスポンスでやり取りする](./images/01b-two-objects.svg)

## API をローカルで起動する

まず、このセクション用の設定ファイル `wrangler.jsonc` を用意します。

リポジトリにはテンプレートの`wrangler.example.jsonc` が入っているので、**同じフォルダ上でこのファイルを複製し、複製した方の名前を `wrangler.jsonc` に変更**します。

エクスプローラーや VSCode でファイルをコピー＆ペーストし、名前を付け替えるだけで大丈夫です。

複製した `wrangler.jsonc` を開き、`name` の「あなたの名前」の部分を自分用に書き換えます（例: `hitokoto-tanaka-01-workers`）。

他の人と同じ名前だと公開時にぶつかるので、必ず自分だけの名前にしてください。

次に、このフォルダで依存をインストールし、Worker を起動します。

```bash
npm ci
npx wrangler dev
```

`wrangler dev` が `http://localhost:8787` で起動します。ブラウザで起動を確認しましょう。

ブラウザのアドレスバーに `http://localhost:8787/api/messages` を入力して開くと次のように表示されます。これで動作確認ができます。

```json
[
  {
    "id": 2,
    "name": "さとう",
    "body": "Cloudflare で公開してみた"
  },
  {
    "id": 1,
    "name": "たなか",
    "body": "はじめての投稿です！"
  }
]
```

これは本来データベースから取得するべき投稿の一覧です。

## フロントから呼び出す

VS Code から 新たにターミナルを起動して、フロントのアプリケーションを起動します。

```bash
npx wrangler pages dev ./public --port 8788
```

`http://localhost:8788` を開くと同時にAPI を呼び、一覧を表示します。フォームから投稿すると、画面に追加され「まだ保存されない」案内が出ます。

![ポート8788のフロントがポート8787のAPIをfetchで呼び、一覧を受け取る](./images/02-front-calls-api.svg)

フロントの呼び出し先は [public/main.js](./public/main.js) の `API_BASE` で指定しています。

## Cloudflare に公開する

```bash
npx wrangler deploy
```

`wrangler.jsonc` の `name` は TODO 1 で自分用に変えてあるはずです（例: `hitokoto-tanaka-01-workers`）。

公開されると Worker の URL（`https://<name>.<サブドメイン>.workers.dev`）が表示されます。ブラウザで `<その URL>/api/messages` を開くと、インターネット越しに JSON が返ります。

### フロントを公開した Worker に向ける

いまのフロントは `API_BASE` がローカルの `http://localhost:8787` を指しているため、公開した Pages から呼んでもつながりません。公開した Worker の URL に書き換えて、フロントを再デプロイします。

まず [public/main.js](./public/main.js) の `API_BASE` を、さきほど表示された Worker の URL に書き換えます。

```js
const API_BASE = 'https://<name>.<サブドメイン>.workers.dev';
```

書き換えたら、前章 [Pages](../../01-publish/02-pages/LECTURE.md) と同じ手順でフロントをデプロイします。

```bash
npx wrangler pages deploy ./public
```

デプロイが終わると Pages の URL（`https://<project>.pages.dev`）が表示されます。開くと、公開した Pages が公開した Worker を呼び出して一覧を表示します。これでフロントと API の両方がインターネット上で動くようになりました。

## 公開したものを削除する （CLI）

前章 [Pages](../../01-publish/02-pages/LECTURE.md) では、公開したものを **ダッシュボード（画面）** から削除しました。

ここでは同じ「削除」を **CLI（コマンド）** でやってみます。慣れると画面を開くより速く、
`wrangler.jsonc` の `name` に書いた Worker をそのまま消せます。

:::danger
削除は元に戻せません。消すのは「このハンズオンで作った練習用 Worker」だけにしてください。
:::

このフォルダ（`wrangler.jsonc` のあるフォルダ）で次を実行すると、`name` の Worker が削除されます。

```bash
npx wrangler delete
```

確認のメッセージが出るので、消える Worker の名前を確かめてから進めます。削除すると
`https://<name>.<サブドメイン>.workers.dev` の URL も応答しなくなります。

:::notice
Worker を消しても、前章 Pages で公開したフロントを残したままなら、それは別のプロジェクトなので
消えずに残ります。そのフロントも消したい場合は、前章 Pages と同じ手順（ダッシュボード）で削除してください。
:::

## コラム

### CORS とは

フロントは `:8788`、API は `:8787` と **別のオリジン** です。ブラウザはセキュリティのため、別オリジンへの
リクエストを既定でブロックします（同一オリジンポリシー）。これを許可するのが **CORS** です。

![別オリジンへのリクエストはブラウザに既定でブロックされ、CORS許可があると通る](./images/03-cors-blockage.svg)

[src/index.js](./src/index.js) の冒頭で、Hono の `cors()` を使って許可を返しています。

```js
app.use('/api/*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'OPTIONS'],
  allowHeaders: ['Content-Type'],
}));
```

試しにこの `app.use('/api/*', cors({...}))` の行をコメントアウトして保存し、ブラウザの DevTools（Console / Network タブ）を見ると、CORS エラーで一覧が取得できなくなることが確認できます。

```js
// app.use('/api/*', cors({
//   origin: '*',
//   allowMethods: ['GET', 'POST', 'OPTIONS'],
//   allowHeaders: ['Content-Type'],
// }));
```

確認したら戻しておきましょう。

:::warning[本番では `origin: '*'` を避ける]
本番では `origin: '*'` を避けるのが基本です。自分の Pages の URL
（例: `'https://hitokoto-board-tanaka.pages.dev'`）に絞ると、他サイトから API を勝手に使われる
リスクを減らせます。
:::

### npm scripts でコマンドを短くする

このレクチャーでは `npx wrangler dev` のように **そのままのコマンド** を打ってきましたが、毎回フルで入力するのは大変です。よく使うコマンドは [package.json](./package.json) の `scripts` に名前を付けて登録しておけます。

```jsonc
{
  "scripts": {
    "dev": "wrangler dev",
    "front": "wrangler pages dev ./public --port 8788",
    "deploy": "wrangler deploy"
  }
}
```

こうしておくと、長いコマンドの代わりに短い名前で同じことが実行できます。

```bash
npm run dev
npm run front
npm run deploy
```

このフォルダの `package.json` には最初からこの scripts が入っているので、`npm run dev` のように呼んでも動きます。

中身（どんなコマンドが動くのか）を理解しておくと、トラブル時に追いやすくなります。

## この節を終えたときのディレクトリ

::tree

:::download
[この節を終えたときのファイル](./project.zip)
:::

## 次の章へ

API ができたら、いよいよ投稿を **保存** します。次は [D1 でデータを保存する](../02-d1/LECTURE.md)に進みます。
