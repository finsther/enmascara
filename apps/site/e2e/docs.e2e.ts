import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';
import { DOCS_GROUPS } from '../src/docs/sidebar.ts';
import {
  accessibilityViolations,
  expectPrivateAndSafe,
  storedKeys,
  visit,
} from './support/checks.ts';

const MOBILE_WIDTH = 390;
const MINIMUM_TARGET_SIZE = 44;
const QUICK_START = '/docs/inicio-rapido/';
const THEMES = ['light', 'dark'] as const;
const NODE_VERSION_MARKER = '[versión mínima de Node.js]';
const EDIT_BASE = 'https://github.com/finsther/enmascara/edit/main/apps/site/';
const CORE_VERSION = (
  JSON.parse(
    readFileSync(
      new URL('../../../packages/core/package.json', import.meta.url),
      'utf8',
    ),
  ) as { readonly version: string }
).version;
const BUILT_DOCS = fileURLToPath(new URL('../dist/docs/', import.meta.url));
const DOCS_PATHS = readdirSync(BUILT_DOCS, {
  recursive: true,
  encoding: 'utf8',
})
  .filter((path) => path.endsWith('index.html'))
  .map((path) => `/docs/${path.replace(/index\.html$/, '')}`)
  .sort();
const REFERENCE_INDEX = '/docs/referencia/enmascara/';
const REFERENCE_NOTE = /sale de la documentación del código y está en inglés/;

function isMobile(page: Page): boolean {
  return page.viewportSize()?.width === MOBILE_WIDTH;
}

function header(page: Page) {
  return page.locator('header').first();
}

async function openMenuOnMobile(page: Page) {
  if (isMobile(page)) {
    await page.getByRole('button', { name: /menú/i }).click();
  }
}

for (const path of DOCS_PATHS) {
  test.describe(`documentation page ${path}`, () => {
    for (const theme of THEMES) {
      test(`has no WCAG 2.2 AA violation in the ${theme} theme`, async ({
        page,
      }) => {
        await page.addInitScript((chosen) => {
          localStorage.setItem('starlight-theme', chosen);
        }, theme);
        const watched = await visit(page, path);

        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        expect(await accessibilityViolations(page)).toEqual([]);
        await expectPrivateAndSafe(page, watched);
      });
    }

    test('fits the viewport and loads everything it references', async ({
      page,
    }) => {
      const watched = await visit(page, path);

      expect(watched.failedResponses).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    });
  });
}

test.describe('documentation header', () => {
  test('shows the package version and links to the ring and GitHub', async ({
    page,
  }) => {
    await visit(page, QUICK_START);

    if (isMobile(page)) {
      await expect(
        header(page).getByText('docs', { exact: true }),
      ).toBeVisible();
      await expect(header(page).getByText(`v${CORE_VERSION}`)).toBeHidden();
    } else {
      await expect(header(page)).toContainText(`docs · v${CORE_VERSION}`);
      await expect(
        header(page).getByRole('link', { name: 'El ring' }),
      ).toHaveAttribute('href', '/ring');
      await expect(
        header(page).getByRole('link', { name: 'GitHub' }),
      ).toHaveAttribute('href', 'https://github.com/finsther/enmascara');
    }
  });

  test('searches the documentation without leaving the origin', async ({
    page,
  }) => {
    const watched = await visit(page, QUICK_START);

    await header(page)
      .getByRole('button', { name: /buscar/i })
      .click();
    await page.locator('dialog[open] input').fill('CLABE');

    await expect(page.locator('.pagefind-ui__result').first()).toBeVisible();
    await expectPrivateAndSafe(page, watched);
  });

  test('switches the theme with one button and stores only that choice', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await visit(page, QUICK_START);
    const toggle = header(page).getByRole('button', { name: 'Tema oscuro' });

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(await storedKeys(page)).toEqual([]);

    await toggle.click();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(await storedKeys(page)).toEqual(['localStorage:starlight-theme']);
    expect(
      await page.evaluate(() => localStorage.getItem('starlight-theme')),
    ).toBe('dark');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(
      header(page).getByRole('button', { name: 'Tema oscuro' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  test('follows the system theme until a choice is made', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await visit(page, QUICK_START);

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(
      header(page).getByRole('button', { name: 'Tema oscuro' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(await storedKeys(page)).toEqual([]);
  });
});

test.describe('documentation menu', () => {
  test('lists the groups of the design and marks the current page', async ({
    page,
  }) => {
    await visit(page, QUICK_START);
    await openMenuOnMobile(page);
    const menu = page.getByRole('navigation', { name: 'Documentación' });

    await expect(menu.locator('[data-docs-group-label]')).toHaveText(
      DOCS_GROUPS.map(({ label }) => label),
    );
    await expect(
      menu.getByRole('link', { name: 'Inicio rápido' }),
    ).toHaveAttribute('aria-current', 'page');
    await expect(
      menu.getByText('NSS, INE y teléfonos · próximamente'),
    ).toBeVisible();
    await expect(
      menu.getByRole('link', { name: /NSS, INE y teléfonos/ }),
    ).toHaveCount(0);
  });

  test('opens on mobile and closes with Escape', async ({ page }) => {
    test.skip(!isMobile(page), 'the menu folds only on mobile');
    await visit(page, QUICK_START);
    const toggle = page.getByRole('button', { name: /menú/i });

    const menu = page.locator('#starlight__sidebar');

    await toggle.click();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');

    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();
  });
});

test.describe('documentation page', () => {
  test('shows the group above the title', async ({ page }) => {
    await visit(page, QUICK_START);

    await expect(page.locator('[data-docs-trail]')).toHaveText(
      'Primeros pasos / Inicio rápido',
    );
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Inicio rápido',
    );
  });

  test('lists its sections in "En esta página"', async ({ page }) => {
    await visit(page, QUICK_START);
    const onThisPage = isMobile(page)
      ? page.locator('mobile-starlight-toc')
      : page.locator('starlight-toc');
    if (isMobile(page)) {
      await onThisPage.locator('summary').click();
    }

    await expect(onThisPage.getByRole('link')).toContainText([
      'Instala el paquete',
      'Crea un redactor',
      'Enmascara texto',
      'Enmascara objetos',
      'Opciones de createRedactor',
      'Siguientes pasos',
    ]);
  });

  test('installs with npm, pnpm or yarn tabs that work with the keyboard', async ({
    page,
  }) => {
    await visit(page, QUICK_START);
    const tabs = page.getByRole('tablist').first();

    await expect(tabs.getByRole('tab')).toHaveText(['npm', 'pnpm', 'yarn']);
    await tabs.getByRole('tab', { name: 'npm', exact: true }).focus();
    await page.keyboard.press('ArrowRight');

    await expect(
      tabs.getByRole('tab', { name: 'pnpm', exact: true }),
    ).toBeFocused();
    await expect(
      tabs.getByRole('tab', { name: 'pnpm', exact: true }),
    ).toHaveAttribute('aria-selected', 'true');
    await expect(
      page.getByRole('tabpanel').filter({ visible: true }).first(),
    ).toContainText('pnpm add enmascara');
    await page.keyboard.press('End');
    await expect(
      tabs.getByRole('tab', { name: 'yarn', exact: true }),
    ).toBeFocused();
    expect(await storedKeys(page)).toEqual([]);
  });

  test('shows the expected output under the example', async ({ page }) => {
    await visit(page, QUICK_START);

    await expect(page.locator('.expected-output')).toHaveText(
      "→ 'SPEI a **************6700 de [CURP:c14e61]'",
    );
  });

  test('keeps the Node.js version marker visible', async ({ page }) => {
    for (const path of [QUICK_START, '/docs/instalacion/']) {
      await visit(page, path);
      await expect(page.getByText(NODE_VERSION_MARKER).first()).toBeVisible();
    }
  });

  test('links to the previous and next pages with their groups', async ({
    page,
  }) => {
    await visit(page, QUICK_START);

    await expect(page.locator('a[rel="prev"]')).toHaveAttribute(
      'href',
      '/docs/instalacion/',
    );
    await expect(page.locator('a[rel="prev"]')).toContainText('Instalación');
    await expect(page.locator('a[rel="next"]')).toHaveAttribute(
      'href',
      '/docs/identificadores/clabe/',
    );
    await expect(page.locator('a[rel="next"]')).toContainText(
      'Identificadores: CLABE',
    );
  });

  test('links to the source of the page on GitHub', async ({ page }) => {
    await visit(page, QUICK_START);

    await expect(
      page.getByRole('link', { name: 'Editar esta página en GitHub' }),
    ).toHaveAttribute(
      'href',
      `${EDIT_BASE}src/content/docs/docs/inicio-rapido.mdx`,
    );
  });

  test('shows a visible focus and 44 px targets on its controls', async ({
    page,
  }) => {
    await visit(page, QUICK_START);
    const controls = page.locator(
      'header button:visible, header a:visible, [role="tab"]:visible, a[rel="prev"], a[rel="next"]',
    );

    for (const control of await controls.all()) {
      await control.focus();
      const result = await control.evaluate((element) => {
        const style = getComputedStyle(element);
        const box = element.getBoundingClientRect();
        return {
          name: element.outerHTML.slice(0, 80),
          outline:
            style.outlineStyle !== 'none' && style.outlineWidth !== '0px',
          width: box.width,
          height: box.height,
        };
      });
      expect(result.outline, result.name).toBe(true);
      expect(result.width, result.name).toBeGreaterThanOrEqual(
        MINIMUM_TARGET_SIZE,
      );
      expect(result.height, result.name).toBeGreaterThanOrEqual(
        MINIMUM_TARGET_SIZE,
      );
    }
  });
});

test.describe('API reference', () => {
  test('is part of every documentation page checked above', () => {
    expect(DOCS_PATHS).toContain(REFERENCE_INDEX);
    expect(
      DOCS_PATHS.filter((path) => path.startsWith('/docs/referencia/')).length,
    ).toBeGreaterThan(DOCS_GROUPS.length);
  });

  test('says in Spanish that it comes from the code, in English', async ({
    page,
  }) => {
    await visit(page, '/docs/referencia/enmascara/functions/createredactor/');

    await expect(page.getByText(REFERENCE_NOTE)).toBeVisible();
    await expect(page.locator('[data-docs-trail]')).toHaveText(
      'Referencia de API / createRedactor',
    );
  });

  test('keeps the case of symbol names in titles', async ({ page }) => {
    await visit(page, '/docs/referencia/enmascara/functions/createredactor/');
    const title = page.getByRole('heading', { level: 1 });

    await expect(title).toHaveCSS('text-transform', 'none');
    await expect(title).toHaveCSS('font-family', /^"IBM Plex Mono"/);
  });

  test('is reached from the quick start options', async ({ page }) => {
    await visit(page, QUICK_START);

    await page
      .getByRole('link', { name: 'referencia de RedactorOptions' })
      .click();

    await expect(page).toHaveURL(
      /\/docs\/referencia\/enmascara\/interfaces\/redactoroptions\/$/,
    );
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'RedactorOptions',
    );
  });
});
