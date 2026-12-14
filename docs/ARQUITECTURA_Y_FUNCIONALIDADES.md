delete my project# Arquitectura y Funcionalidades — Rediseño Web Inbox

> **Fecha de actualización:** 2026-12-09 · **Repositorio:** `JorgeVexus/Inbox` (`repo/`) · **Estado:** Frontend completo (14 rutas), integración real con SIBOX activa en rastreo, sucursales y código postal; credenciales de producción verificadas en solo lectura (2026-12-03).  
> Veredicto actual ([GO_NO_GO.md](./GO_NO_GO.md)): **GO para demostración protegida** / **NO-GO para producción** (por dependencias externas de backend, contenido, legal y operación).

---

## 1. Resumen Ejecutivo

El proyecto es el rediseño completo de la plataforma web de **Inbox Paquetería y Envíos** (Grupo Transpaís), construido como una aplicación web moderna en **Next.js 16 (App Router) + TypeScript + Tailwind CSS v4**, con integración progresiva a la API **SIBOX** mediante una capa **BFF (Backend for Frontend)** propia.

### Qué funciona hoy con datos reales vs. simulados
- **Conectado de punta a punta a SIBOX real (vía BFF, activado con `NEXT_PUBLIC_SIBOX_REAL=1`):**
  - Rastreo público de guías y detalle histórico (`/api/rastreo`, `/api/rastreo/detalle` → `wsRastreo`, `RastreoDetalle`).
  - Catálogo de sucursales en mapa y listado (`/api/sucursales` → `ListadoOficinas`, 71 oficinas reales).
  - Búsqueda de colonias, ciudad y estado por código postal (`/api/codigo-postal` → `BusquedaCP`).
- **Verificado en producción (`https://api.inbox.com.mx`, 2026-12-03, solo lectura):**
  - `Login`, `ListadoOficinas`, `BusquedaCP`, `TipoEnvio`, `TipoEntrega`, `ObtenerHorariosPorCP` y **`ObtieneDetalleCostos`** responden `200` (`result: 0`) desde IPv4. *(El fallo del stored procedure `GP_Valida_OrigenCotizacion` es exclusivo de `apitest`.)*
- **En modo demo / mock (a la espera de backend o decisiones de negocio):**
  - Cotizador (`/cotizar`), generación de guía y pago, etiqueta PDF (`Genera_Etiqueta`), recolecciones (`/recoleccion`), Mis envíos (`/envio`), perfil/direcciones/contactos/facturación (`/perfil`), autenticación de clientes (`/cuenta/*`) y formularios de contacto (`/soporte` y chat).

---

## 2. Arquitectura General

```mermaid
flowchart LR
  subgraph Browser["Navegador (Cliente)"]
    UI["Páginas App Router\n14 rutas + UI compartida"]
    Seam["Capa Seam\nsrc/lib/*.ts"]
    Flag{"NEXT_PUBLIC_SIBOX_REAL=1?"}
    Mock["Mocks locales\nsrc/lib/mock/*"]
    UI --> Seam --> Flag
    Flag -- "No (Demo por defecto)" --> Mock
  end

  subgraph NextServer["Servidor Next.js (BFF - Node.js IPv4-first)"]
    Route["Route Handlers\nsrc/app/api/*"]
    Guard["Defensa BFF\nOrigin + JSON + Rate Limit + Zod"]
    Client["sibox-client.ts\nToken cache + Single-flight\nCooldown 30s + Timeout 20s"]
    Sanitize["Sanitización PII\nEsquemas públicos Zod"]
    Route --> Guard --> Client --> Sanitize
  end

  subgraph External["Servicios Externos"]
    CF["Cloudflare WAF\n(Whitelist IPv4)"]
    SIBOX["API SIBOX\napitest / api.inbox.com.mx"]
    OSM["OpenStreetMap\n(Teselas Leaflet)"]
    CF --> SIBOX
  end

  Flag -- "Sí (Real)" --> Route
  Client -- "HTTPS + Bearer JWT\n(Cuenta de servicio)" --> CF
  UI -. "Mapa interactivo" .-> OSM
```

### Stack Tecnológico

| Capa | Tecnología / Versión | Notas |
|---|---|---|
| Framework | **Next.js 16.4.6** (App Router) | Aplicación única (sin monorepo); `src/instrumentation.ts` fuerza IPv4 primero |
| UI / Lenguaje | **React 19.2.8** + **TypeScript 5** | 8 banderas estrictas activas en `tsconfig.json` |
| Estilos | **Tailwind CSS v4** | Tokens en `src/app/globals.css` (`@theme`), sin `tailwind.config.*` |
| Validación | **Zod 4.4.3** | Esquemas estrictos de entrada y transformación/sanitización de salida en BFF |
| Mapas | **Leaflet 1.9.4** + **react-leaflet 5.0.0** | Cargado dinámicamente (`ssr: false`) sobre teselas de OpenStreetMap |
| Pruebas | **Vitest 5.0.5** + **Playwright 1.64.0** + **axe-core** | 234 pruebas unitarias + suite E2E en 4 navegadores + accesibilidad |
| Calidad / QA | ESLint 9, Prettier, Knip, jscpd, Madge, cSpell, html-validate, Lighthouse 13 | Orquestado con `npm run qa:todo` |
| Hosting objetivo | **Vercel** (región `dfw1`, Dallas) | Con salida viable a Docker / proxy IPv4 fija |

### Estructura del Repositorio (`repo/`)

```text
repo/
├── src/
│   ├── instrumentation.ts        # Fuerza DNS IPv4-first (resuelve B1) + captura global de errores
│   ├── app/                      # App Router: 14 páginas + 5 Route Handlers (/api/*) + SEO (sitemap, robots)
│   ├── components/               # 15 carpetas por dominio/feature:
│   │   ├── layout/               #   Navbar, Footer (montados una vez en app/layout.tsx)
│   │   ├── home/                 #   Hero, Servicios, Cobertura, CoberturaCTA, AboutUs, Faq (reutilizables)
│   │   ├── ui/                   #   Primitivos (Button, ModalShell, ChatWidget, PantallaSinSesion, etc.)
│   │   ├── auth/                 #   AuthProvider (sesión demo) y LoginModal
│   │   ├── cotizar/              #   Wizard 4 pasos (Cotizar, Costo, Confirmar, Pago)
│   │   ├── rastreo/              #   Tarjetas, timeline de 4 pasos e historial
│   │   ├── envio/, perfil/, recoleccion/, facturacion/, cobertura/, somos/, soporte/, cuenta/, seo/
│   ├── lib/                      # Seams de datos, utilidades puras (horario, tarjeta, seo, modo-datos)
│   │   ├── api/                  #   sibox-client.ts, route-helpers.ts, rate-limit.ts, log.ts, schemas/
│   │   └── mock/                 #   Datos simulados con la forma exacta de SIBOX (nunca importados por UI)
│   └── types/                    # Contratos TypeScript espejando la API SIBOX (10 módulos)
├── e2e/                          # 10 specs Playwright (público, rastreo, cotizar, sesión, seguridad, SEO, axe, etc.)
├── scripts/                      # Automatización de QA (verificación completa, Lighthouse, simulacro, peso por ruta)
├── docs/                         # GO_NO_GO, DESPLIEGUE, RUNBOOKS, DICCIONARIO_SEAMS, ADRs (0001-0009), legal/, uat/, mensajes/
└── public/                       # Imágenes optimizadas WebP e íconos SVG (kebab-case)
```

---

## 3. Patrones Arquitectónicos Clave

1. **BFF obligatorio (`docs/adr/0001-bff-obligatorio.md`):**
   - SIBOX no soporta CORS (`OPTIONS` devuelve `405` sin headers `Access-Control-*`), por lo que el navegador **no puede** llamarlo directamente.
   - Todas las llamadas pasan por `src/app/api/*` usando `proxySibox()` (`src/lib/api/route-helpers.ts`) y `sibox-client.ts`.
   - `Login` utiliza una **cuenta de servicio única** (`K_Cliente: 63105`, `"PAGINA WEB"`) con caché de token en memoria, protección *single-flight* (peticiones concurrentes comparten un solo login), enfriamiento de 30 s tras fallo, reintento único en `401` y timeout de 20 s.
   - `src/instrumentation.ts` configura `dns.setDefaultResultOrder("ipv4first")` para evitar rechazos de Cloudflare por IPv6 no autorizada.

2. **Patrón Seam (`docs/adr/0002-patron-seam.md`):**
   - Ningún componente React importa de `src/lib/mock/*`. Toda lectura o mutación pasa por una función `async` en `src/lib/<dominio>.ts`.
   - Conectar un endpoint real consiste en crear la ruta `/api/*` + esquemas Zod y cambiar el cuerpo del seam, sin reescribir componentes.

3. **Interruptor Demo / Real unificado (`src/lib/modo-datos.ts`):**
   - Sin `NEXT_PUBLIC_SIBOX_REAL=1`, el sitio opera en **modo demo** con avisos visibles ("Datos de demostración") para permitir revisiones/previews incluso sin conectividad a SIBOX.
   - Con `NEXT_PUBLIC_SIBOX_REAL=1`, los seams ya conectados (rastreo, sucursales y código postal) consumen el BFF real.

4. **Sistema de diseño y reutilización:**
   - Tokens centralizados en `src/app/globals.css`: primario `#ff6015`, secundario `#fe9766`, texto secundario `#a9abaa`, fondo neutro `#eeeeee`.
   - Tipografía: **Poppins** (`font-sans`, Google Fonts) y **Trebuchet MS** (`font-display`, fuente de sistema).
   - Secciones de Home (`Servicios`, `Cobertura`, `CoberturaCTA`, `Faq`) se reutilizan directamente en `/somos` y `/cobertura`.

---

## 4. Funcionalidades por Ruta

### Componentes Globales (`src/app/layout.tsx`)
- **Navbar y Footer:** navegación principal, indicador de sesión demo, menú móvil accesible (`aria-expanded`, `Escape`).
- **LoginModal + AuthProvider:** sesión demo en memoria (`INBOX` / `Prueba`, sin cookie real todavía); sirve como compuerta UX para rutas de cuenta.
- **ChatWidget flotante (3 pestañas):**
  - *Inicio:* rastreo rápido conectado al mismo seam de `/rastreo`.
  - *Chat:* formulario de contacto (stub — pendiente definir destino, B8).
  - *Ayuda:* buscador + acordeón de preguntas (contenido provisional, B10).

### Mapa de Pantallas (14 rutas)

| Ruta | Funcionalidad principal | Datos actuales | Reglas / Notas clave |
|---|---|---|---|
| `/` | Home: hero con buscador de rastreo y cotizador rápido (3 pasos), carrusel de 11 servicios, mapa interactivo de cobertura, buscador de sucursales Estado→Ciudad, Nosotros y FAQ | 🟢 Rastreo y sucursales **reales** (con flag); resto estático/mock | El borrador del cotizador se pasa a `/cotizar` vía `sessionStorage` |
| `/rastreo` | Rastreo simultáneo de hasta 10 guías vía query string (`/rastreo?guias=...`), timeline de 4 pasos, fecha prometida (`F_Promesa_Entrega`) e historial detallado | 🟢 **Real vía BFF** (`/api/rastreo`, `/api/rastreo/detalle`) | Datos personales anulados en servidor; funciona sin JS en carga inicial |
| `/cobertura` | Mapa interactivo Leaflet con pines de sucursales, panel de detalle con estado Abierto/Cerrado (`lib/horario.ts`) y tabla filtrable | 🟢 **Real vía BFF** (`/api/sucursales`) | 71 oficinas reales (solo 32 traen lat/long de SIBOX) |
| `/cotizar` | Wizard de 4 pasos: **1. Cotizar** (múltiples paquetes, CP/colonias), **2. Costo** (comparativa con desglose), **3. Confirmar** (remitente/destinatario, seguro, selector de contactos), **4. Pago** (tarjeta con Luhn + vista previa, PayPal, efectivo, destinatario) + éxito y modal de facturación | 🟢 C.P. **real** (`/api/codigo-postal`) · 🔴 Cotización, guía y pago en **mock** | **Compra como invitado permitida** (regla de negocio: sin muro de login). `procesarPago()` nunca se conecta sin decisión explícita |
| `/recoleccion` | Programar recolección por domicilio guardado o manual, validación de ventanas horarias por C.P., zona horaria local y hora límite de captura | 🔴 **Mock** (protegida por sesión demo) | Regla de negocio: **requiere cuenta** (`K_Cliente` propio, B2) |
| `/envio` | "Mis envíos": listado con búsqueda, detalle de seguimiento bajo demanda y asignación de alias (persistido en `localStorage` demo) | 🔴 **Mock** (protegida por sesión demo) | Sin endpoint de historial por cuenta en SIBOX |
| `/perfil` | Datos de cuenta, libreta de **direcciones guardadas**, agenda de **contactos frecuentes** y datos de **facturación** (con autocompletado de C.P. real) | 🟢 C.P. **real** · 🟣 Resto **mock + `localStorage`** | Contactos se integran como selector en el paso *Confirmar* de `/cotizar` |
| `/somos` | Historia de la empresa, servicios, buscador de sucursales y FAQ | 🟢 Sucursales **reales** · Estático | Reutiliza secciones de Home |
| `/soporte` | Centro de ayuda y formulario de contacto | 🔴 **Stub** (no envía a ningún destino) | Bloqueo B8: definir correo, CRM, tickets o chat |
| `/cuenta/crear` y `/cuenta/recuperar` | Pantallas placeholder "Próximamente" | — | Bloqueado por endpoints de registro/recuperación (B2) |
| `/privacidad`, `/terminos`, `/trabaja-en-inbox` | Páginas legales y bolsa de trabajo (placeholders / en espera de aprobación) | — | Aviso de privacidad vigente ya rescatado de `www.inbox.com.mx`; borradores en `docs/legal/` |

---

## 5. Capa BFF e Integración con API SIBOX

### Endpoints BFF Implementados (`src/app/api/*`)

| Ruta BFF | Método | Endpoint SIBOX | Límite (por IP) | Propósito |
|---|---|---|---|---|
| `/api/salud` | `GET` | — | Sin límite | Healthcheck (`estado: ok`, `version`, estado de sesión SIBOX) |
| `/api/rastreo` | `POST` | `wsRastreo` | 30 / min | Consulta estatus público de una guía (PII anulada) |
| `/api/rastreo/detalle` | `POST` | `RastreoDetalle` | 30 / min | Historial de eventos de una guía (`Observaciones` anuladas) |
| `/api/sucursales` | `POST` | `ListadoOficinas` | 30 / min | Catálogo limpio `Sucursal[]` (71 oficinas; el navegador envía `{}`) |
| `/api/codigo-postal` | `POST` | `BusquedaCP` | 30 / min | Resuelve `{ CP }` → estado, ciudad y colonias (descarta centinelas y filas falsas) |

### Matriz de Endpoints SIBOX

| Endpoint SIBOX | Pruebas (`apitest`) | Producción (`api.inbox.com.mx`) | En BFF | Notas |
|---|---|---|---|---|
| `Login` | ✅ OK | ✅ OK (2026-12-03) | ✅ Sí | Token en `resp.token`; `K_Cliente: 63105` ("PAGINA WEB") |
| `wsRastreo` | ✅ OK | Pendiente guía prod | ✅ Sí | BFF anula remitente, destinatario, firma, recibió y coordenadas |
| `RastreoDetalle` | ✅ OK | Pendiente guía prod | ✅ Sí | BFF anula `Observaciones` (traen correos internos de MySibox) |
| `ListadoOficinas` | ✅ OK (71) | ✅ OK (71; 32 con coords) | ✅ Sí | Esquema real en `schemas/catalogos.ts` |
| `BusquedaCP` | ✅ OK | ✅ OK (2026-12-03) | ✅ Sí | Filtra `K_Colonia = -1` y detecta C.P. inexistente → 404 |
| `TipoEnvio` / `TipoEntrega` | ✅ OK | ✅ OK (2026-12-03) | ❌ No | Listos para conectar cuando se integre el cotizador |
| `ObtenerHorariosPorCP` | ✅ OK | ✅ OK (2026-12-03) | ❌ No | Esquema ya existe en `schemas/catalogos.ts`; espera B2 |
| `ObtieneDetalleCostos` | ❌ Falla SP faltante | ✅ **OK (2026-12-03)** | ❌ No | Funciona en producción (`200`, `result: 0`); solo falta en `apitest` |
| `Cobertura` | ✅ OK | No probado | ❌ No | Devuelve 553 filas con formato distinto a `ListadoOficinas` |
| `DomiciliosRecoleccionesCliente` | ✅ OK (solo lectura) | No probado | ❌ No | Ignora `K_ClienteSIBOX` del body y responde según token (espera B2) |
| `wsGeneracionGuiaCliente` | Sin permiso prueba | No tocar | ❌ No | Falta confirmar `K_Cliente` para invitados y permiso en `apitest` |
| `wsGeneracionRecoleccion` | Sin permiso prueba | No tocar | ❌ No | Requiere `K_Cliente` por persona (B2) |
| `Genera_Etiqueta` | No probado | No tocar | ❌ No | Devuelve PDF en Base64; falta construir endpoint y UI |
| Registro/Login cliente, Pagos, Historial envíos/recolecciones, Facturación, Catálogo SAT | — | — | — | **No existen endpoints liberados en SIBOX** |

---

## 6. Seguridad, Privacidad y Resiliencia

- **Headers HTTP (`next.config.ts`):** CSP estática completa (`frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`, `connect-src 'self'`), HSTS (`max-age=63072000; includeSubDomains`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP: same-origin` y `poweredByHeader: false`.
- **Defensa del BFF (`src/lib/api/route-helpers.ts`):**
  - Rechaza peticiones con `Origin` ajeno (`403`) o `Content-Type` distinto de `application/json` (`415`).
  - Valida payloads con `z.strictObject()` (rechaza campos extra con `400`, impide inyectar `K_Cliente`).
  - Nunca reenvía errores internos o mensajes SQL de SIBOX al navegador (traduce a `502`/`503`/`504` genéricos).
  - Todas las rutas `/api/*` llevan `Cache-Control: no-store`.
- **Privacidad en rastreo público:** los esquemas Zod públicos eliminan nombres, firma en Base64, quién recibió, coordenadas y notas internas antes de responder al cliente.
- **Trazabilidad y logs (`src/lib/api/log.ts`):** registros estructurados en JSON con `X-Request-Id` y enmascaramiento automático de PII (correos, teléfonos, RFC, tokens).
- **Límite de peticiones (`src/lib/api/rate-limit.ts`):** activo con respuestas `429` + `Retry-After`. Actualmente corre en memoria por instancia (pendiente migrar `AlmacenLimite` a Upstash Redis para producción, B12).
- **Resiliencia en UI:** validación estricta en formularios (C.P., teléfono, correo, RFC, tarjeta con Luhn), botones `disabled` reales contra doble envío, manejo de `localStorage` corrupto/bloqueado (`src/lib/almacen-schemas.ts`) y estados de carga/error con botón *Reintentar*.

---

## 7. Calidad, Pruebas y Verificación

El proyecto cuenta con una verificación reproducible completa (`npm run qa:todo`):

- **Pruebas unitarias (Vitest):** 234 tests cubriendo seams, esquemas Zod contra respuestas reales de SIBOX, privacidad del rastreo, parsers de horarios/tarjetas, rate limiting y manejo de errores. Cobertura > 93 % en `src/lib`.
- **Pruebas E2E (Playwright, `e2e/`):** 10 suites (`publico`, `rastreo`, `cotizar`, `sesion`, `seguridad`, `limite`, `resiliencia`, `seo`, `axe`, `calidad`) ejecutadas en Chrome, Firefox, WebKit y móvil (0 violaciones `axe-core`, 0 desbordes de 320 px a 1920 px).
- **Rendimiento y SEO (Lighthouse móvil):** 93–96 en Rendimiento y 100 en SEO en las 6 rutas públicas, CLS 0, JSON-LD, `sitemap.xml`, `robots.txt`, `lang="es-MX"` y caché de estáticos.
- **Análisis estático y seguridad:** TypeScript estricto (`0` errores), ESLint endurecido (`0` errores), Prettier, `knip` (0 código muerto), `madge` (0 ciclos), `jscpd` (~1.6 % duplicación), `cspell`, `html-validate`, `npm audit` (0 vulnerabilidades de producción) y simulacro local de incidentes (`npm run qa:simulacro`).

---

## 8. Infraestructura, Despliegue y Pendientes Abiertos

### Variables de Entorno (`.env.example` / `docs/DESPLIEGUE.md`)
- **Solo servidor (nunca `NEXT_PUBLIC_*`):** `SIBOX_API_BASE_URL`, `SIBOX_SERVICE_USER`, `SIBOX_SERVICE_PASSWORD`.
- **Comportamiento / SEO:** `NEXT_PUBLIC_SIBOX_REAL` (`1` activa datos reales en rastreo, sucursales y C.P.), `SITE_URL` (dominio final).
- **Regla de secretos:** las credenciales viven únicamente en `.env.local` (ignorado por git) y en las variables secretas de Vercel por ambiente.

### Pendientes Principales para Pasar a Producción

| Categoría | Pendiente | Dueño |
|---|---|---|
| **Backend SIBOX** | Registro/login de usuario final y su `K_Cliente` (B2); confirmar `K_Cliente` de invitados; permiso de escritura en `apitest`; endpoints de pagos (B4), historial de envíos/recolecciones, facturación y catálogo SAT; completar coordenadas faltantes (39 de 71 oficinas); catálogo oficial de estatus y guías en tránsito | Cliente / Backend |
| **Contenido y Legal** | Confirmar vigencia del Aviso de Privacidad rescatado de `www.inbox.com.mx`; aprobar Términos y Condiciones (`docs/legal/`); entregar FAQ real, artículos prohibidos, redes (Instagram/LinkedIn), correo oficial de soporte y destino de formularios de contacto/chat (B8, B10, B13) | Cliente / Legal |
| **Infraestructura** | Crear proyecto en Vercel con previews protegidos; resolver IPv4 fija de salida para producción (proxy VPS o Static IPs, B5) y autorizarla en Cloudflare; migrar rate limit a Redis/Upstash (B12); elegir proveedor comercial de teselas de mapa (B11); configurar monitores, alertas, Sentry/analítica y protección de rama `main` (B14) | Desarrollo / Infra |
| **Código pendiente** | Conectar `ObtieneDetalleCostos` (ya validado en producción), `TipoEnvio`, `TipoEntrega`, `ObtenerHorariosPorCP`; implementar descarga de etiqueta PDF (`Genera_Etiqueta`); definir redirecciones 301 desde el sitio actual PHP (`www.inbox.com.mx/contenido.php?Select=...`) y enlace a `facturacion.inbox.com.mx` si aplica | Desarrollo |
| **Validación final** | Ejecutar UAT con 5–8 personas (`docs/uat/`), revisión visual contra Figma Dev Mode y repetir `npm run qa:todo` antes del corte | Cliente + Desarrollo |
