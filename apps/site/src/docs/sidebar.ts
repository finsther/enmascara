import { REFERENCE_PACKAGES } from './reference.ts';

/** One page of the documentation menu. */
export interface DocsPage {
  /** Name shown in the menu. */
  readonly label: string;
  /** Starlight slug of the page, such as `docs/inicio-rapido`. */
  readonly slug: string;
}

/** One group of the documentation menu. */
export interface DocsGroup {
  /** Name shown above the pages of the group. */
  readonly label: string;
  /** Pages of the group, in menu order. */
  readonly pages: readonly DocsPage[];
  /** Text shown after the pages for something that has no page yet. */
  readonly upcoming?: string;
  /** Whether the pages below each page's address also belong to the group. */
  readonly includesNestedPages?: boolean;
}

/** A group as Starlight's `sidebar` option expects it. */
export interface StarlightSidebarGroup {
  readonly label: string;
  readonly items: readonly DocsPage[];
}

/**
 * The documentation menu, in the order of the design. Starlight's sidebar,
 * the trail above each title and the previous and next links all read it.
 *
 * @example
 * ```ts
 * DOCS_GROUPS[0]?.label; // 'Primeros pasos'
 * ```
 */
export const DOCS_GROUPS: readonly DocsGroup[] = [
  {
    label: 'Primeros pasos',
    pages: [
      { label: 'Introducción', slug: 'docs' },
      { label: 'Instalación', slug: 'docs/instalacion' },
      { label: 'Inicio rápido', slug: 'docs/inicio-rapido' },
    ],
  },
  {
    label: 'Identificadores',
    pages: [
      { label: 'CLABE', slug: 'docs/identificadores/clabe' },
      { label: 'CURP', slug: 'docs/identificadores/curp' },
      { label: 'RFC', slug: 'docs/identificadores/rfc' },
      { label: 'Tarjetas', slug: 'docs/identificadores/tarjetas' },
    ],
    upcoming: 'NSS, INE y teléfonos · próximamente',
  },
  {
    label: 'Estrategias',
    pages: [
      { label: 'Máscara completa', slug: 'docs/estrategias/mascara-completa' },
      { label: 'Media máscara', slug: 'docs/estrategias/media-mascara' },
      { label: 'Incógnito', slug: 'docs/estrategias/incognito' },
    ],
  },
  {
    label: 'Integraciones',
    pages: [
      { label: 'pino', slug: 'docs/integraciones/pino' },
      { label: 'Express', slug: 'docs/integraciones/express' },
      { label: 'Sentry', slug: 'docs/integraciones/sentry' },
    ],
  },
  {
    label: 'Seguridad',
    pages: [
      {
        label: 'Modelo de amenazas',
        slug: 'docs/seguridad/modelo-de-amenazas',
      },
      {
        label: 'Reportar una vulnerabilidad',
        slug: 'docs/seguridad/reportar-una-vulnerabilidad',
      },
    ],
  },
  {
    label: 'Referencia de API',
    pages: REFERENCE_PACKAGES.map(({ name }) => ({
      label: name,
      slug: `docs/referencia/${name}`,
    })),
    includesNestedPages: true,
  },
];

/**
 * Builds Starlight's `sidebar` option from {@link DOCS_GROUPS}, so the
 * order of the previous and next links follows the menu.
 *
 * @returns One Starlight group per documentation group.
 * @example
 * ```ts
 * starlight({ sidebar: [...starlightSidebar()] });
 * ```
 */
export function starlightSidebar(): readonly StarlightSidebarGroup[] {
  return DOCS_GROUPS.map(({ label, pages }) => ({
    label,
    items: pages.map((page) => ({ label: page.label, slug: page.slug })),
  }));
}

function belongsTo(group: DocsGroup, slug: string): boolean {
  return group.pages.some(
    (page) =>
      page.slug === slug ||
      (group.includesNestedPages === true && slug.startsWith(`${page.slug}/`)),
  );
}

/**
 * Names the group a page belongs to.
 *
 * @param slug - Starlight slug of the page.
 * @returns The group's name, or an empty string for a page outside the menu.
 * @example
 * ```ts
 * groupLabelOf('docs/identificadores/clabe'); // 'Identificadores'
 * ```
 */
export function groupLabelOf(slug: string): string {
  return DOCS_GROUPS.find((group) => belongsTo(group, slug))?.label ?? '';
}

/**
 * Turns the address of a documentation page into its Starlight slug.
 *
 * @param href - Address such as `/docs/instalacion/`.
 * @returns The slug, such as `docs/instalacion`.
 * @example
 * ```ts
 * slugOfHref('/docs/'); // 'docs'
 * ```
 */
export function slugOfHref(href: string): string {
  return href
    .split('/')
    .filter((segment) => segment !== '')
    .join('/');
}

/** A previous or next link, as Starlight gives it. */
export interface PaginationLink {
  readonly href: string;
  readonly label: string;
}

/**
 * Names a previous or next link: the page alone inside the same group, and
 * the group before the page when the link leaves it.
 *
 * @param currentSlug - Slug of the page that shows the link.
 * @param link - The link to name.
 * @returns The text of the link.
 * @example
 * ```ts
 * paginationLabel('docs/inicio-rapido', { href: '/docs/identificadores/clabe/', label: 'CLABE' });
 * // 'Identificadores: CLABE'
 * ```
 */
export function paginationLabel(
  currentSlug: string,
  link: PaginationLink,
): string {
  const linkGroup = groupLabelOf(slugOfHref(link.href));
  return linkGroup === groupLabelOf(currentSlug)
    ? link.label
    : `${linkGroup}: ${link.label}`;
}
