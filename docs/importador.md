# Importador IA — activación local

La pantalla `/admin/importador` solo se registra cuando el frontend se compila
con `VITE_IMPORTADOR_ENABLED=true`. Por defecto está desactivada y en Render no
debe configurarse.

## Local

Crear `frontend/.env.local` (ignorado por Git):

```env
VITE_IMPORTADOR_ENABLED=true
```

Iniciar el frontend:

```bash
npm run dev
```

Con el flag activo:

- Aparece “Importador IA” en el menú de ADMIN.
- Existen las rutas `/admin/importador` y `/admin/importador/:id`.

## Producción

No definir `VITE_IMPORTADOR_ENABLED` en Render.

Con el build de producción sin la variable:

- Las rutas del importador no se registran.
- El enlace no aparece en el menú.
- La API del importador responde 404 porque el módulo NestJS tampoco se
  registra sin `IMPORTADOR_ENABLED=true`.

El `Dockerfile` del frontend no declara `VITE_IMPORTADOR_ENABLED`, por lo que un
build Docker de producción siempre queda desactivado.

Con el flag en `false`, el plugin de aislamiento de `vite.config.js` elimina la
carga perezosa y las rutas del importador del grafo de build; no se genera el
chunk `ImportadorPage-*.js`. Con el flag en `true`, se mantiene la pantalla
normal y su chunk.

## Seguridad

El flag `VITE_*` es solo de interfaz: no protege la API. La protección real está
en el backend, que exige `IMPORTADOR_ENABLED=true` y rechaza el arranque en
producción.
