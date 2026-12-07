import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import { contentSecurityPolicy } from './csp/content-security-policy.ts';
import { readInlineSourceHashes } from './csp/inline-sources.ts';
import hashList from './csp-hashes.json' with { type: 'json' };
import { expectedOutputPlugin } from './src/docs/expected-output.ts';
import { starlightSidebar } from './src/docs/sidebar.ts';

export default defineConfig({
  output: 'static',
  markdown: { syntaxHighlight: false },
  security: { csp: contentSecurityPolicy(readInlineSourceHashes(hashList)) },
  integrations: [
    starlight({
      title: 'Enmascara',
      customCss: [
        './src/styles/fonts.css',
        './src/styles/tokens.css',
        './src/styles/starlight.css',
      ],
      defaultLocale: 'root',
      locales: { root: { label: 'Español', lang: 'es' } },
      expressiveCode: { plugins: [expectedOutputPlugin()] },
      sidebar: starlightSidebar().map(({ label, items }) => ({
        label,
        items: items.map((item) => ({ ...item })),
      })),
    }),
  ],
});
