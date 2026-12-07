import { describe, expect, it } from 'vitest';
import {
  expectedOutputPlugin,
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

  it('finds the expectation on the last of several lines', () => {
    expect(splitExpectedOutput('a();\nb();\nc(); // → 1')).toEqual({
      code: 'a();\nb();\nc();',
      output: '1',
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

class FakeLine {
  text: string;

  constructor(text: string) {
    this.text = text;
  }

  editText(
    start: number | undefined,
    end: number | undefined,
    newText: string,
  ) {
    this.text =
      this.text.slice(0, start ?? 0) +
      newText +
      this.text.slice(end ?? this.text.length);
    return this.text;
  }
}

function fakeBlock(language: string, code: string) {
  const lines = code.split('\n').map((text) => new FakeLine(text));
  return {
    language,
    get code() {
      return lines.map((line) => line.text).join('\n');
    },
    getLines: () => lines,
  };
}

function renderedBlock(
  plugin: ReturnType<typeof expectedOutputPlugin>,
  codeBlock: ReturnType<typeof fakeBlock>,
) {
  const blockAst = {
    type: 'element',
    tagName: 'figure',
    properties: {},
    children: [] as unknown[],
  };
  plugin.hooks.preprocessCode({ codeBlock });
  plugin.hooks.postprocessRenderedBlock({
    codeBlock,
    renderData: { blockAst },
  });
  return blockAst;
}

describe('expectedOutputPlugin', () => {
  it('removes the comment from the code and renders the output after it', () => {
    const plugin = expectedOutputPlugin();
    const codeBlock = fakeBlock(
      'ts',
      "const a = f();\nconst b = a;\nf(); // → 'y'",
    );

    const blockAst = renderedBlock(plugin, codeBlock);

    expect(codeBlock.code).toBe('const a = f();\nconst b = a;\nf();');
    expect(blockAst.children).toEqual([
      {
        type: 'element',
        tagName: 'p',
        properties: { className: [OUTPUT_CLASS] },
        children: [
          { type: 'text', value: '→ ' },
          {
            type: 'element',
            tagName: 'code',
            properties: {},
            children: [{ type: 'text', value: "'y'" }],
          },
        ],
      },
    ]);
  });

  it('leaves other languages and blocks without a single final expectation alone', () => {
    const plugin = expectedOutputPlugin();
    const shell = fakeBlock('sh', 'echo 1 // → 1');
    const several = fakeBlock('ts', 'a(); // → 1\nb(); // → 2');

    expect(renderedBlock(plugin, shell).children).toEqual([]);
    expect(renderedBlock(plugin, several).children).toEqual([]);
    expect(shell.code).toBe('echo 1 // → 1');
    expect(several.code).toBe('a(); // → 1\nb(); // → 2');
  });
});
