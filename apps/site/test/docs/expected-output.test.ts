import { describe, expect, it } from 'vitest';
import {
  remarkExpectedOutput,
  splitExpectedOutput,
} from '../../src/docs/expected-output.ts';

const OUTPUT_CLASS = 'expected-output';

describe('splitExpectedOutput', () => {
  it('moves a single expectation on the last line out of the code', () => {
    expect(
      splitExpectedOutput(
        "const redact = createRedactor();\nredact.text('x'); // → 'y'",
      ),
    ).toEqual({
      code: "const redact = createRedactor();\nredact.text('x');",
      output: "'y'",
    });
  });

  it('keeps the code as it is when there is no expectation', () => {
    expect(splitExpectedOutput('const a = 1;')).toEqual({
      code: 'const a = 1;',
      output: '',
    });
  });

  it('keeps several expectations next to their lines', () => {
    const code = "a(); // → 'x'\nb(); // → 'y'";

    expect(splitExpectedOutput(code)).toEqual({ code, output: '' });
  });

  it('keeps an expectation that is not on the last line', () => {
    const code = "a(); // → 'x'\nb();";

    expect(splitExpectedOutput(code)).toEqual({ code, output: '' });
  });

  it('keeps the indentation of the expression', () => {
    expect(splitExpectedOutput('if (a) {\n  b(); // → 1').code).toBe(
      'if (a) {\n  b();',
    );
  });
});

describe('remarkExpectedOutput', () => {
  it('puts the output of a ts block after it, also inside components', () => {
    const tree = {
      type: 'root',
      children: [
        { type: 'code', lang: 'ts', value: "f(); // → 'y'" },
        {
          type: 'mdxJsxFlowElement',
          children: [{ type: 'code', lang: 'ts', value: 'g(); // → 2' }],
        },
        { type: 'code', lang: 'sh', value: 'echo 1 // → 1' },
      ],
    };

    remarkExpectedOutput()(tree);

    expect(tree).toEqual({
      type: 'root',
      children: [
        { type: 'code', lang: 'ts', value: 'f();' },
        {
          type: 'paragraph',
          data: { hProperties: { className: [OUTPUT_CLASS] } },
          children: [
            { type: 'text', value: '→ ' },
            { type: 'inlineCode', value: "'y'" },
          ],
        },
        {
          type: 'mdxJsxFlowElement',
          children: [
            { type: 'code', lang: 'ts', value: 'g();' },
            {
              type: 'paragraph',
              data: { hProperties: { className: [OUTPUT_CLASS] } },
              children: [
                { type: 'text', value: '→ ' },
                { type: 'inlineCode', value: '2' },
              ],
            },
          ],
        },
        { type: 'code', lang: 'sh', value: 'echo 1 // → 1' },
      ],
    });
  });

  it('leaves blocks without a single final expectation alone', () => {
    const tree = {
      type: 'root',
      children: [
        { type: 'code', lang: 'ts', value: 'a(); // → 1\nb(); // → 2' },
      ],
    };

    remarkExpectedOutput()(tree);

    expect(tree.children).toHaveLength(1);
  });
});
