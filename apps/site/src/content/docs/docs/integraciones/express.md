---
title: Express
description: enmascara-express enmascara lo que pino-http y morgan escriben de cada petición de Express.
---

`enmascara-express` enmascara lo que [pino-http](https://github.com/pinojs/pino-http) y [morgan](https://github.com/expressjs/morgan) escriben de cada petición de Express: la URL con su ruta y su query, los params, los headers y los errores. Funciona con Express 4 y 5, pino-http 11 y morgan 1.

```sh
npm install enmascara enmascara-express
```

Instala además el logger que uses: `pino-http` o `morgan`.

## Con pino-http

Envuelve las opciones de `pinoHttp` con `maskedPinoHttpOptions`:

```ts
import express from 'express';
import { createRedactor } from 'enmascara';
import { maskedPinoHttpOptions } from 'enmascara-express';
import { pinoHttp } from 'pino-http';

const app = express();
app.use(pinoHttp(maskedPinoHttpOptions(createRedactor(), { level: 'info' })));
```

Una petición a `/api/cuentas/002180032240946700?curp=GODE561231HDFRRN00` se registra con `"url":"/api/cuentas/[CLABE]?curp=[CURP]"`, `"query":{"curp":"[CURP]"}` y, en la línea de respuesta, `"params":{"clabe":"[CLABE]"}`.

## Con morgan

Pasa a `morgan` el formato que devuelve `maskedMorganFormat`. Acepta el nombre de un formato predefinido, una cadena de formato o una función:

```ts
import express from 'express';
import morgan from 'morgan';
import { createRedactor } from 'enmascara';
import { maskedMorganFormat } from 'enmascara-express';

const app = express();
app.use(morgan(maskedMorganFormat(createRedactor(), morgan, 'combined')));
```

La línea sale como `"GET /api/cuentas/[CLABE]?curp=[CURP] HTTP/1.1" 200 …`.

## Con otro logger

`maskedRequestView` devuelve una copia enmascarada de la petición para que la escriba el logger que prefieras. Llámala cuando escribas la línea: Express llena `req.params` solo cuando una ruta coincide.

```ts
import { createRedactor } from 'enmascara';
import { maskedRequestView } from 'enmascara-express';

const view = maskedRequestView(createRedactor(), request);
```

En [`examples/express`](https://github.com/finsther/enmascara/tree/main/examples/express) hay un ejemplo que corre en CI con pino-http y morgan.

## Qué enmascara

- La URL, con su ruta y su query, tal como la envió el cliente (`originalUrl`).
- La query, los params de la ruta y los headers.
- Los errores que registra pino-http, con su mensaje y su stack.
- Lo que devuelven tus serializers de pino-http y los tokens que registraste en morgan.
- Los headers de credenciales: `authorization`, `proxy-authorization`, `cookie` y `set-cookie` salen como `[REDACTED]`, porque Enmascara no reconoce tokens ni sesiones.

## Lo que conviene saber

- **El cuerpo no se registra.** Un cuerpo puede llevar nombres, correos o domicilios, que Enmascara no detecta. Si decides registrarlo, usa `maskedRequestView(...).body`.
- **Los params llegan en la línea de respuesta.** pino-http serializa la petición al entrar, antes de que una ruta coincida.
- **No toca `req` ni `res`.** Todo se calcula sobre copias cuando el logger escribe.
- **Tus funciones corren primero.** Los serializers y los objetos personalizados de pino-http, y tus formatos de morgan, corren antes del enmascarado.
- **Falla cerrada.** Si el enmascarado falla, la petición, la respuesta, el error o los params se escriben como `{ enmascara: '[REDACTED]' }`, y la línea de morgan como `[REDACTED]`.
