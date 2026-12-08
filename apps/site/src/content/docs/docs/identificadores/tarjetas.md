---
title: Tarjetas
description: Qué redes de tarjeta detecta Enmascara, cómo las valida y cuáles quedan fuera.
---

Enmascara detecta números de tarjeta de 15 y 16 dígitos, juntos o separados por espacios o guiones.

## Cómo se valida

Una tarjeta solo se enmascara si:

1. Su prefijo y su longitud corresponden a una red del catálogo.
2. Pasa el algoritmo de Luhn.

| Red | Prefijos | Longitud |
| --- | --- | --- |
| Visa | 4 | 16 |
| Mastercard | 2221 a 2720 y 51 a 55 | 16 |
| American Express | 34 y 37 | 15 |
| Discover, Diners Club International y PULSE | 300 a 305, 3095, 36, 38, 39, 6011 y 644 a 658 | 16 |
| JCB | 3528 a 3589, y otros rangos que Discover asigna a JCB | 16 |
| UnionPay | 62 y 8100 a 8171 | 16 |

```ts
import { createRedactor } from 'enmascara';

const redact = createRedactor();

redact.text('tarjeta 4242 4242 4242 4242'); // → 'tarjeta [CARD]'
redact.text('amex 378282246310005'); // → 'amex [CARD]'
redact.text('pedido 4242424242424241'); // → 'pedido 4242424242424241'
```

El último número no pasa el algoritmo de Luhn.

## Lo que queda fuera

- **Carnet:** ninguna fuente oficial publica sus rangos, así que no se detecta.
- **Maestro, Elo, RuPay, Mir y BC Card:** no se encontró una publicación oficial de su red.
- **Longitudes de 14 dígitos y de 17 a 19 dígitos:** el patrón actual solo detecta 15 y 16.

El [ADR 0003](https://github.com/finsther/enmascara/blob/main/docs/decisions/0003-redes-de-tarjeta.md) lista la fuente de cada red.

## Media máscara

Con la [media máscara](/docs/estrategias/media-mascara/), una tarjeta deja visibles sus últimos 4 dígitos, sobre el número sin separadores:

```ts
import { createRedactor } from 'enmascara';

const redact = createRedactor({ strategy: 'partial' });

redact.text('tarjeta 4242 4242 4242 4242'); // → 'tarjeta ************4242'
```
