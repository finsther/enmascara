---
title: RFC
description: Cómo detecta y enmascara Enmascara el Registro Federal de Contribuyentes de personas físicas y morales.
---

El RFC tiene 13 caracteres para personas físicas y 12 para personas morales: las letras del nombre o la razón social, la fecha, una homoclave de dos caracteres y un dígito verificador.

## Cómo se valida

Enmascara solo lo marca como RFC si:

1. Cumple la estructura de persona física o moral.
2. Su fecha existe.
3. Su dígito verificador coincide con el algoritmo del SAT.
4. No es uno de los RFC genéricos del SAT.

```ts
import { createRedactor } from 'enmascara';

const redact = createRedactor();

redact.text('rfc=GODE561231GR8'); // → 'rfc=[RFC]'
redact.text('emisor COR391215F4A'); // → 'emisor [RFC]'
redact.text('rfc=GODE561231GR9'); // → 'rfc=GODE561231GR9'
```

El último RFC no pasa el dígito verificador.

## RFC genéricos

`XAXX010101000` (público en general) y `XEXX010101000` (residentes en el extranjero) son RFC genéricos que el SAT asigna a muchas personas. No identifican a nadie, así que no se enmascaran:

```ts
import { createRedactor } from 'enmascara';

const redact = createRedactor();

redact.text('receptor XAXX010101000'); // → 'receptor XAXX010101000'
```

## Media máscara

Con la [media máscara](/docs/estrategias/media-mascara/), un RFC deja visibles sus últimos 2 caracteres:

```ts
import { createRedactor } from 'enmascara';

const redact = createRedactor({ strategy: 'partial' });

redact.text('rfc=GODE561231GR8'); // → 'rfc=***********R8'
```
