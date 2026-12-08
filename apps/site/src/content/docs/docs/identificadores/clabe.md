---
title: CLABE
description: Cómo detecta y enmascara Enmascara la Clave Bancaria Estandarizada de 18 dígitos.
---

La CLABE es la cuenta interbancaria de 18 dígitos que se usa para transferencias SPEI. Los primeros 3 dígitos son el banco, los 3 siguientes la plaza, los 11 siguientes la cuenta y el último es el dígito verificador.

## Cómo se valida

Enmascara solo la marca como CLABE si:

1. Tiene 18 dígitos, juntos o separados por espacios o guiones.
2. Su código de banco está en el catálogo de Banxico.
3. Su dígito verificador coincide con el algoritmo de pesos 3, 7 y 1 de la Circular 12/2018 de Banxico.

```ts
import { createRedactor } from 'enmascara';

const redact = createRedactor();

redact.text('SPEI a 002180032240946700'); // → 'SPEI a [CLABE]'
redact.text('cuenta 002-180-03224094670-0'); // → 'cuenta [CLABE]'
redact.text('folio 002180032240946701'); // → 'folio 002180032240946701'
```

El último número no pasa el dígito verificador, así que se queda como está.

## Media máscara

Con la [media máscara](/docs/estrategias/media-mascara/), una CLABE deja visibles sus últimos 4 dígitos, sobre el valor sin separadores:

```ts
import { createRedactor } from 'enmascara';

const redact = createRedactor({ strategy: 'partial' });

redact.text('cuenta 002-180-03224094670-0'); // → 'cuenta **************6700'
```

## Fuentes

- La regla de detección vive en [`spec/identifiers.yaml`](https://github.com/finsther/enmascara/blob/main/spec/identifiers.yaml).
- El catálogo de bancos sale de Banxico y se genera en el paquete desde [`spec/banks.yaml`](https://github.com/finsther/enmascara/blob/main/spec/banks.yaml).
