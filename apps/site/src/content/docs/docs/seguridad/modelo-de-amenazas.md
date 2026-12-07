---
title: Modelo de amenazas
description: De qué te protege Enmascara, cómo lo hace y qué test lo demuestra.
---

Cada amenaza tiene un blindaje y un test que lo demuestra; ninguna se da por resuelta sin ese test. Los tests corren en cada cambio del repositorio.

## El paquete `enmascara`

| Amenaza | Cómo ocurriría | Blindaje | Test |
| --- | --- | --- | --- |
| Evasión por Unicode | Dígitos de ancho completo, espacios de ancho cero o guiones ocultan una CLABE | Normalización NFKC y eliminación de caracteres invisibles antes de detectar | Fixtures de evasión por cada tipo |
| ReDoS | Una entrada diseñada hace que una expresión regular tarde segundos | Solo expresiones regulares lineales, revisadas con `recheck` | Fuzzing con entradas de 1 MiB y límite de tiempo |
| Entradas gigantes | Un log de cientos de MB agota la memoria | `maxInputLength`; lo que excede se enmascara completo | Test con una entrada sobre el límite |
| Contaminación de prototipo | Claves como `__proto__` o `constructor` en `redact.object()` | La copia se construye sin prototipo y solo con propiedades propias | Fixtures con claves peligrosas |
| Efectos al recorrer | Getters o proxies que ejecutan código al leerse | Solo se leen propiedades de datos | Test con un getter que lanzaría un error |
| Ciclos y profundidad | Objetos circulares o anidados miles de niveles | Detección de ciclos y `maxDepth` | Test con una estructura circular |
| Fuga por errores | Un mensaje de error incluye el dato que se estaba validando | Los errores nunca incluyen el valor ni la llave | Test que inspecciona cada mensaje de error |
| Llave HMAC débil | Una llave corta permite adivinar una CURP por fuerza bruta | Llave mínima de 32 bytes, revisada al crear el redactor | Test que rechaza llaves cortas |
| Mutación del original | El logger modifica el objeto que el negocio sigue usando | `redact.object()` siempre devuelve una copia | Test que compara el original antes y después |
| Cadena de suministro | Una dependencia o una acción de CI comprometida | Cero dependencias de runtime, acciones fijadas por SHA, sin scripts de instalación y provenance | OpenSSF Scorecard en CI |

## Las integraciones

| Amenaza | Cómo ocurriría | Blindaje | Test |
| --- | --- | --- | --- |
| Mensaje de log sin enmascarar | pino no pasa el mensaje por `formatters.log` | `enmascara-pino` enmascara también el mensaje y los bindings | pino real escribiendo a un stream en memoria |
| Mutación de lo que usa el negocio | El middleware enmascara `req` en sitio, o Sentry modifica el evento original | Las integraciones trabajan sobre copias | Tests que comparan `req` y el evento antes y después |
| Falla abierta | Una excepción al enmascarar deja pasar la línea o el evento | La línea se reemplaza por `[REDACTED]` y el evento de Sentry se descarta | Tests con un redactor que lanza |
| Datos en partes poco obvias | Breadcrumbs, headers, `extra`, `contexts` o variables de frames de Sentry | Los hooks recorren el evento completo | Fixture de evento con un identificador en cada campo |

## Este sitio

| Amenaza | Blindaje | Test |
| --- | --- | --- |
| Lo que pegas en el ring sale de tu navegador | Sin `fetch` ni almacenamiento; la política de seguridad solo permite el mismo origen | Playwright: usar el ring no genera peticiones ni escribe en el navegador |
| XSS desde el ring | El resultado se escribe como texto, nunca como HTML | Test con cargas XSS conocidas |
| Rastreo o scripts de terceros | Solo recursos del mismo origen y sin cookies; tipografías autoalojadas | Playwright recorre cada página y falla ante cualquier petición a otro origen |
| Un ejemplo filtra datos reales | Los ejemplos usan valores sintéticos de `spec/fixtures` | Test que busca identificadores en cada página |

## Lo que no cubre

- Nombres, direcciones, correos y teléfonos: no tienen dígito verificador.
- Una CURP real cuyo dígito no coincida con el algoritmo no oficial. Ver [CURP](/docs/identificadores/curp/).
- Tarjetas Carnet y longitudes de 14 o de 17 a 19 dígitos. Ver [Tarjetas](/docs/identificadores/tarjetas/).
- Adjuntos de Sentry y cuerpos de petición de Express que tú decidas registrar.

¿Encontraste algo que debería estar aquí? [Repórtalo en privado](/docs/seguridad/reportar-una-vulnerabilidad/).
