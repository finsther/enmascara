import AxeBuilder from '@axe-core/playwright';
import {
  expect,
  type Page,
  type Request,
  type Response,
  test,
} from '@playwright/test';

declare global {
  interface Window {
    policyViolations: string[];
  }
}

const WCAG_TAGS = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'wcag22a',
  'wcag22aa',
];
const ALLOWED_STORAGE_KEYS = ['localStorage:starlight-theme'];

export interface Watched {
  readonly foreignRequests: string[];
  readonly failedResponses: string[];
}

export async function watch(page: Page): Promise<Watched> {
  const watched: Watched = { foreignRequests: [], failedResponses: [] };
  await page.addInitScript(() => {
    window.policyViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      window.policyViolations.push(
        `${event.violatedDirective} ${event.blockedURI}`,
      );
    });
  });
  const siteOrigin = new URL(String(test.info().project.use.baseURL)).origin;
  page.on('response', (response: Response) => {
    if (!response.ok()) {
      watched.failedResponses.push(`${response.status()} ${response.url()}`);
    }
  });
  page.on('request', (request: Request) => {
    const { origin, protocol } = new URL(request.url());
    if (protocol !== 'data:' && origin !== siteOrigin) {
      watched.foreignRequests.push(request.url());
    }
  });
  return watched;
}

export async function visit(page: Page, path: string): Promise<Watched> {
  const watched = await watch(page);
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  return watched;
}

export async function accessibilityViolations(
  page: Page,
): Promise<readonly string[]> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .analyze();
  return violations.map(
    ({ id, nodes }) =>
      `${id}: ${nodes.map(({ target }) => target.join(' ')).join(', ')}`,
  );
}

export async function storedKeys(page: Page): Promise<readonly string[]> {
  return page.evaluate(async () => [
    ...Object.keys(localStorage).map((key) => `localStorage:${key}`),
    ...Object.keys(sessionStorage).map((key) => `sessionStorage:${key}`),
    ...(await indexedDB.databases()).map(({ name }) => `indexedDB:${name}`),
  ]);
}

export async function expectPrivateAndSafe(
  page: Page,
  watched: Watched,
): Promise<void> {
  expect(watched.foreignRequests).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
  expect(await page.evaluate(() => window.policyViolations)).toEqual([]);
  expect(
    (await storedKeys(page)).filter(
      (key) => !ALLOWED_STORAGE_KEYS.includes(key),
    ),
  ).toEqual([]);
}
