import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import handsonKit from 'handson-kit';

const repoUrl = 'https://github.com/seekseep/cloudflare-introduction-handson';

export default defineConfig({
  site: 'https://seekseep.github.io',
  base: '/cloudflare-introduction-handson',
  trailingSlash: 'always',
  integrations: [
    starlight({
      plugins: [
        handsonKit({
          repo: repoUrl,
          // handsondo.dev にも同じ教材があるので、検索エンジンにはそちらを本物と伝える
          canonicalSite: 'https://handsondo.dev',
        }),
      ],
      title: 'Cloudflare 公開・運用ハンズオン',
      description: 'Cloudflareの無料プランでアプリを公開・運用する流れと、公開時のセキュリティの要点を手を動かして学ぶ',
      locales: {
        root: { label: '日本語', lang: 'ja' },
      },
      sidebar: [
        { label: 'はじめに', link: '/' },
        // レクチャーのセクションを追加したらここに足す。
        // Starlight v0.39+ では autogenerate を items 配列に入れる（label と autogenerate を同階層に書けない）。
        { label: '00. 事前準備・セットアップ', items: [{ autogenerate: { directory: '00-environment' } }] },
        { label: '01. Pages で公開する', items: [{ autogenerate: { directory: '01-publish' } }] },
        { label: '02. セキュリティ', items: [{ autogenerate: { directory: '02-security' } }] },
        { label: '03. アプリを作る', items: [{ autogenerate: { directory: '03-build-app' } }] },
        { label: '04. 付録', items: [{ autogenerate: { directory: '04-appendix' } }] },
      ],
    }),
  ],
});
