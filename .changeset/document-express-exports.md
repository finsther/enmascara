---
"enmascara-express": patch
---

Document every field of `ViewableRequest`, `MaskedRequestFields` and `RedactedRequestView`. `RedactedRequestView` now spells out its shape, `{ enmascara: '[REDACTED]' }`, instead of naming an internal type. Only the types and their TSDoc change.
