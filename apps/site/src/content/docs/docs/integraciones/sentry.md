---
title: Sentry
description: enmascara-sentry enmascara todo lo que tu aplicación envía a Sentry.
---

`enmascara-sentry` enmascara todo lo que tu aplicación envía a Sentry: errores, transacciones, spans, logs, métricas, breadcrumbs y el encabezado de cada envelope. Funciona con `@sentry/node` 10 y 11.

```sh
npm install enmascara enmascara-sentry @sentry/node
```

## Uso

Envuelve las opciones de `Sentry.init` con `maskedSentryOptions`:

```ts
import * as Sentry from '@sentry/node';
import { createRedactor } from 'enmascara';
import { maskedSentryOptions } from 'enmascara-sentry';

Sentry.init(
  maskedSentryOptions(createRedactor(), {
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: 1,
  }),
);

Sentry.captureException(new Error('RFC GODE561231GR8 no coincide'));
```

Sentry recibe `RFC [RFC] no coincide`. Con `createRedactor({ strategy: 'hmac', hmacKey })` puedes correlacionar errores sin ver el dato; ver [Incógnito](/docs/estrategias/incognito/).

En [`examples/sentry`](https://github.com/finsther/enmascara/tree/main/examples/sentry) hay un ejemplo que corre en CI e imprime el evento tal como lo enviaría Sentry.

## Qué enmascara

| Lo que sale | Hook | Si el enmascarado falla |
| --- | --- | --- |
| Errores y mensajes | `beforeSend` | Se descarta |
| Transacciones | `beforeSendTransaction` | Se descarta |
| Spans | `beforeSendSpan` | Sale solo con sus tiempos y el nombre `[REDACTED]`, porque Sentry no deja descartar un span |
| Logs | `beforeSendLog` | Se descarta |
| Métricas | `beforeSendMetric` | Se descarta |
| Breadcrumbs | `beforeBreadcrumb` | Se descarta |
| Encabezado `trace` de cada envelope | Integración `EnmascaraTraceHeader` | Se quita la transacción del encabezado |

Dentro de cada uno revisa todo: mensajes, excepciones, variables de los stack frames, `request` (URL, query, cuerpo, headers y cookies), `extra`, `contexts`, `user`, `tags`, nombres y atributos de spans, y atributos de logs y métricas.

## Lo que conviene saber

- **Tus hooks corren primero.** Si defines `beforeSend` u otro hook, Enmascara enmascara lo que devuelve. Si devuelve `null`, el dato se descarta como siempre.
- **No toca el original.** Cada evento se enmascara como copia.
- **Conserva los IDs de Sentry.** `event_id`, `trace_id`, `span_id` y `parent_span_id` se mantienen aunque sus dígitos parezcan una CLABE o una tarjeta, para que Sentry siga uniendo trazas.
- **Con spans en streaming**, lo predeterminado en `@sentry/node` 11, Sentry ignora `beforeSendTransaction`, así que Enmascara no lo define.
- **Los adjuntos no se revisan.** Lo que envíes con `addAttachment` sale tal cual.
