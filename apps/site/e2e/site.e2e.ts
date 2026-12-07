import { expect, test } from '@playwright/test';
import {
  accessibilityViolations,
  expectPrivateAndSafe,
  visit,
} from './support/checks.ts';

const PAGES = ['/', '/ring', '/docs/', '/404.html'];
const THEMES = ['light', 'dark'];
const INK_BACKGROUND = 'rgb(22, 19, 28)';

for (const path of PAGES) {
  test.describe(`page ${path}`, () => {
    test('has no WCAG 2.2 AA violation', async ({ page }) => {
      await visit(page, path);

      expect(await accessibilityViolations(page)).toEqual([]);
    });

    test('talks only to its own origin and stores nothing but the theme', async ({
      page,
    }) => {
      const watched = await visit(page, path);

      await expectPrivateAndSafe(page, watched);
    });

    test('loads every resource it references', async ({ page }) => {
      const watched = await visit(page, path);

      expect(watched.failedResponses).toEqual([]);
    });

    test('fits the viewport without horizontal scrolling', async ({ page }) => {
      await visit(page, path);

      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    });
  });
}

test.describe('home page', () => {
  test('shows the design header and the display font', async ({ page }) => {
    await visit(page, '/');

    const navigation = page.getByRole('navigation', { name: 'Principal' });
    await expect(
      navigation.getByRole('link', { name: 'enmascara' }),
    ).toHaveAttribute('href', '/');
    await expect(
      navigation.getByRole('link', { name: 'Documentación' }),
    ).toHaveAttribute('href', '/docs/');
    await expect(page.locator('header')).toHaveCSS(
      'background-color',
      INK_BACKGROUND,
    );
    await expect(page.getByRole('heading', { level: 1 })).toHaveCSS(
      'font-family',
      /^Anton/,
    );
    expect(
      await page.evaluate(async () => {
        await document.fonts.ready;
        return ['Anton', 'IBM Plex Sans'].map((family) =>
          document.fonts.check(`16px "${family}"`),
        );
      }),
    ).toEqual([true, true]);
  });
});

test.describe('documentation', () => {
  for (const theme of THEMES) {
    test(`has no WCAG 2.2 AA violation in the ${theme} theme`, async ({
      page,
    }) => {
      await page.addInitScript((chosen) => {
        localStorage.setItem('starlight-theme', chosen);
      }, theme);
      const watched = await visit(page, '/docs/');

      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      expect(await accessibilityViolations(page)).toEqual([]);
      await expectPrivateAndSafe(page, watched);
    });
  }

  test('searches without leaving the origin or breaking the policy', async ({
    page,
  }) => {
    const watched = await visit(page, '/docs/');

    await page
      .getByRole('button', { name: /buscar/i })
      .first()
      .click();
    await page.locator('dialog[open] input').fill('CLABE');

    await expect(page.locator('.pagefind-ui__result').first()).toBeVisible();
    await expectPrivateAndSafe(page, watched);
  });
});
