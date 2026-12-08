import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import type { ReferencePackage } from '../../src/docs/reference.ts';

export interface ReferenceExample {
  readonly page: string;
  readonly code: string;
}

const REPOSITORY = fileURLToPath(new URL('../../../../', import.meta.url));
const GENERATED = fileURLToPath(
  new URL('../../src/content/docs/docs/referencia/', import.meta.url),
);
const INDEX_PAGE = 'index';
const EXAMPLE_HEADING = '## Example';
const TYPESCRIPT_BLOCK = /```ts\n([\s\S]*?)\n```/g;
const IMPORT_STATEMENT = /^import\s/m;
const EXAMPLE_FILE = 'reference-example';

function packageDirectory({ directory }: ReferencePackage): string {
  return join(REPOSITORY, 'packages', directory);
}

function generatedPages(referencePackage: ReferencePackage): readonly string[] {
  const directory = join(GENERATED, referencePackage.name);
  if (!existsSync(directory)) {
    throw new Error(
      `${directory} is missing: run pnpm --filter enmascara-site build first`,
    );
  }
  return readdirSync(directory, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.md'))
    .map((path) => join(directory, path));
}

export function documentedSymbols(
  referencePackage: ReferencePackage,
): readonly string[] {
  return generatedPages(referencePackage)
    .map((path) => basename(path, '.md'))
    .filter((name) => name !== INDEX_PAGE)
    .sort();
}

function parsedConfig(
  referencePackage: ReferencePackage,
): ts.ParsedCommandLine {
  const configPath = join(packageDirectory(referencePackage), 'tsconfig.json');
  const parsed = ts.getParsedCommandLineOfConfigFile(
    configPath,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: () => undefined,
    },
  );
  if (parsed === undefined) {
    throw new Error(`cannot read ${configPath}`);
  }
  return parsed;
}

function entryPoint(referencePackage: ReferencePackage): string {
  return join(packageDirectory(referencePackage), 'src', 'index.ts');
}

export function exportedSymbols(
  referencePackage: ReferencePackage,
): readonly string[] {
  const program = ts.createProgram(
    [entryPoint(referencePackage)],
    parsedConfig(referencePackage).options,
  );
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(entryPoint(referencePackage));
  const moduleSymbol =
    source === undefined ? undefined : checker.getSymbolAtLocation(source);
  return (
    moduleSymbol === undefined ? [] : checker.getExportsOfModule(moduleSymbol)
  )
    .map((symbol) => symbol.getName())
    .sort();
}

export function referenceExamples(
  referencePackage: ReferencePackage,
): readonly ReferenceExample[] {
  return generatedPages(referencePackage).flatMap((page) => {
    const examples = readFileSync(page, 'utf8').split(EXAMPLE_HEADING).slice(1);
    return examples.flatMap((section) =>
      [...section.matchAll(TYPESCRIPT_BLOCK)].map(([, code = '']) => ({
        page,
        code,
      })),
    );
  });
}

function withPackageImports(
  referencePackage: ReferencePackage,
  code: string,
): string {
  if (IMPORT_STATEMENT.test(code)) {
    return code;
  }
  const names = exportedSymbols(referencePackage).join(', ');
  return `import { ${names} } from '${referencePackage.name}';\n${code}`;
}

export function compileErrors(
  referencePackage: ReferencePackage,
  example: ReferenceExample,
): readonly string[] {
  const fileName = join(
    dirname(entryPoint(referencePackage)),
    `${EXAMPLE_FILE}.ts`,
  );
  const source = withPackageImports(referencePackage, example.code);
  const options: ts.CompilerOptions = {
    ...parsedConfig(referencePackage).options,
    noEmit: true,
    noUnusedLocals: false,
    noUnusedParameters: false,
    verbatimModuleSyntax: false,
  };
  const host = ts.createCompilerHost(options);
  const readFile = host.readFile.bind(host);
  const fileExists = host.fileExists.bind(host);
  const getSourceFile = host.getSourceFile.bind(host);
  host.readFile = (path) => (path === fileName ? source : readFile(path));
  host.fileExists = (path) => path === fileName || fileExists(path);
  host.getSourceFile = (path, languageVersion, ...rest) =>
    path === fileName
      ? ts.createSourceFile(path, source, languageVersion, true)
      : getSourceFile(path, languageVersion, ...rest);
  const program = ts.createProgram([fileName], options, host);
  const file = program.getSourceFile(fileName);
  return [
    ...program.getSyntacticDiagnostics(file),
    ...program.getSemanticDiagnostics(file),
  ].map((diagnostic) =>
    ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
  );
}
