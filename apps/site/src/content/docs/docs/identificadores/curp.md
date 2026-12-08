---
title: CURP
description: Cómo detecta y enmascara Enmascara la Clave Única de Registro de Población, y el estado de su dígito verificador.
---

La CURP tiene 18 caracteres: cuatro letras del nombre, la fecha de nacimiento, el sexo, la entidad de nacimiento, tres consonantes internas, un carácter que distingue homónimos y un dígito verificador.

## Cómo se valida

Enmascara solo la marca como CURP si:

1. Cumple la estructura de 18 caracteres.
2. Su fecha existe: un 31 de febrero no pasa.
3. Su entidad de nacimiento está en el catálogo.
4. Su dígito verificador coincide con el algoritmo descrito abajo.

```ts
import { createRedactor } from 'enmascara';

const redact = createRedactor();

redact.text('curp=GODE561231HDFRRN00'); // → 'curp=[CURP]'
redact.text('curp gode561231hdfrrn00'); // → 'curp [CURP]'
redact.text('curp=GODE561231HDFRRN01'); // → 'curp=GODE561231HDFRRN01'
```

Las mayúsculas y minúsculas no importan. La última CURP no pasa el dígito verificador.

## El dígito verificador no tiene fuente oficial

Ni el Instructivo Normativo de la CURP ni las reglas de asignación publican el algoritmo del dígito verificador. Enmascara usa el que circula en fuentes no oficiales:

- Valores de 0 a 9, de A a N, Ñ y de O a Z, que van de 0 a 36.
- Pesos de 18 a 2 sobre los primeros 17 caracteres.
- Dígito = (10 − suma módulo 10) módulo 10.

El algoritmo se verificó con 3 CURP reales, fuera del repositorio, y las 3 coincidieron. Es evidencia a favor, pero la muestra es pequeña. Si el algoritmo estuviera mal, una CURP real con otro dígito no se enmascararía. El [ADR 0002](https://github.com/finsther/enmascara/blob/main/docs/decisions/0002-digito-verificador-curp-no-verificado.md) explica cómo se eligió y cómo ayudar a verificarlo sin compartir CURP reales.

## Media máscara

Con la [media máscara](/docs/estrategias/media-mascara/), una CURP deja visibles sus últimos 2 caracteres:

```ts
import { createRedactor } from 'enmascara';

const redact = createRedactor({ strategy: 'partial' });

redact.text('curp=GODE561231HDFRRN00'); // → 'curp=****************00'
```
