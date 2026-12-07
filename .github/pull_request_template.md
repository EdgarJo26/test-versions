## Resumen

<!-- Describe brevemente qué cambia este PR y por qué. Esta descripción también ayuda al evaluador automático de versión (M.F.H). -->

## Tipo de cambio (`M.F.H`)

- [ ] **Feature (`version:minor`)** — Nueva funcionalidad o cambio funcional retrocompatible
- [ ] **Hotfix (`version:patch`)** — Corrección de bug, ajuste visual o mejora menor
- [ ] **Sin impacto (`version:none`)** — Solo docs, tests, CI o formato
- [ ] **Breaking Change (`version:major`)** — Cambio incompatible Back ↔ Front *(requiere asignar la etiqueta `version:major` manualmente)*

## Impacto en contrato Back ↔ Front

- [ ] No afecta endpoints, payloads ni compatibilidad entre Backend y Frontend
- [ ] Modifica o depende de cambios en el contrato API *(explica abajo qué requiere coordinación)*

## Checklist

- [ ] No modifiqué manualmente el campo `"version"` en `package.json` (lo gestiona el workflow al hacer merge a `main`)
- [ ] Revisé que el título del PR describe claramente el cambio (recomendado: `feat:`, `fix:`, `docs:`, etc.)
