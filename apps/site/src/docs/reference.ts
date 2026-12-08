/** A published package documented in the API reference. */
export interface ReferencePackage {
  /** Name on npm, and the reference folder under `/docs/referencia/`. */
  readonly name: string;
  /** Folder of the package under `packages/`. */
  readonly directory: string;
}

/** TypeDoc options shared by every package of the reference. */
export interface ReferenceTypeDocOptions {
  readonly readme: 'none';
  readonly entryFileName: string;
  readonly gitRevision: string;
  readonly validation: {
    readonly notDocumented: boolean;
    readonly notExported: boolean;
    readonly invalidLink: boolean;
  };
  readonly treatValidationWarningsAsErrors: boolean;
  readonly treatWarningsAsErrors: boolean;
}

/** Options of one `starlight-typedoc` instance. */
export interface ReferencePluginOptions {
  readonly entryPoints: readonly string[];
  readonly tsconfig: string;
  readonly output: string;
  readonly typeDoc: ReferenceTypeDocOptions;
}

const PACKAGES_FROM_SITE = '../../packages';
const REFERENCE_OUTPUT = 'docs/referencia';

/**
 * The packages of the API reference, in menu order.
 *
 * @example
 * ```ts
 * REFERENCE_PACKAGES.map(({ name }) => name);
 * // ['enmascara', 'enmascara-pino', 'enmascara-express', 'enmascara-sentry']
 * ```
 */
export const REFERENCE_PACKAGES: readonly ReferencePackage[] = [
  { name: 'enmascara', directory: 'core' },
  { name: 'enmascara-pino', directory: 'pino' },
  { name: 'enmascara-express', directory: 'express' },
  { name: 'enmascara-sentry', directory: 'sentry' },
];

/**
 * TypeDoc options for the reference: the build fails on an undocumented
 * export, an export that is not reachable or a broken link.
 *
 * @returns Options for TypeDoc and typedoc-plugin-markdown.
 * @example
 * ```ts
 * referenceTypeDocOptions().entryFileName; // 'index'
 * ```
 */
export function referenceTypeDocOptions(): ReferenceTypeDocOptions {
  return {
    readme: 'none',
    entryFileName: 'index',
    gitRevision: 'main',
    validation: { notDocumented: true, notExported: true, invalidLink: true },
    treatValidationWarningsAsErrors: true,
    treatWarningsAsErrors: true,
  };
}

/**
 * Options of the `starlight-typedoc` instance of one package. It starts only
 * from the package's `src/index.ts`, the entry point its `package.json`
 * publishes.
 *
 * @param referencePackage - Package to document.
 * @returns Entry point, tsconfig, output folder and TypeDoc options.
 * @example
 * ```ts
 * createStarlightTypeDocPlugin()[0](referencePluginOptions(REFERENCE_PACKAGES[0]));
 * ```
 */
export function referencePluginOptions(
  referencePackage: ReferencePackage,
): ReferencePluginOptions {
  const packagePath = `${PACKAGES_FROM_SITE}/${referencePackage.directory}`;
  return {
    entryPoints: [`${packagePath}/src/index.ts`],
    tsconfig: `${packagePath}/tsconfig.json`,
    output: `${REFERENCE_OUTPUT}/${referencePackage.name}`,
    typeDoc: referenceTypeDocOptions(),
  };
}

/**
 * Tells whether a documentation page belongs to the generated reference.
 *
 * @param slug - Starlight slug of the page.
 * @returns Whether the page is the index or a symbol page of a package.
 * @example
 * ```ts
 * isReferenceSlug('docs/referencia/enmascara/functions/createredactor'); // true
 * ```
 */
export function isReferenceSlug(slug: string): boolean {
  return REFERENCE_PACKAGES.some(({ name }) => {
    const packageSlug = `${REFERENCE_OUTPUT}/${name}`;
    return slug === packageSlug || slug.startsWith(`${packageSlug}/`);
  });
}
