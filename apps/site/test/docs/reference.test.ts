import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  isReferenceSlug,
  REFERENCE_PACKAGES,
  referencePluginOptions,
  referenceTypeDocOptions,
} from '../../src/docs/reference.ts';
import { referenceProblems } from '../../src/docs/reference-validation.ts';

const VALIDATION_TIMEOUT = 60_000;

function fixture(name: string, file: string): string {
  return fileURLToPath(
    new URL(`../fixtures/reference/${name}/${file}`, import.meta.url),
  );
}

function fixtureOptions(name: string) {
  return {
    entryPoints: [fixture(name, 'index.ts')],
    tsconfig: fixture(name, 'tsconfig.json'),
  };
}

describe('REFERENCE_PACKAGES', () => {
  it('documents the four published packages', () => {
    expect(REFERENCE_PACKAGES).toEqual([
      { name: 'enmascara', directory: 'core' },
      { name: 'enmascara-pino', directory: 'pino' },
      { name: 'enmascara-express', directory: 'express' },
      { name: 'enmascara-sentry', directory: 'sentry' },
    ]);
  });
});

describe('referencePluginOptions', () => {
  it('starts from the public entry point and the tsconfig of the package', () => {
    expect(
      referencePluginOptions({ name: 'enmascara-pino', directory: 'pino' }),
    ).toEqual({
      entryPoints: ['../../packages/pino/src/index.ts'],
      tsconfig: '../../packages/pino/tsconfig.json',
      output: 'docs/referencia/enmascara-pino',
      typeDoc: referenceTypeDocOptions(),
    });
  });
});

describe('referenceTypeDocOptions', () => {
  it('names the package index index, links sources to main and has no readme', () => {
    expect(referenceTypeDocOptions()).toMatchObject({
      readme: 'none',
      entryFileName: 'index',
      gitRevision: 'main',
      treatWarningsAsErrors: true,
      treatValidationWarningsAsErrors: true,
    });
  });
});

describe('referenceProblems', () => {
  it(
    'counts an export without documentation',
    async () => {
      expect(
        await referenceProblems(fixtureOptions('undocumented')),
      ).toBeGreaterThan(0);
    },
    VALIDATION_TIMEOUT,
  );

  it(
    'counts an export that names a type the package does not export',
    async () => {
      expect(
        await referenceProblems(fixtureOptions('unexported')),
      ).toBeGreaterThan(0);
    },
    VALIDATION_TIMEOUT,
  );

  it(
    'counts a broken link',
    async () => {
      expect(
        await referenceProblems(fixtureOptions('broken-link')),
      ).toBeGreaterThan(0);
    },
    VALIDATION_TIMEOUT,
  );

  it(
    'accepts a documented export',
    async () => {
      expect(await referenceProblems(fixtureOptions('documented'))).toBe(0);
    },
    VALIDATION_TIMEOUT,
  );
});

describe('isReferenceSlug', () => {
  it('recognizes the generated pages and the index of each package', () => {
    expect(isReferenceSlug('docs/referencia/enmascara')).toBe(true);
    expect(
      isReferenceSlug(
        'docs/referencia/enmascara-pino/functions/createmaskedlogger',
      ),
    ).toBe(true);
  });

  it('leaves the written pages out', () => {
    expect(isReferenceSlug('docs/inicio-rapido')).toBe(false);
    expect(isReferenceSlug('docs/referencias')).toBe(false);
  });
});
