---
title: D1 でデータを保存する
docs: true
---

# D1 でデータを保存する

![D1 でデータを保存する](./images/00-thumbnail.svg)

前章の API は、投稿を受け取っても保存していませんでした（Worker は基本的に状態を持たないため、変数にためても次のリクエストでは消えてしまいます）。

データを **ずっと残す** には、データベースが必要です。

ここで使うのが **Cloudflare D1**。SQLite ベースのデータベースで、Worker から直接読み書きできます。
これでようやく「ひとことボード」が完成します。

![Workerだけだとリクエストごとにデータが消えるが、D1に入れると残る](./images/01-worker-stateless-vs-d1.svg)

### プロジェクトを用意する

このレクチャーのサンプルを ZIP で配布しています。次の手順で手元に用意してください。

1. 下の「サンプルコードをダウンロード」ボタンからプロジェクト ZIP をダウンロードする
2. ダウンロードした ZIP を解凍する（展開すると `03-build-app-02-d1` フォルダができます）
3. その `03-build-app-02-d1` フォルダを VSCode で開く（File → Open Folder、またはフォルダをドラッグ&ドロップ）
4. VSCode で[ターミナルを開く](../../00-environment/01-tools/LECTURE.md)。以降のコマンドは、この開いたフォルダ（`03-build-app-02-d1`）の中で実行します。

:::download
[サンプルコードをダウンロード](./project.zip)
:::

### プロジェクト設定を用意する

まず、このセクション用の設定ファイル `wrangler.jsonc` を用意します。

テンプレートの `wrangler.example.jsonc` を **同じフォルダ上で複製し、複製した方の名前を `wrangler.jsonc` に変更**します（このステップでも新しく自分専用のアプリを作ります）。

複製した `wrangler.jsonc` を開き、`name` の「あなたの名前」を自分用に書き換えます（例: `hitokoto-tanaka-02-d1`）。他の人とぶつからないよう、必ず自分だけの名前にしてください。

```jsonc
"d1_databases": [
  {
    "binding": "DB",
    "database_name": "hitokoto-db-02-d1"
  }
]
```

`binding` の `"DB"` が、Worker のコードで `c.env.DB` として使う名前です。

:::notice
**ローカルで動かすだけなら、ここで `wrangler d1 create` は実行しません。** `wrangler dev` は手元の SQLite（miniflare）を使うので、本番の D1 を作らなくても最後まで動きます。本番の D1 を作って `database_id` を書き足すのは、TODO 4（本番に公開する）のときだけです。
:::

次に、このフォルダで依存をインストールします。

```bash
npm ci
```

### ローカルの DB にテーブルを作る

テーブル定義は [schema.sql](./schema.sql) にあります。この SQL をデータベースに流すことで、投稿を保存するためのテーブルが作られます。

`d1 execute` は、D1 データベースに SQL を実行するコマンドです。`--local` を付けると **手元の開発用 D1（`wrangler dev` が使う SQLite）** に対して実行します。

```bash
# ローカル DB に schema.sql を流す（テーブル作成）
npx wrangler d1 execute hitokoto-db-02-d1 --local --file=./schema.sql

# ローカル DB の中身を確認する
npx wrangler d1 execute hitokoto-db-02-d1 --local --command "SELECT * FROM messages"
```

`--local` / `--remote` で「どの DB に」、`--file` / `--command` で「何を」流すかを指定します。オプションの詳細は [wrangler の公式リファレンス](https://developers.cloudflare.com/workers/wrangler/commands/#d1-execute) を参照してください。今回はローカル DB にテーブルを作りたいので、1 番目を実行します。

```bash
npx wrangler d1 execute hitokoto-db-02-d1 --local --file=./schema.sql
```

`--local` は手元の開発用 D1 にだけ流します。本番側へは TODO 4 の公開のときに `--remote` で同じ SQL をもう一度流すので、今はローカルだけで大丈夫です。

### ローカルで保存を確認する

ターミナルを 2 つ使います。

１つ目のターミナルではAPIを起動します。

```bash
npx wrangler dev
```

2つ目のターミナルではフロントを起動します。

```
npx wrangler pages dev ./public --port 8788
```

`http://localhost:8788` を開いて投稿し、**ページを再読み込みしても残っている** ことを確認します。
保存されたデータは次のコマンドでも確認できます。

```bash
npx wrangler d1 execute hitokoto-db-02-d1 --local --command "SELECT * FROM messages"
```

まだ一度も投稿していないと `messages` は空なので、`🚣 1 command executed successfully.` とだけ出て**表は何も表示されません**（エラーではなく、行が 0 件なだけです）。投稿してから実行すると、保存された行が表として出ます。

`--json` を付けると、成功メッセージではなく**取得したデータそのもの**を JSON で確認できます。空でも `[]` が返るので、「本当に 0 件なのか」がはっきり分かります。

```bash
npx wrangler d1 execute hitokoto-db-02-d1 --local --command "SELECT * FROM messages" --json
```

:::notice
ここまでで、**本番の D1 を一切作らずに**「ひとことボード」がローカルで完成しました。公開しないならこの TODO 3 までで大丈夫です。インターネットに公開したい場合だけ、次の TODO 4 に進みます。
:::

### 本番に公開する

ここで初めて **本番の D1** を用意します。まず本番のデータベースを作ります。

```bash
npx wrangler d1 create hitokoto-db-02-d1
```

```bash
% npx wrangler d1 create hitokoto-db-02-d1

 ⛅️ wrangler x.x.x
────────────────────
✅ Successfully created DB 'hitokoto-db-02-d1' in region APAC
Created your new D1 database.

To access your new D1 Database in your Worker, add the following snippet to your configuration file:
{
  "d1_databases": [
    {
      "binding": "hitokoto_db_02_d1",
      "database_name": "hitokoto-db-02-d1",
      "database_id": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
    }
  ]
}
✔ Would you like Wrangler to add it on your behalf? … no
```

#### 途中で聞かれる質問について

`wrangler d1 create` は DB を作ったあと、「この設定を `wrangler.jsonc` に書き込むのを手伝おうか？」と対話で聞いてきます。

- **Would you like Wrangler to add it on your behalf?**
  「D1 の設定を、あなたの代わりに `wrangler.jsonc` に自動で追記しようか？」
- **What binding name would you like to use?**
  （yes のとき）「コードから呼ぶときの名前（binding）を何にする？」。デフォルトは DB 名がそのまま提案されます。
- **For local dev, do you want to connect to the remote resource instead of a local resource?**
  「ローカル開発（`wrangler dev`）のとき、手元の DB ではなく本番の D1 につなぐ？」。yes にすると `"remote": true` が付きます。

この教材では、**1つ目を No** にして、`wrangler.jsonc` は自分で書き換えるのをおすすめします（確実で分かりやすいため）。

実行すると `database_id` が表示されます。これを `wrangler.jsonc` の `d1_databases` に **`database_id` 行として書き足します**（TODO 1 の時点では無かった行を追記します）。

```jsonc
"d1_databases": [
  {
    "binding": "DB",
    "database_name": "hitokoto-db-02-d1",
    "database_id": "（ここに貼る）"
  }
]
```

:::danger[重要]
Wrangler に任せる（1つ目を Yes にする）場合は、次の2点を必ず守ってください。

- binding 名は **`DB`**（デフォルトのままにしない。コードが `c.env.DB` を参照しているため）
- 「connect to the remote resource…」は **No**（ローカル開発は手元の DB を使う。`"remote": true` を付けない）

ここを間違える（binding が `DB` 以外・remote が Yes）と、`Cannot read properties of undefined (reading 'prepare')` エラーになります。
:::

本番の D1 はローカルとは別のデータベースなので、公開前に同じ `schema.sql` を本番側にも流しておきます（`--local` を `--remote` に変えます）。

![マイグレーションをローカルD1と本番D1の両方に適用する必要がある](./images/02-local-vs-remote-d1.svg)

```bash
npx wrangler d1 execute hitokoto-db-02-d1 --remote --file=./schema.sql
npx wrangler deploy
```

最後に、フロントを公開した Worker に向けます。[public/main.js](./public/main.js) の `API_BASE` を、表示された Worker の URL に書き換えます。

```js
const API_BASE = 'https://<name>.<サブドメイン>.workers.dev';
```

書き換えたら、前章 [Pages](../../01-publish/02-pages/LECTURE.md) と同じ手順でフロントを再デプロイします。

```bash
npx wrangler pages deploy ./public
```

これでインターネット上の「ひとことボード」が完成し、投稿が本番の D1 に保存されるようになります。

本番 D1 の中身も確認できます。

```bash
npx wrangler d1 execute hitokoto-db-02-d1 --remote --command "SELECT * FROM messages"
```

### 公開したものを削除する

この章で作った Worker と D1 データベースは、不要になったら削除できます。削除の方法は
**ダッシュボード（画面）** と **CLI（コマンド）** のどちらでも構いません。やりやすい方で消してください。

:::danger
削除は元に戻せません。消すのは「このハンズオンで作った練習用のもの」だけにしてください。
:::

CLI（コマンド）で消す場合は次のとおりです。`wrangler delete` で消えるのは **Worker だけ** です。
フロント（Pages）と D1 は、それぞれ別のコマンドで消します。

Worker は、`wrangler.jsonc` の `name` に書いた名前で消せます。

```bash
npx wrangler delete
```

D1 データベースは、`wrangler d1 delete` で消せます。`database_name` に書いた名前を指定します。

```bash
npx wrangler d1 delete hitokoto-db-02-d1
```

フロント（Pages）は Worker とは別のプロジェクトなので、`wrangler pages project delete` で消します。
プロジェクト名は `wrangler pages project list` で確認できます。

```bash
npx wrangler pages project delete <プロジェクト名>
```

ダッシュボードから消す場合は、**Workers & Pages** で Worker と Pages（フロント）を、
**Storage & Databases → D1** でデータベースを、それぞれ選んで削除します。

:::notice
各章は独立していて、リソースは章ごとに作り直します。この章で作った D1（`hitokoto-db-02-d1`）は、
確認が終わったら遠慮なく削除して構いません。次章の R2 では、また自分でその章専用の D1 を作るので、
この章のものを残しておく必要はありません。
:::

## まとめ

ここまでで、**フロント（Pages）＋ API（Workers）＋ データベース（D1）** という、現代的なフルスタック
アプリの最小構成を、すべて Cloudflare の無料枠で公開できました。

次の章では、これに **画像の添付（R2）** を足して、データの種類ごとに保存先を使い分けます。

## コラム

### npm scripts でコマンドを短くする

この章では `npx wrangler d1 execute hitokoto-db-02-d1 --local --file=./schema.sql` のような **長いコマンド** を
打ちました。よく使うものは [package.json](./package.json) の `scripts` に名前を付けて
登録しておくと、短い名前で呼べます。

```jsonc
{
  "scripts": {
    "dev": "wrangler dev",                                          // npm run dev
    "front": "wrangler pages dev ./public --port 8788",             // npm run front
    "deploy": "wrangler deploy",                                    // npm run deploy
    "db:create": "wrangler d1 create hitokoto-db-02-d1",                  // npm run db:create
    "db:setup": "wrangler d1 execute hitokoto-db-02-d1 --local --file=./schema.sql",    // npm run db:setup
    "db:setup:remote": "wrangler d1 execute hitokoto-db-02-d1 --remote --file=./schema.sql"  // npm run db:setup:remote
  }
}
```

こうしておくと、次のように短く実行できます。

```bash
npm run db:create           # = npx wrangler d1 create hitokoto-db-02-d1
npm run db:setup            # = npx wrangler d1 execute hitokoto-db-02-d1 --local --file=./schema.sql
npm run db:setup:remote     # = npx wrangler d1 execute hitokoto-db-02-d1 --remote --file=./schema.sql
npm run dev                 # = npx wrangler dev
npm run front               # = npx wrangler pages dev ./public --port 8788
npm run deploy              # = npx wrangler deploy
```

このフォルダの `package.json` には最初からこの scripts が入っているので、`npm run db:setup`
のように呼んでも動きます。`db:setup:remote` のような **打ち間違えると本番に影響するコマンド** ほど、
名前で固定しておくと安全です。

## この節を終えたときのディレクトリ

::tree

:::download
[この節を終えたときのファイル](./project.zip)
:::

## 次の章へ

次は [R2 で画像を保存する](../03-r2/LECTURE.md) で、投稿に画像を添付できるようにし、
**ファイルは R2・構造化データは D1** という保存先の使い分けを体験します。
