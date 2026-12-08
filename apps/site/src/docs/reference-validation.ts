import { Application, LogLevel } from 'typedoc';
import { referenceTypeDocOptions } from './reference.ts';

const MARKDOWN_PLUGIN = 'typedoc-plugin-markdown';
const CONVERSION_FAILED = Number.POSITIVE_INFINITY;

/** The sources of one package to validate. */
export interface ReferenceSources {
  /** Absolute paths of the entry points. */
  readonly entryPoints: readonly string[];
  /** Absolute path of the tsconfig that compiles them. */
  readonly tsconfig: string;
}

/**
 * Runs TypeDoc's validation with the options of the reference and counts
 * what it reports: undocumented exports, unreachable exports and broken
 * links. `starlight-typedoc` renders without validating, so the build runs
 * this first.
 *
 * @param sources - Entry points and tsconfig of one package.
 * @returns The number of errors and warnings; infinity if TypeDoc cannot convert the sources.
 * @example
 * ```ts
 * await referenceProblems({ entryPoints: ['/repo/packages/core/src/index.ts'], tsconfig: '/repo/packages/core/tsconfig.json' });
 * // 0
 * ```
 */
export async function referenceProblems(
  sources: ReferenceSources,
): Promise<number> {
  const app = await Application.bootstrapWithPlugins({
    ...referenceTypeDocOptions(),
    plugin: [MARKDOWN_PLUGIN],
    entryPoints: [...sources.entryPoints],
    tsconfig: sources.tsconfig,
    logLevel: LogLevel.Error,
  });
  const project = await app.convert();
  if (project === undefined) {
    return CONVERSION_FAILED;
  }
  app.validate(project);
  return app.logger.errorCount + app.logger.warningCount;
}
