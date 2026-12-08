# ADR 0013: Referencia de API generada

- **Estado:** aceptado
- **Fecha:** 2026-12-08
- **Historia:** Sprint 3, historia 8

## Contexto

La referencia de API documenta cada símbolo que exportan `enmascara`, `enmascara-pino`, `enmascara-express` y `enmascara-sentry`. Tiene que salir de los TSDoc del código para no desfasarse. El plan del sprint marcaba como riesgo que la integración de TypeDoc con Starlight no soportara Astro 7.

## Lo que midió el spike

`starlight-typedoc` 0.23.3, con TypeDoc 0.28.20 y `typedoc-plugin-markdown` 4.14.1, generó las 22 páginas de los cuatro paquetes con Astro 7.4.13 y Starlight 0.43.1 en el primer intento. Sus dependencias pares piden Astro 6 o posterior y Starlight 0.39 o posterior. No hizo falta la alternativa de generar Markdown aparte. El build pasó, pero solo porque `starlight-typedoc` no corre la validación de TypeDoc; al correrla aparecieron 34 problemas (ver Lo que se midió).

## Decisiones

1. **Una instancia de `starlight-typedoc` por paquete.**
   - Cada una parte solo del `src/index.ts` del paquete, que es lo que publica su `package.json`, y usa el `tsconfig.json` del paquete. Así resuelve pino, Express y Sentry con las versiones del paquete.
   - Las páginas se generan en el build, en `apps/site/src/content/docs/docs/referencia/<paquete>/`, y no se versionan.
   - La configuración vive en `apps/site/src/docs/reference.ts`.
2. **El build falla si un export no tiene documentación.**
   - `starlight-typedoc` convierte y genera, pero nunca corre la validación de TypeDoc. Por eso el build del sitio corre primero `scripts/check-reference.ts`, que valida los cuatro paquetes con `notDocumented`, `notExported` e `invalidLink` y sale con error si encuentra algo.
   - La misma función (`referenceProblems`) se prueba sobre tres paquetes de prueba: uno sin TSDoc, uno que menciona un tipo no exportado y uno con un `{@link}` roto. Un cuarto, documentado, debe pasar.
   - `treatWarningsAsErrors` sigue activo en `starlight-typedoc`, para que una advertencia de TypeDoc al generar también detenga el build.
3. **Los ejemplos se compilan, no se ejecutan.**
   - Un test toma cada bloque `ts` de la sección "Example" de las páginas generadas y lo compila con TypeScript, como si estuviera en el directorio de su paquete.
   - Si el ejemplo no importa nada, recibe un `import` de todos los exports de su paquete.
   - Varios ejemplos levantan Express, pino o Sentry de verdad. Lo que el paquete produce ya se prueba en la documentación y en `examples/`.
4. **Solo símbolos públicos.** Un test compara los símbolos de las páginas generadas de cada paquete con los exports de su `index.ts`, leídos con el compilador de TypeScript.
5. **En inglés, tal cual.** La referencia muestra los TSDoc en inglés. La entrada del grupo lo dice en español. Traducirlos duplicaría cada comentario y lo desfasaría del código.
6. **Menú.** Un grupo "Referencia de API" con una entrada por paquete, al final del menú. El diseño enlista cuatro entradas del núcleo (`createRedactor()`, `redact.text()`, `redact.object()` y `redact.findings()`); esas están en la página de `enmascara`. Las páginas de cada símbolo muestran la ruta "Referencia de API / paquete".
7. **Índice y fuentes.**
   - El índice de cada paquete queda en `/docs/referencia/<paquete>/` (`entryFileName: 'index'`).
   - Los enlaces "Defined in" apuntan a `main` (`gitRevision: 'main'`), no al commit local de quien construye.
8. **El Inicio rápido enlaza a la referencia** de `RedactorOptions` en lugar de repetir la tabla de opciones (`docs/sprint-3.md`, historia 8).

## Consecuencias

- Un export nuevo sin TSDoc, o un enlace `{@link}` roto, deja el build en rojo.
- La referencia agrega 22 páginas al build. Playwright recorre todas las páginas construidas de `/docs/`, así que cada una pasa axe, la CSP y la regla de cero peticiones externas.

### Lo que se midió al construirlo

- **La validación encontró 34 problemas reales** que el build ocultaba:
  - 9 en `enmascara`: `Finding` y sus campos, `Confidence`, `StrategyName`, `InvalidConfigurationError.name` y la estrategia `default`.
  - 14 en `enmascara-express`: los campos de `ViewableRequest` y `MaskedRequestFields`, y `RedactedRequestView`, que apuntaba a un tipo interno.
  - 11 en `enmascara-sentry`: los campos de `MaskedSentryOptions`, tipados con alias internos.
  - Se corrigieron en los paquetes, cada uno con su `test:` antes del `fix:` y un changeset de parche. Solo cambian TSDoc y tipos; el comportamiento es el mismo.
- **Un ejemplo no compilaba:** el de `maskedSentryOptions` usaba `process.env.SENTRY_DSN`, que el `tsconfig` estricto rechaza (`noPropertyAccessFromIndexSignature`).
- **Mutación:** en el sandbox de Stryker el código de los paquetes está instrumentado y TypeDoc reporta problemas sobre ese código. La validación de los paquetes reales vive en `reference-packages.test.ts`, fuera de la mutación. Los módulos de `src/docs` quedan sin sobrevivientes.
- **Títulos:** Anton en mayúsculas deformaba los nombres de símbolo (`CREATEREDACTOR`). Las páginas de la referencia usan la fuente de código y conservan mayúsculas y minúsculas.
- **CSP:** las páginas generadas solo agregan atributos `style` de colores de resaltado y de profundidad de lista, ningún script.
- **Resultados en local:** 40 páginas construidas (22 de la referencia), 242 tests de Vitest del sitio, 335 de Playwright a 390 y 1440 px, y Lighthouse de 100 en la página de `createRedactor` en móvil y escritorio.

## Seguridad

| Amenaza | Blindaje | Test |
| --- | --- | --- |
| La referencia incluye código interno | TypeDoc parte solo de `src/index.ts` de cada paquete | Los símbolos generados son exactamente los exports |
| Un ejemplo de la referencia filtra datos reales | Los TSDoc usan valores de `spec/fixtures` | El test de identificadores recorre también las páginas generadas |
| Rastreo o scripts de terceros | Las páginas generadas son Markdown servido por Starlight | Playwright en cada página construida |
