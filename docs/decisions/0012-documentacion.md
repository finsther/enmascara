# ADR 0012: Documentación con el diseño

- **Estado:** aceptado
- **Fecha:** 2026-12-07
- **Historia:** Sprint 3, historia 7

## Contexto

La documentación vive en Starlight bajo `/docs/` desde la historia 5, con una sola página. El diseño son los tableros "Docs · Inicio rápido" y "Docs · móvil" del lienzo "Enmascara — Landing". Su texto de ejemplo tiene valores que el paquete no produce: una CURP que no pasa el dígito verificador, `maxInputBytes` en lugar de `maxInputLength` y etiquetas inventadas (`docs/sprint-2.md`).

## Decisiones

1. **Páginas y menú.** El menú lateral sigue el orden del diseño y se define una sola vez en `apps/site/src/docs/sidebar.ts`, que usan `astro.config.ts`, la ruta sobre el título y la paginación:

   | Grupo | Páginas |
   | --- | --- |
   | Primeros pasos | Introducción, Instalación, Inicio rápido |
   | Identificadores | CLABE, CURP, RFC, Tarjetas, y "NSS, INE y teléfonos · próximamente" sin enlace |
   | Estrategias | Máscara completa, Media máscara, Incógnito |
   | Integraciones | pino, Express, Sentry |
   | Seguridad | Modelo de amenazas, Reportar una vulnerabilidad |

   El grupo "Referencia de API" del tablero llega con la historia 8.
2. **Contenido.** Sale de lo que ya está en el repositorio: el README, los README de los paquetes, los ADR 0001 a 0011, los modelos de amenazas de los tres sprints y `SECURITY.md`. Nada se inventa. `[versión mínima de Node.js]` queda visible mientras el issue #28 siga abierto.
3. **La versión del encabezado es la completa** (`v0.1.1`) y sale de `packages/core/package.json`. El tablero muestra `v0.1`.
4. **Los ejemplos se ejecutan.**
   - Cada bloque `ts` con un comentario `// →` corre en CI contra el paquete construido, con la misma herramienta que prueba el README.
   - Toda CLABE, CURP, RFC o tarjeta que el paquete detecte en una página tiene que estar en la lista `valid` de `spec/fixtures`.
   - La tabla de opciones del Inicio rápido tiene exactamente las claves de `RedactorOptions`, leídas con el compilador de TypeScript.
5. **La salida esperada se escribe como comentario y se muestra como la franja del diseño.** Un plugin de remark quita el `// → …` de la línea de código y pone debajo del bloque una línea "→ …". El archivo fuente conserva el comentario que el test ejecuta.
6. **Componentes de Starlight reemplazados** (`components` en la configuración; Starlight no se modifica):
   - `Header`: logo, "docs · v0.1.1", buscador, enlaces "El ring" y "GitHub", y el botón de tema.
   - `ThemeSelect`: un botón con `aria-pressed` que alterna claro y oscuro, en lugar del menú de tres opciones.
   - `PageTitle`: la ruta del grupo sobre el título ("Primeros pasos / Inicio rápido").
   - `Pagination`: anterior y siguiente con el nombre del grupo ("Identificadores: CLABE").
7. **Tema.** Sin preferencia guardada, el tema sigue al sistema. El botón guarda `light` o `dark` en `localStorage['starlight-theme']` solo cuando la persona lo pulsa. Es la única clave que el sitio escribe; el selector de Starlight guardaba una cadena vacía en cada visita.
8. **Atajo de búsqueda.** La pista "/" del diseño no se muestra: axe la marca como falla de WCAG 2.5.3 (ADR 0010). El atajo sigue funcionando y se anuncia con `aria-keyshortcuts`.
9. **Pestañas de instalación.** Son las `Tabs` de Starlight sin `syncKey`, porque `syncKey` guarda la elección en `localStorage`. El botón de copiar es el del resaltador de código.
10. **"Editar esta página en GitHub"** usa `editLink` de Starlight con `https://github.com/finsther/enmascara/edit/main/apps/site/`.

## Consecuencias

- Cambiar el paquete sin actualizar la documentación deja el CI en rojo.
- Los componentes reemplazados pueden romperse con una versión mayor de Starlight. Playwright los cubre en las dos medidas.

### Lo que se midió al construirlo

Pendiente hasta el PR.

## Seguridad

| Amenaza | Blindaje | Test |
| --- | --- | --- |
| Un ejemplo filtra datos reales | Solo valores de `spec/fixtures` | Test que busca identificadores en cada página y exige que estén en los fixtures |
| Persistencia no permitida | Solo `starlight-theme`, y solo al elegir tema; pestañas sin `syncKey` | Playwright revisa el almacenamiento después de usar el tema y las pestañas |
| Rastreo o scripts de terceros | Pagefind local; enlaces externos solo a GitHub | Playwright: cero peticiones a otros orígenes en cada página |
| Scripts inyectados | CSP solo con hashes revisados | Test de la lista de hashes y Playwright sin `securitypolicyviolation` |
