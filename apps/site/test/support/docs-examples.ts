import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface DocsSource {
  readonly path: string;
  readonly source: string;
}

export interface CodeBlock {
  readonly line: number;
  readonly code: string;
}

const DOCS_DIRECTORY = fileURLToPath(
  new URL('../../src/content/docs', import.meta.url),
);
const PAGE_EXTENSIONS = ['.md', '.mdx'];
const TYPESCRIPT_FENCE = /^```ts(?:\s.*)?$/;
const FENCE = '```';
const EXPECTED_OUTPUT = '// →';

export function docsSources(): readonly DocsSource[] {
  return readdirSync(DOCS_DIRECTORY, { recursive: true, encoding: 'utf8' })
    .filter((path) =>
      PAGE_EXTENSIONS.some((extension) => path.endsWith(extension)),
    )
    .sort()
    .map((path) => ({
      path,
      source: readFileSync(join(DOCS_DIRECTORY, path), 'utf8'),
    }));
}

export function typescriptBlocks(markdown: string): readonly CodeBlock[] {
  const lines = markdown.split('\n');
  const blocks: CodeBlock[] = [];
  let openedAt: number | undefined;
  lines.forEach((line, index) => {
    if (openedAt === undefined && TYPESCRIPT_FENCE.test(line)) {
      openedAt = index;
    } else if (openedAt !== undefined && line === FENCE) {
      blocks.push({
        line: openedAt + 2,
        code: lines.slice(openedAt + 1, index).join('\n'),
      });
      openedAt = undefined;
    }
  });
  return blocks;
}

function hasExpectedOutput({ code }: CodeBlock): boolean {
  return code.includes(EXPECTED_OUTPUT);
}

export function runnableExamples(markdown: string): readonly CodeBlock[] {
  const blocks = typescriptBlocks(markdown);
  return blocks.flatMap((block, index) => {
    if (!hasExpectedOutput(block)) {
      return [];
    }
    const setup = blocks
      .slice(0, index)
      .filter((earlier) => !hasExpectedOutput(earlier))
      .map(({ code }) => code);
    return [{ line: block.line, code: [...setup, block.code].join('\n') }];
  });
}
