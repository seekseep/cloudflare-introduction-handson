# AGENTS.md - プロジェクト方針

## プロジェクト概要

Cloudflare 公開・運用ハンズオンの教材。Cloudflare の無料プランでアプリを公開・運用する流れと、公開時のセキュリティの要点を手を動かして学ぶ。
handson-builder スキルの骨格（`sections/` ＋ Starlight の `site/`）を使っている。
サイトの部品と、`sections/` をページにする処理は、パッケージ [handson-kit](https://github.com/seekseep/handson-kit) にある。

- 作るもの: 小さな掲示板「ひとことボード」。静的なフロントを Pages で公開し（01-publish/02-pages）、API を Workers（Hono）で、
  投稿の保存を D1、画像の保存を R2 で足していく（03-build-app）。付録の 04-appendix/03-turnstile は別の題材（Turnstile で守るフォーム）
- スタック: Cloudflare（Pages / Workers / D1 / R2 / Turnstile）、wrangler、Hono。フロントは HTML ＋ JavaScript（Bootstrap は CDN）
- 節の形は project 方式。コード付きの節（01-publish/02-pages・03-build-app/01-workers・02-d1・03-r2・04-appendix/03-turnstile）は
  節のディレクトリに `package.json` と wrangler の設定を持つ。ほかの節は本文だけ
- コード付きの節は、それぞれが単体で動く完成形。受講者は節の頭で `project.zip` を落として、その中で動かし・公開する
  （前の節のフォルダを引き継いで書き足していく形ではない）。`::diff` は節のディレクトリからの相対パス（`::diff{file="src/index.js"}`）で書く
- 配布 ZIP を展開したときのフォルダ名は `<sec>-<lec>/`（例: `03-build-app-01-workers/`）
- 受講者が各自コピーして名前を入れる `wrangler.jsonc` は .gitignore 済みで、テンプレの `wrangler.example.jsonc` だけを追跡する。
  ZIP・`::tree` にも `wrangler.example.jsonc` だけが入る（04-appendix/03-turnstile の `wrangler.jsonc` は名前を入れないので追跡している）
- 節のプロジェクトの依存（wrangler・hono）は `npm` で入れる（`npm ci`）。`site/` だけが pnpm

## 用語：章（セクション）と節（レクチャー）

| 用語 | 指すもの | 例 |
|---|---|---|
| **章** | `sections/<NN-section>/` | `01-basics/` |
| **節** | `sections/<NN-section>/<NN-lecture>/` | `01-basics/02-routing/` |

- 節のディレクトリは **その節を終えた時点のプロジェクト** を丸ごと持つ
- 次の節は、前の節のディレクトリをコピーして差分を足して作る（`tools/copy-lecture.sh <前の節> <次の節>`）
- 本文は `LECTURE.md`（`docs: true`）
- 章の直下には README を置かない
- 説明図は `images/` に SVG で置く（`00-thumbnail.svg` を先頭サムネに）。図は genfig で `images/NN-xxx.py` から
  同じ名前の `.svg` を作る

## スキル（サブモジュール）

教材づくりで使うスキルは `.claude/skills/<name>` にサブモジュールで入れている。

| パス | リポジトリ |
|---|---|
| `.claude/skills/genfig` | `seekseep/genfig-skill` |

- clone するときは `git clone --recurse-submodules`、clone 済みなら `git submodule update --init`
- スキルを直すときは、スキルのリポジトリに PR を出してマージし、`git submodule update --remote` で上げてからコミットする

## 本文の書き方（センチネル）

書き方の一覧は handson-builder の `references/conventions.md`。よく使うもの:

- コードの変更は `::diff{file="src/main.js"}` で示す。前の節の同じファイルとの差分を実ファイルから生成する
  （handson-kit がする）。新規ファイルは全行 `+`。本文にコードを手で二重に書かない
  - `::diff` は先頭に「`src/main.js` を変更する」の見出しを自動で付ける（前の節に無ければ「作成する」、
    消したなら「削除する」）。本文に見出しと重なる文は書かない
  - 本文のコマンドが作ったファイルに手で書き足すときは、コマンドの直後のファイルを節の `generated/<file>` に置き、
    `base="generated"` で比べる。コマンドの結果を見せるだけなら `by="command"`
- ページの最後は「この節を終えたときのディレクトリ」見出し → `::tree` → `:::download` ＋ `[...](./project.zip)` → `:::faq`
- 前の節を終えた状態の ZIP は `[...](./start.zip)` で配れる
- よくある質問は `:::faq`、注意は `:::warning` / `:::danger` / `:::notice`
- 「次へ」の見出しやリンクは書かない（Starlight の前へ／次へと重複するため）

## サイト（site/）の開発

パッケージマネージャは **pnpm**（`site/package.json` の `packageManager` で固定）。

```sh
cd site
pnpm install
pnpm run dev      # http://localhost:4321（sections/ の変更もすぐ出る）
pnpm run build    # 本番ビルド
```

- ZIP・`::tree`・`::diff` は `git ls-files --cached --others --exclude-standard` の結果を使う。
  `.gitignore` 済みのもの（`node_modules/`・`dist/` など）は入らない

## サイトへの公開ルール

- frontmatter に `docs: true` を持つマークダウンだけがサイトに載る
- 文章は必ず `sections/` 側に書く。`site/src/content/docs/` は自動生成なので直接編集しない
- 相対リンクは handson-kit が自動変換する（他の節 → サイト内 URL、ソースコード → GitHub blob、
  画像 → GitHub raw、`./project.zip` → その節の ZIP、`./start.zip` → 前の節の ZIP）
