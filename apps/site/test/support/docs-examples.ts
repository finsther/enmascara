import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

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
const REDACTOR_SOURCE = fileURLToPath(
  new URL('../../../../packages/core/src/redactor.ts', import.meta.url),
);
const PAGE_EXTENSIONS = ['.md', '.mdx'];
const TYPESCRIPT_FENCE = /^```ts(?:\s.*)?$/;
const FENCE = '```';
const EXPECTED_OUTPUT = '// →';
const OPTIONS_HEADING = '## Opciones de `createRedactor`';
const OPTION_ROW = /^\|\s*`([A-Za-z]+)`\s*\|/;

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

export function optionNamesOfTable(markdown: string): readonly string[] {
  const afterHeading = markdown.split(OPTIONS_HEADING)[1] ?? '';
  const section = afterHeading.split('\n## ')[0] ?? '';
  return section
    .split('\n')
    .map((line) => OPTION_ROW.exec(line)?.[1])
    .filter((name): name is string => name !== undefined);
}

export function redactorOptionNames(): readonly string[] {
  const file = ts.createSourceFile(
    REDACTOR_SOURCE,
    readFileSync(REDACTOR_SOURCE, 'utf8'),
    ts.ScriptTarget.Latest,
  );
  const options = file.statements.find(
    (statement): statement is ts.InterfaceDeclaration =>
      ts.isInterfaceDeclaration(statement) &&
      statement.name.text === 'RedactorOptions',
  );
  return (options?.members ?? [])
    .map((member) => member.name)
    .filter((name): name is ts.Identifier => name !== undefined)
    .filter((name) => ts.isIdentifier(name))
    .map((name) => name.text);
}
