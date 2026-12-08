import { describe, expect, it } from 'vitest';
import { readBuilt } from '../support/build-output.ts';

const QUICK_START = 'docs/inicio-rapido/index.html';
const OUTPUT_PARAGRAPH =
  /<p class="expected-output">→ <code>'SPEI a \*{14}6700 de \[CURP:c14e61\]'<\/code><\/p>/;

describe('the built quick start', () => {
  it('shows the expected output under the code instead of a comment', () => {
    const page = readBuilt(QUICK_START);

    expect(page).toMatch(OUTPUT_PARAGRAPH);
    expect(page).not.toContain('// →');
  });
});
