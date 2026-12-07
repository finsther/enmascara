---
title: Media máscara
description: La estrategia partial deja visibles los últimos caracteres de cada identificador.
---

La media máscara (`'partial'` en la API) reemplaza cada carácter por `*` y deja visibles solo los últimos:

| Tipo | Quedan visibles | Ejemplo |
| --- | --- | --- |
| CLABE | 4 dígitos | `**************6700` |
| CURP | 2 caracteres | `****************00` |
| RFC | 2 caracteres | `***********R8` |
| Tarjeta | 4 dígitos | `************4242` |

```ts
import { createRedactor } from 'enmascara';

const redact = createRedactor({ strategy: 'partial' });

redact.text('SPEI a 002180032240946700'); // → 'SPEI a **************6700'
redact.text('tarjeta 4242 4242 4242 4242'); // → 'tarjeta ************4242'
```

La máscara se aplica sobre el valor sin separadores: una tarjeta escrita con espacios sale como 16 caracteres seguidos. Así, la longitud del resultado no delata cómo estaba escrito el original.

## Cuándo usarla

- Soporte y conciliación, donde alguien necesita reconocer "la cuenta que termina en 6700" sin ver el resto.
- Pantallas internas donde el usuario confirma cuál de sus tarjetas usó.

Los últimos caracteres sí se ven. Si el log sale de tu organización, prefiere la [máscara completa](/docs/estrategias/mascara-completa/).
