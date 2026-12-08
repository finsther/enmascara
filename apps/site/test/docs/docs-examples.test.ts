import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRedactor } from 'enmascara';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { toExecutableModule } from '../../../../packages/core/test/support/readme-examples.ts';
import {
  type DocsSource,
  docsSources,
  runnableExamples,
  typescriptBlocks,
} from '../support/docs-examples.ts';

const HMAC_KEY_VARIABLE = 'ENMASCARA_HMAC_KEY';
const SITE_DIRECTORY = fileURLToPath(new URL('../..', import.meta.url));
const FIXTURE_TYPES = ['clabe', 'curp', 'rfc', 'card'] as const;
const SEPARATORS = /[\s-]/g;
const REDACTOR_OPTIONS_REFERENCE =
  '/docs/referencia/enmascara/interfaces/redactoroptions/';
const OPTIONS_TABLE_ROW = /^\|\s*`maxInputLength`\s*\|/m;

interface TypeFixture {
  readonly valid: readonly { readonly value: string }[];
}

interface StrategyFixture {
  readonly key: string;
  readonly cases: readonly { readonly value: string }[];
}

function readFixture<Fixture>(name: string): Fixture {
  const url = new URL(
    `../../../../spec/fixtures/${name}.yaml`,
    import.meta.url,
  );
  return parse(readFileSync(url, 'utf8')) as Fixture;
}

function canonical(value: string): string {
  return value.replace(SEPARATORS, '').toUpperCase();
}

const strategies = readFixture<StrategyFixture>('strategies');

function fixtureValues(): ReadonlySet<string> {
  const typeValues = FIXTURE_TYPES.flatMap((type) =>
    readFixture<TypeFixture>(type).valid.map(({ value }) => value),
  );
  const strategyValues = strategies.cases.map(({ value }) => value);
  return new Set([...typeValues, ...strategyValues].map(canonical));
}

function runExample(code: string): void {
  execFileSync(
    process.execPath,
    ['--input-type=module', '--eval', toExecutableModule(code)],
    {
      cwd: SITE_DIRECTORY,
      env: { ...process.env, [HMAC_KEY_VARIABLE]: strategies.key },
      stdio: ['ignore', 'ignore', 'pipe'],
    },
  );
}

function detectedValues({ source }: DocsSource): readonly string[] {
  return createRedactor()
    .findings(source)
    .map(({ start, end }) => source.slice(start, end));
}

describe('typescriptBlocks', () => {
  it('reads ts blocks with a title and leaves other languages out', () => {
    const markdown = [
      '```ts title="redactor.ts"',
      "const a = 'uno';",
      '```',
      '```sh',
      'npm install enmascara',
      '```',
      '```ts',
      'a; // → 1',
      '```',
    ].join('\n');

    expect(typescriptBlocks(markdown)).toEqual([
      { line: 2, code: "const a = 'uno';" },
      { line: 8, code: 'a; // → 1' },
    ]);
  });
});

describe('runnableExamples', () => {
  it('runs each block with an expected output after the setup blocks before it', () => {
    const markdown = [
      '```ts',
      'const a = 1;',
      '```',
      '```ts',
      'a; // → 1',
      '```',
      '```ts',
      'const b = a;',
      '```',
      '```ts',
      'b; // → 1',
      '```',
    ].join('\n');

    expect(runnableExamples(markdown)).toEqual([
      { line: 5, code: 'const a = 1;\na; // → 1' },
      { line: 11, code: 'const a = 1;\nconst b = a;\nb; // → 1' },
    ]);
  });

  it('makes a wrong expectation fail', () => {
    expect(() => runExample("'a'.toUpperCase(); // → 'b'")).toThrow();
  });
});

describe('documentation examples', () => {
  const examples = docsSources().flatMap((page) =>
    runnableExamples(page.source).map((example) => ({
      name: `${page.path}:${example.line}`,
      code: example.code,
    })),
  );

  it('has examples with an expected output to check', () => {
    expect(examples.length).toBeGreaterThan(0);
  });

  it.each(examples)('runs the example at $name', ({ code }) => {
    expect(() => runExample(code)).not.toThrow();
  });
});

describe('identifiers in the documentation', () => {
  it.each(docsSources().map((page) => ({ path: page.path, page })))(
    'come only from the fixtures in $path',
    ({ page }) => {
      const known = fixtureValues();

      expect(
        detectedValues(page).filter((value) => !known.has(canonical(value))),
      ).toEqual([]);
    },
  );
});

describe('the options of the quick start', () => {
  it('link to the API reference instead of repeating it', () => {
    const quickStart = docsSources().find(({ path }) =>
      path.endsWith('inicio-rapido.mdx'),
    );

    expect(quickStart?.source).toContain(REDACTOR_OPTIONS_REFERENCE);
    expect(quickStart?.source).not.toMatch(OPTIONS_TABLE_ROW);
  });
});
