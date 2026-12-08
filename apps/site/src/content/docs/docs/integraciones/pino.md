---
title: pino
description: enmascara-pino crea un logger de pino que enmascara cada línea antes de escribirla.
---

`enmascara-pino` crea un logger de [pino](https://getpino.io) que enmascara CLABE, CURP, RFC y tarjetas antes de escribir cada línea. Funciona con pino 9 y 10.

```sh
npm install enmascara enmascara-pino pino
```

## Uso

Pásale a `createMaskedLogger` tu redactor, la función `pino` y tus opciones de siempre:

```ts
import { createRedactor } from 'enmascara';
import { createMaskedLogger } from 'enmascara-pino';
import { pino } from 'pino';

const logger = createMaskedLogger(createRedactor(), pino, { level: 'info' });

logger
  .child({ curp: 'GODE561231HDFRRN00' })
  .info('SPEI a %s', '002180032240946700');
```

La línea sale con `"curp":"[CURP]"` y `"msg":"SPEI a [CLABE]"`. El redactor acepta las opciones de siempre, por ejemplo `createRedactor({ strategy: 'partial' })` para dejar visibles los últimos dígitos.

En [`examples/pino`](https://github.com/finsther/enmascara/tree/main/examples/pino) hay un ejemplo que corre en CI con un logger hijo, un objeto, un mensaje con argumentos y un error.

## Qué enmascara

- El objeto que registras, incluidas sus claves.
- El mensaje, después de interpolar sus argumentos (`%s`, `%d`, `%o`).
- Los errores, con su mensaje y su stack.
- Los mixins.
- Los bindings del logger, de sus hijos y de los descendientes de estos.

## Lo que conviene saber

- **Tus formatters, serializers y `redact` corren primero.** Enmascara trabaja sobre lo que producen.
- **No toca tus opciones.** Las que pasas no se modifican.
- **Pino lo pones tú.** El paquete recibe la función `pino` como parámetro y nunca la carga por su cuenta.
- **Falla cerrada.** Si el enmascarado falla, el mensaje se escribe como `[REDACTED]` y el objeto o los bindings como `{ enmascara: '[REDACTED]' }`.
