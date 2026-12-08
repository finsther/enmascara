import { describe, expect, it } from 'vitest';
import { REFERENCE_PACKAGES } from '../../src/docs/reference.ts';
import {
  compileErrors,
  documentedSymbols,
  exportedSymbols,
  referenceExamples,
} from '../support/reference-pages.ts';

const COMPILE_TIMEOUT = 60_000;

describe('the generated API reference', () => {
  it.each(REFERENCE_PACKAGES)(
    'documents exactly the exports of $name',
    (referencePackage) => {
      expect(documentedSymbols(referencePackage)).toEqual(
        exportedSymbols(referencePackage),
      );
    },
  );

  it('has examples to compile', () => {
    expect(
      REFERENCE_PACKAGES.flatMap(referenceExamples).length,
    ).toBeGreaterThan(0);
  });

  it.each(
    REFERENCE_PACKAGES.flatMap((referencePackage) =>
      referenceExamples(referencePackage).map((example, index) => ({
        name: `${referencePackage.name} #${index + 1}`,
        referencePackage,
        example,
      })),
    ),
  )(
    'compiles the example $name',
    ({ referencePackage, example }) => {
      expect(compileErrors(referencePackage, example)).toEqual([]);
    },
    COMPILE_TIMEOUT,
  );
});
