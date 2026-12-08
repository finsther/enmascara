import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import { createStarlightTypeDocPlugin } from 'starlight-typedoc';
import { contentSecurityPolicy } from './csp/content-security-policy.ts';
import { readInlineSourceHashes } from './csp/inline-sources.ts';
import hashList from './csp-hashes.json' with { type: 'json' };
import { expectedOutputPlugin } from './src/docs/expected-output.ts';
import {
  REFERENCE_PACKAGES,
  referencePluginOptions,
} from './src/docs/reference.ts';
import { starlightSidebar } from './src/docs/sidebar.ts';

const referencePlugins = REFERENCE_PACKAGES.map((referencePackage) => {
  const [createReferencePlugin] = createStarlightTypeDocPlugin();
  const { entryPoints, tsconfig, output, typeDoc } =
    referencePluginOptions(referencePackage);
  return createReferencePlugin({
    entryPoints: [...entryPoints],
    tsconfig,
    output,
    typeDoc: { ...typeDoc },
  });
});

const STARLIGHT_OVERRIDES = [
  ['Header', './src/components/docs/DocsHeader.astro'],
  ['ThemeSelect', './src/components/docs/ThemeToggle.astro'],
  ['Sidebar', './src/components/docs/DocsSidebar.astro'],
  ['PageTitle', './src/components/docs/DocsPageTitle.astro'],
  ['Pagination', './src/components/docs/DocsPagination.astro'],
] as const;

export default defineConfig({
  output: 'static',
  build: { inlineStylesheets: 'never' },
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
      expressiveCode: {
        themes: ['night-owl'],
        plugins: [expectedOutputPlugin()],
        defaultProps: { overridesByLang: { 'sh,bash': { frame: 'none' } } },
      },
      editLink: {
        baseUrl: 'https://github.com/finsther/enmascara/edit/main/apps/site/',
      },
      components: Object.fromEntries(STARLIGHT_OVERRIDES),
      plugins: referencePlugins,
      sidebar: starlightSidebar().map(({ label, items }) => ({
        label,
        items: items.map((item) => ({ ...item })),
      })),
    }),
  ],
});
