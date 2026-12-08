import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  REFERENCE_PACKAGES,
  referencePluginOptions,
} from '../../src/docs/reference.ts';
import { referenceProblems } from '../../src/docs/reference-validation.ts';

const VALIDATION_TIMEOUT = 60_000;

describe('the documentation of the published packages', () => {
  it.each(REFERENCE_PACKAGES)(
    'finds nothing undocumented in $name',
    async (referencePackage) => {
      const { entryPoints, tsconfig } =
        referencePluginOptions(referencePackage);
      const fromSite = (path: string) =>
        fileURLToPath(new URL(`../../${path}`, import.meta.url));

      expect(
        await referenceProblems({
          entryPoints: entryPoints.map(fromSite),
          tsconfig: fromSite(tsconfig),
        }),
      ).toBe(0);
    },
    VALIDATION_TIMEOUT,
  );
});
