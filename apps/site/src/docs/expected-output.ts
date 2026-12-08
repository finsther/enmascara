const EXPECTATION_MARK = ' // → ';
const TYPESCRIPT_LANGUAGES = new Set(['ts', 'typescript']);
const OUTPUT_CLASS = 'expected-output';
const OUTPUT_PREFIX = '→ ';
const PLUGIN_NAME = 'enmascara-expected-output';

/** A code block split into the code shown and its expected output. */
export interface ExpectedOutput {
  /** Code without the expectation comment. */
  readonly code: string;
  /** Expected output, or an empty string when the code keeps its comments. */
  readonly output: string;
}

interface CodeLine {
  readonly text: string;
  editText(
    columnStart: number | undefined,
    columnEnd: number | undefined,
    newText: string,
  ): string;
}

interface CodeBlock {
  readonly language: string;
  readonly code: string;
  getLines(): readonly CodeLine[];
}

interface HastText {
  readonly type: 'text';
  readonly value: string;
}

interface HastElement {
  readonly type: 'element';
  readonly tagName: string;
  readonly properties: Record<string, unknown>;
  readonly children: readonly (HastElement | HastText)[];
}

interface RenderedBlock {
  readonly blockAst: { readonly children: unknown[] };
}

/** The Expressive Code plugin returned by {@link expectedOutputPlugin}. */
export interface ExpectedOutputPlugin {
  readonly name: string;
  readonly hooks: {
    readonly preprocessCode: (context: { codeBlock: CodeBlock }) => void;
    readonly postprocessRenderedBlock: (context: {
      codeBlock: CodeBlock;
      renderData: RenderedBlock;
    }) => void;
  };
}

function expectationCount(lines: readonly string[]): number {
  return lines.filter((line) => line.includes(EXPECTATION_MARK)).length;
}

/**
 * Splits the expected output out of a code block when the block has a single
 * `// →` comment, on its last line. Several expectations stay next to their
 * lines, so each output keeps its expression.
 *
 * @param code - Text of the code block.
 * @returns The code to show and the output to show under it.
 * @example
 * ```ts
 * splitExpectedOutput("redact.text('x'); // → 'y'");
 * // { code: "redact.text('x');", output: "'y'" }
 * ```
 */
export function splitExpectedOutput(code: string): ExpectedOutput {
  const lines = code.split('\n');
  const lastLine = code.slice(code.lastIndexOf('\n') + 1);
  if (expectationCount(lines) !== 1 || !lastLine.includes(EXPECTATION_MARK)) {
    return { code, output: '' };
  }
  const markAt = lastLine.indexOf(EXPECTATION_MARK);
  return {
    code: [...lines.slice(0, -1), lastLine.slice(0, markAt)].join('\n'),
    output: lastLine.slice(markAt + EXPECTATION_MARK.length),
  };
}

function outputElement(output: string): HastElement {
  return {
    type: 'element',
    tagName: 'p',
    properties: { className: [OUTPUT_CLASS] },
    children: [
      { type: 'text', value: OUTPUT_PREFIX },
      {
        type: 'element',
        tagName: 'code',
        properties: {},
        children: [{ type: 'text', value: output }],
      },
    ],
  };
}

function removeExpectation(codeBlock: CodeBlock): void {
  const lastLine = codeBlock.getLines().at(-1);
  lastLine?.editText(lastLine.text.indexOf(EXPECTATION_MARK), undefined, '');
}

/**
 * Expressive Code plugin that shows the single expected output of each
 * TypeScript block under it, as the design does. The source keeps the
 * `// →` comment that the documentation tests run.
 *
 * @returns The plugin, for Starlight's `expressiveCode.plugins` option.
 * @example
 * ```ts
 * starlight({ expressiveCode: { plugins: [expectedOutputPlugin()] } });
 * ```
 */
export function expectedOutputPlugin(): ExpectedOutputPlugin {
  const outputs = new WeakMap<CodeBlock, string>();
  return {
    name: PLUGIN_NAME,
    hooks: {
      preprocessCode: ({ codeBlock }) => {
        if (!TYPESCRIPT_LANGUAGES.has(codeBlock.language)) {
          return;
        }
        const { output } = splitExpectedOutput(codeBlock.code);
        if (output !== '') {
          removeExpectation(codeBlock);
          outputs.set(codeBlock, output);
        }
      },
      postprocessRenderedBlock: ({ codeBlock, renderData }) => {
        const output = outputs.get(codeBlock);
        if (output !== undefined) {
          renderData.blockAst.children.push(outputElement(output));
        }
      },
    },
  };
}
