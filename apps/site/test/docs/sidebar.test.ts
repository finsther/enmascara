import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REFERENCE_PACKAGES } from '../../src/docs/reference.ts';
import {
  DOCS_GROUPS,
  groupLabelOf,
  paginationLabel,
  slugOfHref,
  starlightSidebar,
} from '../../src/docs/sidebar.ts';

const CONTENT_DIRECTORY = resolve(
  import.meta.dirname,
  '../../src/content/docs',
);
const PAGE_EXTENSIONS = ['.md', '.mdx'];
const GENERATED_REFERENCE = 'docs/referencia/';

function contentSlugs(): readonly string[] {
  return readdirSync(CONTENT_DIRECTORY, { recursive: true, encoding: 'utf8' })
    .filter((path) =>
      PAGE_EXTENSIONS.some((extension) => path.endsWith(extension)),
    )
    .map((path) => path.replace(/\.mdx?$/, '').replace(/\/index$/, ''))
    .sort();
}

function hasContentFile(slug: string): boolean {
  return PAGE_EXTENSIONS.some(
    (extension) =>
      existsSync(join(CONTENT_DIRECTORY, `${slug}${extension}`)) ||
      existsSync(join(CONTENT_DIRECTORY, slug, `index${extension}`)),
  );
}

describe('DOCS_GROUPS', () => {
  it('lists the groups and pages in the order of the design', () => {
    expect(
      DOCS_GROUPS.map(({ label, pages }) => ({
        label,
        pages: pages.map((page) => page.label),
      })),
    ).toEqual([
      {
        label: 'Primeros pasos',
        pages: ['Introducción', 'Instalación', 'Inicio rápido'],
      },
      {
        label: 'Identificadores',
        pages: ['CLABE', 'CURP', 'RFC', 'Tarjetas'],
      },
      {
        label: 'Estrategias',
        pages: ['Máscara completa', 'Media máscara', 'Incógnito'],
      },
      { label: 'Integraciones', pages: ['pino', 'Express', 'Sentry'] },
      {
        label: 'Seguridad',
        pages: ['Modelo de amenazas', 'Reportar una vulnerabilidad'],
      },
      {
        label: 'Referencia de API',
        pages: [
          'enmascara',
          'enmascara-pino',
          'enmascara-express',
          'enmascara-sentry',
        ],
      },
    ]);
  });

  it('announces the upcoming identifiers without a page', () => {
    expect(DOCS_GROUPS.map(({ upcoming }) => upcoming)).toEqual([
      undefined,
      'NSS, INE y teléfonos · próximamente',
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it('has a content file for every written page and a page for every one', () => {
    const slugs = DOCS_GROUPS.flatMap(({ pages }) =>
      pages.map(({ slug }) => slug),
    ).filter((slug) => !slug.startsWith(GENERATED_REFERENCE));

    expect(slugs.filter((slug) => !hasContentFile(slug))).toEqual([]);
    expect(
      contentSlugs().filter((slug) => !slug.startsWith(GENERATED_REFERENCE)),
    ).toEqual([...slugs].sort());
  });

  it('links each package of the generated reference to its index', () => {
    const reference = DOCS_GROUPS.find(
      ({ label }) => label === 'Referencia de API',
    );

    expect(reference?.pages.map(({ slug }) => slug)).toEqual(
      REFERENCE_PACKAGES.map(({ name }) => `${GENERATED_REFERENCE}${name}`),
    );
  });
});

describe('starlightSidebar', () => {
  it('gives Starlight the same groups and order', () => {
    const [first] = starlightSidebar();

    expect(first).toEqual({
      label: 'Primeros pasos',
      items: [
        { label: 'Introducción', slug: 'docs' },
        { label: 'Instalación', slug: 'docs/instalacion' },
        { label: 'Inicio rápido', slug: 'docs/inicio-rapido' },
      ],
    });
    expect(starlightSidebar()).toHaveLength(DOCS_GROUPS.length);
  });
});

describe('groupLabelOf', () => {
  it('names the group of a page', () => {
    expect(groupLabelOf('docs/inicio-rapido')).toBe('Primeros pasos');
    expect(groupLabelOf('docs/identificadores/clabe')).toBe('Identificadores');
  });

  it('names the reference group for every generated page of a package', () => {
    expect(
      groupLabelOf('docs/referencia/enmascara/functions/createredactor'),
    ).toBe('Referencia de API');
  });

  it('gives an empty label to a page outside the menu', () => {
    expect(groupLabelOf('docs/otra')).toBe('');
  });
});

describe('slugOfHref', () => {
  it('turns a page address into its slug', () => {
    expect(slugOfHref('/docs/identificadores/clabe/')).toBe(
      'docs/identificadores/clabe',
    );
    expect(slugOfHref('/docs/')).toBe('docs');
  });
});

describe('paginationLabel', () => {
  it('names only the page when the link stays in the same group', () => {
    expect(
      paginationLabel('docs/inicio-rapido', {
        href: '/docs/instalacion/',
        label: 'Instalación',
      }),
    ).toBe('Instalación');
  });

  it('names the reference group when the security pages lead to it', () => {
    expect(
      paginationLabel('docs/seguridad/reportar-una-vulnerabilidad', {
        href: '/docs/referencia/enmascara/',
        label: 'enmascara',
      }),
    ).toBe('Referencia de API: enmascara');
  });

  it('adds the group when the link goes to another group', () => {
    expect(
      paginationLabel('docs/inicio-rapido', {
        href: '/docs/identificadores/clabe/',
        label: 'CLABE',
      }),
    ).toBe('Identificadores: CLABE');
  });
});
