---
title: Máscara completa
description: La estrategia redact reemplaza cada identificador por su tipo entre corchetes.
---

La máscara completa (`'redact'` en la API) reemplaza cada identificador por su tipo entre corchetes. Es la estrategia por omisión y la que menos revela: no queda ningún carácter del valor original.

```ts
import { createRedactor } from 'enmascara';

const redact = createRedactor();

redact.text('SPEI a 002180032240946700'); // → 'SPEI a [CLABE]'
redact.text('curp=GODE561231HDFRRN00 rfc=GODE561231GR8'); // → 'curp=[CURP] rfc=[RFC]'
redact.text('tarjeta 4242 4242 4242 4242'); // → 'tarjeta [CARD]'
```

| Tipo | Se escribe |
| --- | --- |
| CLABE | `[CLABE]` |
| CURP | `[CURP]` |
| RFC | `[RFC]` |
| Tarjeta | `[CARD]` |

## Cuándo usarla

- Logs que leen muchas personas o que se envían a servicios externos.
- Cuando no necesitas distinguir un valor de otro.

Si necesitas reconocer la cuenta sin verla completa, usa la [media máscara](/docs/estrategias/media-mascara/). Si necesitas saber que dos eventos hablan del mismo dato, usa [incógnito](/docs/estrategias/incognito/).

## Combinar estrategias

Cada tipo puede usar su propia estrategia; `default` aplica a los demás:

```ts
import { createRedactor } from 'enmascara';

const redact = createRedactor({
  strategy: { default: 'redact', clabe: 'partial' },
});

redact.text('clabe=002180032240946700 rfc=GODE561231GR8'); // → 'clabe=**************6700 rfc=[RFC]'
```
