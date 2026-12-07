---
title: Incógnito
description: La estrategia hmac reemplaza cada identificador por una etiqueta estable, para correlacionar eventos sin ver el dato.
---

Incógnito (`'hmac'` en la API) reemplaza cada identificador por su tipo y una etiqueta corta: misma máscara, mismo luchador. El mismo valor da siempre la misma etiqueta con tu llave, así que puedes saber que dos errores hablan de la misma CURP sin ver la CURP.

```ts
import { createRedactor } from 'enmascara';

const redact = createRedactor({
  strategy: 'hmac',
  hmacKey: process.env.ENMASCARA_HMAC_KEY,
});

redact.text('curp=GODE561231HDFRRN00'); // → 'curp=[CURP:c14e61]'
redact.text('otra vez GODE561231HDFRRN00'); // → 'otra vez [CURP:c14e61]'
redact.text('clabe 002-180-03224094670-0'); // → 'clabe [CLABE:de55d5]'
```

La etiqueta sale de HMAC-SHA256 con tu llave, sobre el valor normalizado: una CLABE con o sin guiones da la misma etiqueta. Las etiquetas de este ejemplo son las de la llave de prueba de la spec; con tu llave verás otras.

## La llave

- Tiene que tener **al menos 32 bytes**. Una CURP tiene estructura predecible: con una llave corta, la etiqueta se puede revertir probando combinaciones.
- Genera una con `openssl rand -hex 32` y guárdala como secreto, nunca en el código.
- Puede ser texto (sus bytes en UTF-8) o un `Uint8Array`.
- Si la cambias, cambian todas las etiquetas.

Una llave corta o ausente lanza `InvalidConfigurationError` al crear el redactor. El mensaje nunca repite la llave:

```ts
import { createRedactor, InvalidConfigurationError } from 'enmascara';

try {
  createRedactor({ strategy: 'hmac', hmacKey: 'demasiado corta' });
} catch (error) {
  error instanceof InvalidConfigurationError; // → true
}
```

## En el ring

[El ring](/ring) usa una llave de demostración pública para que pruebes incógnito. No sirve para producción: en tu aplicación usa la tuya.
