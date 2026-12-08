import { fileURLToPath } from 'node:url';
import { Application } from 'typedoc';
import { describe, expect, it } from 'vitest';
import {
  REFERENCE_PACKAGES,
  referencePluginOptions,
  referenceTypeDocOptions,
} from '../../src/docs/reference.ts';

const VALIDATION_TIMEOUT = 30_000;
const MARKDOWN_PLUGIN = 'typedoc-plugin-markdown';

function fixture(name: string, file: string): string {
  return fileURLToPath(
    new URL(`../fixtures/reference/${name}/${file}`, import.meta.url),
  );
}

async function validationErrors(name: string): Promise<number> {
  const app = await Application.bootstrapWithPlugins({
    ...referenceTypeDocOptions(),
    plugin: [MARKDOWN_PLUGIN],
    entryPoints: [fixture(name, 'index.ts')],
    tsconfig: fixture(name, 'tsconfig.json'),
    logLevel: 'None',
  });
  const project = await app.convert();
  if (project === undefined) {
    return Number.POSITIVE_INFINITY;
  }
  app.validate(project);
  return app.logger.errorCount;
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
    });
  });

  it(
    'fails on an export without documentation',
    async () => {
      expect(await validationErrors('undocumented')).toBeGreaterThan(0);
    },
    VALIDATION_TIMEOUT,
  );

  it(
    'accepts a documented export',
    async () => {
      expect(await validationErrors('documented')).toBe(0);
    },
    VALIDATION_TIMEOUT,
  );
});
