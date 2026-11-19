# Documentación del frontend

Índice de la documentación técnica de la SPA de Trinity Party. Está escrita en español y se basa en el código local del repositorio `frontend/`.

## Documentos

| Documento | Contenido |
|---|---|
| [Arquitectura](arquitectura.md) | Capas, arranque, rutas, autenticación, React Query y reglas de producto. |
| [Configuración](configuracion.md) | Variables de entorno, flags, Vite, TypeScript, ESLint, Tailwind, Playwright y Docker. |
| [API](api.md) | Endpoints consumidos, clientes Axios, autenticación, envolturas de respuesta y errores. |
| [Desarrollo](desarrollo.md) | Requisitos, comandos, quality gate, pruebas E2E y convenciones. |
| [Despliegue](despliegue.md) | Build local, Docker, Nginx y checklist previo a producción. |
| [SEO](seo.md) | Metadatos, `robots.txt`, `sitemap.xml`, JSON-LD y limitaciones de SPA. |
| [Accesibilidad](accesibilidad.md) | Medidas implementadas, componentes cubiertos y pruebas pendientes. |
| [Interfaz y diseño](ui.md) | Estética, tokens de Tailwind, tipografía, componentes y patrones visuales. |

## Documentos relacionados

- [README del proyecto](../README.md)
- [AGENTS.md](../AGENTS.md)
- [CHANGELOG](../CHANGELOG.md)

## Alcance

Esta documentación describe el frontend. Los contratos exactos del backend, la configuración de CORS, la base de datos y los procesos de despliegue del servidor deben consultarse en el repositorio del backend.

## Mantenimiento

Cuando cambie una ruta, un endpoint, una variable de entorno, un flag o una regla de negocio visible en la UI, actualiza el documento correspondiente y verifica que los enlaces internos sigan apuntando a archivos existentes.
