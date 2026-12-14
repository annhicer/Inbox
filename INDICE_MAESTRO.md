# ÍNDICE MAESTRO — Inbox (rediseño web)

> **Este es el punto de entrada de TODO el proyecto.** Si llegas en frío (otra
> sesión, otro agente, otra persona, otra computadora), lee este archivo primero
> y completo. Resume dónde estamos, qué está bloqueado, qué sigue y dónde vive
> cada detalle. Los documentos largos (`CLAUDE.md`, `NOTAS_PROYECTO.md`) son el
> detalle; este es el mapa.

| | |
|---|---|
| **Última actualización** | 2026-11-17 (sucursales y código postal conectados al BFF; Next 16.4.6) |
| **Estado del código** | `main` en GitHub (`JorgeVexus/Inbox`), build/tsc/eslint limpios, 234 tests unitarios + suite E2E Playwright (484 casos en Chrome/Firefox/WebKit/móvil); revisión 360° en `docs/PLAN_REVISION_360.md` y `docs/fases/REVISION_360_FASES.md` (fases 0, 1, 2, 5 hechas; 6 preparada; 3 y 4 esperan a terceros); ver `docs/QA_MODULO_POR_MODULO.md` y `docs/REPORTE_SESION_2026-10-12.md` |
| **Fase real** | Frontend completo con datos simulados; integración con SIBOX **iniciada**: **rastreo, sucursales (mapa y listado) y búsqueda por código postal funcionan de punta a punta** con `NEXT_PUBLIC_SIBOX_REAL=1` (B1 resuelto 2026-10-27); el resto sigue en mock |

---

## 0. REGLA DE ORO — actualizar este documento (obligatorio)

**Este archivo debe estar al día en todo momento. Es lo que permite retomar el
trabajo en otra sesión u otro entorno sin perder nada.**

Cada vez que termines una sesión de trabajo, **antes del último commit**, haz
esto (5 minutos, no se negocia):

1. **Fecha** de "Última actualización" (arriba) y número de tests.
2. **§1 En 60 segundos**: reescríbelo si el panorama cambió.
3. **§2 y §3**: cambia el estado de lo que avanzó (`[HECHO]`, `[MOCK]`,
   `[BLOQUEADO]`, `[PENDIENTE]`).
4. **§4 Matriz de endpoints**: si probaste o conectaste un endpoint, anótalo
   con fecha.
5. **§5 Bloqueos**: agrega los nuevos, marca los resueltos (con fecha), no los
   borres en silencio.
6. **§6 Qué sigue**: deja la lista ordenada para que la siguiente sesión sepa
   exactamente por dónde empezar.
7. **§7 Decisiones**: toda decisión nueva (técnica, de negocio, del cliente) va
   con fecha y motivo.
8. **§11 Bitácora**: una línea por sesión, la más reciente arriba.
9. Si cambiaste reglas, estructura o seams: también `CLAUDE.md` (detalle
   técnico) y, si aplica, `NOTAS_PROYECTO.md`.

**Si algo de este documento contradice al código, gana el código: corrige el
documento en el mismo commit.** Un índice desactualizado es peor que no tener
índice. Esta regla también está en `CLAUDE.md` para que cualquier agente de IA
la vea automáticamente.

---

## 1. En 60 segundos

- **Qué es**: rediseño del sitio de **Inbox** (paquetería y envíos, Grupo
  Transpaís) en Next.js 16 + TypeScript + Tailwind v4, desde Figma, conectándolo
  poco a poco a la API **SIBOX**. 62 commits, del 2026-08-11 al 2026-10-12.
- **Pantallas**: las 11 rutas existen y funcionan (Home, cotizar, rastreo, envío,
  somos, cobertura, soporte, perfil, recolección + placeholders de registro y
  recuperar contraseña). **Casi todo corre con datos simulados ("mocks")** que
  tienen la forma exacta de la API real.
- **Lo conectado a SIBOX de verdad**: **rastreo** (`/rastreo`, "Ver
  detalles" y el chat flotante), **sucursales** (mapa y listado de Home, `/cobertura` y `/somos`) y
  **búsqueda por C.P.** (facturación, direcciones y contactos) vía el BFF propio (`/api/rastreo`,
  `/api/rastreo/detalle`, `/api/sucursales`, `/api/codigo-postal`). **Por defecto corre en MODO DEMO** (datos simulados
  + aviso visible) para que el sitio funcione aunque SIBOX no sea alcanzable;
  se activa lo real con `NEXT_PUBLIC_SIBOX_REAL=1` (ver §7 y `.env.example`).
- **Y ya funciona** (2026-10-27): el bloqueo de Cloudflare **no era la huella TLS de Node sino la
  IPv6** (el cliente solo autorizó la IPv4). El BFF ahora sale por IPv4 y el rastreo real responde
  con las guías de prueba. Ver §5, B1 (resuelto).
- **Lo que depende del cliente/backend** (§5): regla en Cloudflare, endpoints de
  registro/login de usuario final, un bug de su ambiente de pruebas que rompe el
  cotizador, endpoints de pago, y varias confirmaciones.
- **Lo que NO existe todavía y el plan pide**: despliegue en Vercel con previews
  (el cliente no ha podido ver nada en un link), rate limiting, pruebas E2E,
  etiqueta PDF, agenda de "Contactos", y revisión de accesibilidad/rendimiento.

---

## 2. Dónde estamos vs. el plan de 8 semanas

El plan original (`../Documentacion/Plan de Desarrollo - Rediseño Web Inbox.docx`,
inicio 2026-08-04) asumía una demo semanal en un link de Vercel. Estado real:

| Fase del plan | Estado | Detalle |
|---|---|---|
| **0 — Preparación técnica** | `[PARCIAL]` | Repo, Next.js, TS, lint, Vitest, tokens de diseño, `.env.example`, cliente SIBOX con timeout y reintento de token: hechos. **Faltan**: proyecto Vercel con despliegue automático y previews protegidos, reglas WAF/rate limit, secretos por ambiente. |
| **1 — Público y rastreo** | `[PARCIAL]` | Navbar, footer, Home, somos, cobertura, soporte: hechos. `wsRastreo` + `RastreoDetalle` conectados en código y probados contra la API real (guías de prueba) — **bloqueado por Cloudflare** para verse desde la app. **Falta la primera demo en Vercel.** |
| **2 — Cotizador** | `[MOCK]` + `[BLOQUEADO]` | UI de 4 pasos completa con mock. `BusquedaCP`, `TipoEnvio`, `TipoEntrega` probados reales (sin conectar). **`ObtieneDetalleCostos` falla en el ambiente de pruebas** (falta un stored procedure en su BD, B3). |
| **3 — Checkout, guía, etiqueta** | `[MOCK]` | Formularios remitente/destinatario/SAT hechos, guía y pago simulados (`procesarPago` **nunca** se conecta sin decisión explícita). **No existe** la etiqueta PDF (`Genera_Etiqueta`). Pagos bloqueados por backend. |
| **4 — Recolecciones y portal** | `[MOCK]` + `[BLOQUEADO]` | `/recoleccion`, `/perfil` (direcciones, facturación), `/envio` hechos con mock. Bloquea: registro/login de usuario final y su `K_Cliente` (B2), historial por cuenta, facturación. |
| **5 — Producción** | `[PENDIENTE]` | Sin E2E, rate limiting, monitoreo, analítica ni URLs/credenciales de producción. |

---

## 3. Mapa de módulos (pantalla → de dónde salen los datos)

`mock` = datos simulados en `src/lib/mock/*` detrás de un "seam" (ver §8).

| Ruta | Qué es | Datos hoy | Seam / archivo clave | Endpoint SIBOX futuro |
|---|---|---|---|---|
| `/` | Home: hero (rastreo + cotización 3 pasos), servicios, mapa de cobertura, CTA de sucursales, About, FAQ | rastreo y sucursales **reales** (con el interruptor; demo por defecto) | `lib/sucursales.ts`, `lib/use-sucursales.ts`, `components/home/*` | `ListadoOficinas` |
| `/cotizar` | Wizard 4 pasos: cotizar → costo → confirmar → pago (invitado permitido; con sesión, el paso *Confirmar* ofrece elegir de "Mis contactos") | mock | `lib/cotizacion.ts`, `components/cotizar/*` | `ObtieneDetalleCostos`, `wsGeneracionGuiaCliente`, pagos (pendiente) |
| `/rastreo` | Rastreo de varias guías + historial | **REAL vía BFF** | `lib/rastreo.ts`, `app/api/rastreo/*` | `wsRastreo`, `RastreoDetalle` |
| `/envio` | "Mis envíos" (protegida por login demo) | mock | `lib/envios.ts` | no hay endpoint documentado |
| `/perfil` | Cuenta, direcciones guardadas, **contactos**, datos de facturación (protegida) | mock + `localStorage` | `lib/domicilios.ts`, `lib/contactos.ts`, `lib/facturacion.ts` | `DomiciliosRecoleccionesCliente` (solo lectura documentada); contactos: sin endpoint (preguntado) |
| `/recoleccion` | Agendar recolección (protegida) | mock | `lib/recoleccion.ts` | `ObtenerHorariosPorCP`, `wsGeneracionRecoleccion` |
| `/cobertura` | Mapa Leaflet + panel de sucursal + "Estamos donde tú estás" | **real** (con el interruptor; demo por defecto) | `components/home/cobertura*.tsx`, `lib/use-sucursales.ts` | `ListadoOficinas` |
| `/somos`, `/soporte` | Páginas informativas; soporte tiene formulario de contacto (stub) | estático / stub | `lib/soporte.ts` | no hay endpoint de chat/ticket |
| `/cuenta/crear`, `/cuenta/recuperar` | Placeholders "Próximamente" | — | `components/cuenta/proximamente.tsx` | registro/recuperación (sin endpoints) |
| Global | Navbar, footer, chat flotante (3 pestañas), modal de login (sesión **demo** en memoria) | mixto | `components/layout`, `ui/chat-widget.tsx`, `auth/*` | `Login` es la cuenta de **servicio**, no el login del usuario |

---

## 4. API SIBOX: matriz de endpoints (probada contra `apitest.inbox.com.mx`)

Base de pruebas: `https://apitest.inbox.com.mx` · Producción: `https://api.inbox.com.mx`
(sin acceso ni credenciales todavía). Sobre universal de respuesta:
`{"resp":{"result":0|1,"data":...}}` (excepción: el token de `Login` viene en
`resp.token`, hermano de `data`). Las pruebas hasta 2026-10-20 se hicieron con `curl`; desde 2026-10-27 el BFF (Node) también pasa (B1 resuelto, solo IPv4).

| Endpoint | Probado real | Conectado al BFF | Resultado / notas |
|---|---|---|---|
| `Login` | 2026-10-02 | **sí** (`sibox-client.ts`) | OK. Devuelve token + datos de la cuenta de servicio (`K_Cliente 63105`, "PAGINA WEB"). |
| `wsRastreo` | 2026-10-12 | **sí** | OK. Estatus reales y `F_Promesa_Entrega` poblado. Devuelve datos personales → el BFF los anula (§7). |
| `RastreoDetalle` | 2026-10-12 | **sí** | OK. `Observaciones` trae correos de clientes → el BFF las anula. |
| `ObtenerHorariosPorCP` | 2026-10-02 | no | OK (CP 64060 → oficina 721). |
| `TipoEnvio` | 2026-10-02 | no | OK: 1 SOBRE, 2 PAQUETE, 3 SOBREPAQ. |
| `TipoEntrega` | 2026-10-12 | no | OK (2 tipos). |
| `ListadoOficinas` | 2026-11-17 | **sí** (`/api/sucursales`) | OK, 71 oficinas desde el BFF (Node, IPv4). El navegador no manda nada; el servidor fija el payload y entrega `Sucursal[]` ya limpia. |
| `Cobertura` | 2026-10-12 | no | OK, 69 registros para estado 28. |
| `BusquedaCP` | 2026-11-17 | **sí** (`/api/codigo-postal`) | OK, 24 colonias para CP 64349 y 18 para 37545 desde el BFF. Un C.P. inexistente da 404 limpio; formato inválido, 400. |
| `DomiciliosRecoleccionesCliente` | 2026-10-12 | no | OK con `K_ClienteSIBOX` 63105. **Ojo**: recibe el número de cliente como parámetro → el BFF **debe** verificar que pertenece al usuario autenticado (si no, cualquiera vería domicilios ajenos). |
| `ObtieneDetalleCostos` | 2026-10-12 | no | **FALLA en pruebas**: `Error interno: Could not find stored procedure 'GP_Valida_OrigenCotizacion'` (B3). |
| `wsGeneracionRecoleccion` | no (crea datos) | no | Pide `K_Cliente` propio del cliente (B2). |
| `wsGeneracionGuiaCliente` | no (crea datos) | no | Pendiente: ¿qué `K_Cliente` para invitados? |
| `Genera_Etiqueta` | no | no | Etiqueta PDF en Base64. Sin UI todavía. |
| Pagos, registro, historial, facturación | — | — | **No existen** endpoints liberados. |

---

## 5. Bloqueos activos

| # | Bloqueo | Depende de | Impacto | Estado |
|---|---|---|---|---|
| ~~**B1**~~ | ~~Cloudflare reta (403) a las peticiones desde Node~~ **RESUELTO 2026-10-27.** Causa real: la petición salía por **IPv6** (no autorizada) y el cliente solo había autorizado la IPv4 `187.189.155.14`; `curl` usaba IPv4. Nuestro diagnóstico previo ("huella TLS") era erróneo. Arreglo: `src/instrumentation.ts` fuerza IPv4 primero. | — | — | ✅ Verificado: Login, wsRastreo y BusquedaCP 200 desde Node; rastreo real en la UI. **Pendiente derivado:** autorizar la IPv4 del servidor de producción (B5) y confirmar que `api.inbox.com.mx` (producción) también deja pasar. |
| **B2** | **Registro/login de usuario final y su `K_Cliente`**. El cliente confirmó (2026-10-07): registro obligatorio para recolecciones; con sesión ve sus envíos, recolecciones y contactos. El `K_Cliente` del `Login` (63105) es de la cuenta de servicio, no de cada persona. | Backend | `/recoleccion`, `/envio`, `/perfil`, `/cuenta/crear` siguen en mock | Preguntas en el mensaje al cliente. |
| **B3** | `ObtieneDetalleCostos` falla en pruebas (falta el stored procedure `GP_Valida_OrigenCotizacion`). | Backend | Cotizador real | En el mensaje al cliente. |
| **B4** | Endpoints de **pago**, webhooks, sandbox. | Backend | Checkout productivo (`procesarPago` queda simulado) | Plan semana 3; sin novedades. |
| **B5** | **IP fija para producción**. Vercel no da IP de salida fija (Static IPs = $100/mes, descartado). Plan: proxy en VPS barato (~$5–8, Vultr/Hetzner). **Ojo**: el proxy solo resuelve la IP; **igual hace falta que Cloudflare autorice esa IPv4**. | Decisión del jefe + provisionar VPS | Producción | Resumen técnico para el otro dev: artifact "IP Fija SIBOX" (`.scratch/ip-fija-sibox.html`). |
| **B6** | Sin URL/credenciales de **producción** (`api.inbox.com.mx`) ni confirmar que tenga la misma protección. | Cliente | Lanzamiento | Pendiente de preguntar. |
| **B8** | **Los formularios de contacto no envían nada**: el de `/soporte` y el del chat (`src/lib/soporte.ts`) solo simulan éxito. En producción un cliente creería que su mensaje llegó. Hay que decidir el destino (correo vía Resend, CRM, webhook o widget de terceros). | Producto / cliente | **No lanzar a producción así** (o quitar/ocultar los formularios) | Pendiente de decidir. |
| **B9** | **Modo demo en producción**: login mock (`INBOX`/`Prueba`), `/envio`, `/perfil`, `/recoleccion`, cotizador y pago son mock y muestran datos de ejemplo. Antes de lanzar: o se conectan (B2/B3/B4) o se ocultan los links del Navbar y se marcan claramente. | Depende de B2–B4 | Producción | Pendiente. |
| **B10** | **Contenido provisional que hay que pedir al cliente**: respuestas reales del FAQ (las 4 muestran el mismo texto) y del chat; URLs reales de Facebook/Instagram/LinkedIn; correo oficial de soporte (el sitio mezcla `soporte@` e `info@`); **aviso de privacidad y términos y condiciones** (obligatorios en México; hoy `/privacidad` y `/terminos` son páginas "Próximamente"); bolsa de trabajo; aclarar el interruptor US/MX del Hero. | Cliente | No lanzar con textos de relleno | Pendiente (agregar al próximo mensaje). |
| **B11** | **Mapa**: el sitio usa teselas públicas de OpenStreetMap, cuya política no permite tráfico comercial intenso. Decidir proveedor de teselas (MapTiler, Stadia, propio) antes de producción. Además solo 32 de 71 oficinas reales traen coordenadas. | Jefe / presupuesto | Producción | Pendiente de decidir. |
| **B12** | **Límite de peticiones compartido**: el actual vive en la memoria de cada instancia (en Vercel cada instancia tiene el suyo), así que solo es una primera barrera. Hace falta un almacén compartido (Upstash Redis u otro) y límites para login/cotización/CP cuando existan sus rutas. | Desarrollo + costo | Producción | Pendiente (`src/lib/api/rate-limit.ts` ya está preparado: se cambia `AlmacenLimite`). |
| **B13** | **Contenido provisional visible** (detalle en la Fase 5, §5): las 4 respuestas del FAQ son idénticas; las 3 columnas del pie son idénticas; redes sociales apuntan a las portadas genéricas; hay dos correos de soporte distintos (`soporte@` e `info@`); teléfonos por confirmar; el enlace "Enviar" del pie exige iniciar sesión. Se suma a B10. | Cliente | No lanzar con textos de relleno | Pendiente de enviar al cliente. |
| **B14** | **Operación sin ensayar**: sin monitores ni alertas configurados, sin Sentry (decisión pendiente), contactos de escalamiento vacíos, rollback y rotación de credenciales no ensayados en Vercel, **UAT sin hacer** (kit listo en `docs/uat/`), documentos legales solo en borrador (`docs/legal/`), copia privada de `../Documentacion/` pendiente. Detalle y dueños en la Fase 6, §6. | Tú + cliente + Legal | No lanzar a producción | Material listo; falta ejecutarlo. |
| **B7** | Más guías de prueba: las 3 entregadas son todas `ENTREGADA`. Faltan guías en tránsito / "LISTO PARA ENTREGAR" para validar el timeline y la fecha prometida. | Cliente | Validación del timeline | En el mensaje. |

---

## 6. Qué sigue (orden recomendado)

**A. Destrabar (no requiere código, requiere mandar un mensaje)**
1. Enviar el mensaje de `docs/mensajes/2026-10-27-cliente.md` (confirma B1, pide B2, B3, B7, textos legales y contenido).
2. ~~Probar `/rastreo` desde la app con las guías reales~~ **[HECHO 2026-10-27]**. ~~Conectar sucursales y C.P.~~ **[HECHO 2026-11-17]**. Siguiente: **`ObtenerHorariosPorCP`** (recolección, necesita el `K_Cliente` por persona, B2) y probar `api.inbox.com.mx` (producción).
3. Decidir con el jefe lo del VPS (B5) y, si procede, que el otro dev lo levante.

**B. Avanzar ya, sin esperar a nadie**
1. **Desplegar a Vercel** (proyecto + previews protegidos + variables de entorno): el plan lo pedía desde la semana 1 y el cliente aún no ve nada en un link. Probablemente choque con B1 en el preview, pero hay que tenerlo.
2. ~~Agenda de "Contactos"~~ **[HECHA en mock, 2026-10-12]**: `/perfil` → "Mis contactos" + selector en *Confirmar*. Queda cambiar el seam cuando backend responda si hay endpoint (§5 B2).
3. **Rate limiting** de `/api/*` (necesita un store compartido, p.ej. Upstash Redis; ver TODO en `route-helpers.ts`).
4. **Conectar al BFF los endpoints de lectura que ya funcionan**: `ListadoOficinas`/`Cobertura` (mapa y sucursales), `BusquedaCP`, `TipoEnvio`/`TipoEntrega`, `ObtenerHorariosPorCP` — con el mismo patrón de `proxySibox()`. Se podrán ver cuando B1 se resuelva.
5. Mostrar en `/rastreo` la **firma** y quién recibió **solo** cuando exista el endpoint autenticado (hoy se anulan por privacidad).

**B3. Para conectar los endpoints de lectura (contrato ya verificado)** — *sucursales y C.P. ya conectados el 2026-11-17; falta `ObtenerHorariosPorCP`*: `src/lib/api/schemas/catalogos.ts` (con pruebas contra las 71 oficinas reales) contiene los esquemas de `ListadoOficinas`, `BusquedaCP` y `ObtenerHorariosPorCP`. Falta crear las rutas `/api/*` y cambiar los seams (`sucursales.ts`, `codigo-postal.ts`, `recoleccion.ts`). Ojo: `BusquedaCP`/`ObtenerHorariosPorCP` NO devuelven vacío con un CP inexistente (el esquema ya lo trata como "no encontrado"), y `DomiciliosRecoleccionesCliente` ignora `K_ClienteSIBOX` y responde según el token (por eso "Mis direcciones" por persona requiere login por cliente, B2). Poner rate limit antes de abrir esas rutas.

**B2. Auditoría QA pre-Vercel (2026-10-12) — pendientes menores**
- CSP completa con nonce (hoy solo `frame-ancestors`/`form-action`; no se probó una estricta con el mapa de OpenStreetMap).
- Botón de búsqueda del Navbar (lupa) es decorativo: no hace nada.
- Pasos de Costo/Pago: precios y fechas son mock (las fechas ya se calculan desde hoy, pero siguen siendo demo).
- El campo "Descripción del contenido" del paso Confirmar no es obligatorio (confirmar con backend si `wsGeneracionGuiaCliente` lo exige).
- Pruebas E2E automatizadas (Playwright) siguen pendientes.

**C. Antes de producción**
Etiqueta PDF (`Genera_Etiqueta`, decodificar en servidor), pruebas E2E (Playwright),
accesibilidad y rendimiento, monitoreo, URLs/credenciales de producción, repetir
las pruebas de conectividad contra `api.inbox.com.mx`.

---

## 7. Decisiones tomadas (registro)

| Fecha | Decisión | Motivo |
|---|---|---|
| 2026-08-11 | Mapas con Leaflet + OpenStreetMap, sin Google/Mapbox | No depender de cuenta/facturación externa |
| 2026-08-11 | Patrón **seam** (tipo → mock → función async) en todo dato | Conectar el backend sea cambiar un archivo, no los componentes |
| 2026-08-12 | Sin "Iniciar sesión con Google" | No hay OAuth en SIBOX ni en el sitio actual |
| 2026-08-13 | `/envio` protegida por login **demo** (no seguridad real) | Gate de UX hasta que exista sesión en servidor |
| 2026-08-14 | `/perfil` y `/recoleccion` diseñados sin Figma; solo lo respaldado por la API | No inventar features sin endpoint |
| 2026-08-14 | El tab "Chat" del widget es formulario de contacto | No existe endpoint de chat; el sitio actual usa un tercero |
| 2026-08-20 | **BFF obligatorio**: SIBOX no soporta CORS | El navegador no puede llamarla; además oculta credenciales |
| 2026-08-25 | `Login` = **cuenta de servicio única** del sitio (confirmado por el cliente) | El BFF hace login una vez y reutiliza el token |
| 2026-09-23 | Whitelist del cliente es **por IP**; IP fija vía proxy en VPS, no Vercel Static IPs | $100/mes no aceptable |
| 2026-10-02 | Token de `Login` en `resp.token`; BFF lo lee ahí y expone `K_Cliente` de servicio | Forma real distinta del PDF |
| 2026-10-07 | **Comprar una guía NO requiere registro** (invitado); recolecciones **sí** | Regla del cliente; no frenar la venta |
| 2026-10-12 | Rastreo con **interruptor demo/real** (`NEXT_PUBLIC_SIBOX_REAL=1`); por defecto demo con aviso visible | El sitio/previews deben funcionar mientras Cloudflare bloquee (B1); el plan pide identificar los datos simulados. Es un flag de comportamiento, no un secreto |
| 2026-10-12 | Al elegir un contacto en *Confirmar* se **conserva el C.P. cotizado** y se avisa si difiere | El precio ya se calculó con ese C.P.; no cambiarlo en silencio |
| 2026-10-12 | El BFF **anula** nombres, quién recibió, firma, coordenadas y `Observaciones` del rastreo público | Reglas de seguridad 3 y 7: la API los devuelve con solo conocer la guía |
| 2026-10-12 | Errores internos de SIBOX **nunca** llegan al navegador (502/503/504 genéricos) | Se vio un error de SQL con nombre de stored procedure |
| 2026-10-20 | CSP estática con `script-src 'self' 'unsafe-inline'` en lugar de nonce | El HTML de Next trae scripts en línea; el nonce obliga a generar todas las páginas en cada visita (sin CDN). Se reevalúa en la Fase 5 |
| 2026-10-20 | El BFF rechaza (403/415) peticiones con `Origin` ajeno o que no sean JSON, y campos extra (400) | Defensa entre sitios y contra colar `K_Cliente`; barato y sin efectos para el sitio |
| 2026-10-20 | Región de Vercel `dfw1` (Dallas) y presupuestos de Lighthouse bloqueantes en CI solo tras unas semanas de estabilidad | El borde de Cloudflare de SIBOX está en Dallas; el laboratorio compartido de CI tiene ruido |
| 2026-10-27 | El BFF resuelve nombres con **IPv4 primero** (`dns.setDefaultResultOrder("ipv4first")` en `instrumentation.ts`) | Cloudflare de SIBOX autoriza por IP y solo está autorizada la IPv4; las IPv6 temporales cambian y no conviene que el cliente las mantenga |
| 2026-11-17 | Un solo interruptor demo/real (`NEXT_PUBLIC_SIBOX_REAL`, `lib/modo-datos.ts`) para rastreo, sucursales y C.P. En modo demo la interfaz arranca con la muestra al instante (mismo HTML en servidor y navegador); en modo real pide al BFF, comparte la lista entre mapa y listado, y no recuerda un fallo (el siguiente intento vuelve a pedir) | Evita un interruptor por dato; el modo demo y las E2E no cambian |
| 2026-11-17 | Un C.P. que no se pudo consultar (error) se distingue de uno que no existe (`null`) en el seam; los formularios hoy tratan ambos como "no encontrado" | El caso de error es raro y el usuario puede reintentar saliendo y entrando del campo; mejorar el mensaje queda como detalle |
| siempre | `procesarPago()` **nunca** se conecta a una pasarela sin decisión explícita | Pagos bloqueados por backend |

---

## 8. Reglas innegociables (resumen — detalle en `CLAUDE.md` §5)

1. **Nada de credenciales/token/URLs sensibles en el navegador.** Todo pasa por
   Route Handlers (`src/app/api/**`) usando `src/lib/api/sibox-client.ts`.
   Nunca `NEXT_PUBLIC_*` para esto.
2. **Credenciales solo en `.env.local`** (ignorado por git). Jamás en el repo, en
   docs, en commits ni en chats.
3. **Datos de terceros**: el rastreo es público por número de guía; lo que se
   devuelva debe pasar por los esquemas "públicos" que anulan datos personales.
4. **Validar con Zod** request y respuesta en el BFF; recalcular precios en
   servidor; autorizar por objeto (un `K_ClienteSIBOX` recibido del navegador
   nunca se confía).
5. **Patrón seam** para todo dato; los componentes nunca importan mocks.
6. **No poner login obligatorio en el flujo de compra.**
7. **Todo texto de UI en español.** Tokens de `globals.css`, nada de colores
   sueltos. Reusar antes de crear (ver `CLAUDE.md` §2 y §9).
8. **Antes de cada commit**: `npx tsc --noEmit`, `npm run lint`, `npm test`
   (y `npm run build` si se tocó configuración/rutas).

---

## 9. Retomar en otra sesión o en otra computadora

```bash
git clone https://github.com/JorgeVexus/Inbox.git && cd Inbox
npm install                      # Node >= 20.9
cp .env.example .env.local       # y llenar SIBOX_SERVICE_USER / SIBOX_SERVICE_PASSWORD
npm run dev                      # http://localhost:3000
npx tsc --noEmit && npm run lint && npm test
```

- **Credenciales**: la contraseña de la cuenta de servicio de pruebas **no está
  en el repo** (a propósito). Pídela por un canal seguro (gestor de contraseñas)
  a quien la recibió del cliente. Usuario de pruebas: `TESTWB2025`.
- **IP**: la IP whitelisteada es la de la PC donde se desarrolló
  (`187.189.155.14`, dinámica). Desde otra red, `curl` a la API **no** pasará
  hasta que esa IP también se agregue (el cliente acepta varias).
- **Documentación fuera del repo** (`../Documentacion/`, **no está en git**): el
  PDF de la API, el plan de desarrollo y el doc de pantallas. **Riesgo**: si se
  pierde esa carpeta, se pierde la fuente de verdad del contrato de la API. Guarda
  una copia en un lugar privado compartido.
- **Probar la API a mano** (Cloudflare exige `curl` o headers de navegador):
  hacer `POST /Login`, tomar `resp.token`, y mandarlo como
  `Authorization: Bearer <token>`. Headers usados: `User-Agent` de Chrome,
  `Origin` y `Referer` = la URL base.
- **Archivos locales no versionados**: `.env.local`, `GUIA_PRUEBAS.md`,
  `.scratch/` (borradores), `.worktrees/`.
- **Agentes de IA**: `CLAUDE.md` importa este índice y `AGENTS.md`; leer ambos.
  Next.js 16 tiene cambios incompatibles: ante la duda, consultar
  `node_modules/next/dist/docs/`.

---

## 10. Mapa de documentos

| Documento | Para qué | Cuándo leerlo |
|---|---|---|
| **`INDICE_MAESTRO.md`** (este) | Estado, bloqueos, qué sigue, decisiones | **Siempre primero** |
| `CLAUDE.md` | Reglas técnicas completas, seguridad, estado detallado por feature, hallazgos de API con notas | Antes de tocar código |
| `NOTAS_PROYECTO.md` | Síntesis autocontenida para cualquier agente/persona, notas de proceso (Figma→código, trucos del navegador) | Onboarding profundo |
| `AGENTS.md` | Aviso de Next.js 16 (lo regenera `next dev`; no borrar) | Agentes |
| `docs/mensajes/` | Mensajes ya redactados para el cliente | Al contactar al cliente |
| **`docs/GO_NO_GO.md`** | **Decisión Go / No-Go, tablero de criterios, camino a producción, firmas** | **Antes de cualquier lanzamiento** |
| `docs/fases/REVISION_360_FASES.md` | Bitácora de la revisión 360° (fases 0–7) | Para saber qué se midió, corrigió y qué falta |
| `docs/DESPLIEGUE.md` · `docs/RUNBOOKS.md` | Variables, publicación, corte, y qué hacer cuando algo falla | Al desplegar y en incidentes |
| `docs/adr/` · `docs/DICCIONARIO_SEAMS.md` · `docs/PRUEBAS.md` | Decisiones de arquitectura, qué dato viene de dónde, cómo probar | Al tocar o conectar código |
| `docs/legal/` · `docs/uat/` | Borradores para Legal; kit de pruebas con usuarios | Antes de lanzar |
| `CONTRIBUTING.md` | Cómo trabajar en el repo | Al incorporarse |
| `docs/superpowers/` | Spec y plan de `/envio` (histórico) | Contexto de esa feature |
| `GUIA_PRUEBAS.md` (local, ignorado) | Datos y pasos para probar la demo | Probar manualmente |
| `../Documentacion/*` (fuera del repo) | PDF de la API, plan de 8 semanas, doc de pantallas | Contrato de la API y alcance |
| Figma `uET8lmz7lTswi429zz8n8C` | Diseños (Home `672:18493`) | Pantallas nuevas |

---

## 11. Bitácora de sesiones (la más reciente arriba)

- **2026-11-17 — Sucursales y código postal conectados al BFF (A1 y A2).** Rutas `/api/sucursales` (`ListadoOficinas`) y `/api/codigo-postal` (`BusquedaCP`) con `proxySibox()`: esquemas estrictos de entrada (el navegador solo manda `{}` y `{ CP }`), límite 30/min por IP, respuesta ya limpia. Seams reescritos (`cargarSucursales()` con caché por visita que no guarda fallos; `buscarCodigoPostal()` que distingue "no existe" de "falló"), hook `useSucursales()` y estados de carga/error con "Reintentar" en el mapa y el listado. Interruptor demo/real unificado en `lib/modo-datos.ts`. Verificado con SIBOX real: 71 oficinas, mapa con 71 indicadores, Tamaulipas 43 destinos, C.P. 64349 con 24 colonias, C.P. inexistente → 404, formato inválido → 400, estado de error con un 429 real y recuperación con "Reintentar". **Además:** `next build` se negó a continuar con Next 16.4.3 por una vulnerabilidad moderada nueva (16.2.0–16.4.4: caché `use cache`/`unstable_cache`; el proyecto no usa esas funciones) → **16.4.6**, 0 vulnerabilidades. Corregido el comentario obsoleto de `sibox-client.ts` que aún atribuía B1 a la huella TLS. 234 pruebas unitarias (+24) y 240 E2E en Chrome y WebKit sin fallos. Siguiente: `ObtenerHorariosPorCP` (B2) y producción.

- **2026-10-27 — B1 RESUELTO.** El cliente respondió que el Ray ID `a4d8f1e4ba24e93e` salió por una **IPv6** (`2806:2f0:6620:1f45:…`), no por la IPv4 autorizada, y ajustó la regla de `/Login` para ambas. Probado desde Node con `family` forzada: **IPv4 → 200 en Login, wsRastreo y BusquedaCP; IPv6 → 403** (también con la IPv6 actual de esta máquina, distinta de la que ellos vieron, lo que confirma que las IPv6 temporales cambian). **Se corrige un diagnóstico propio erróneo** ("huella TLS"). Fix: `src/instrumentation.ts` fuerza IPv4 primero (+2 pruebas, escenario R2 del simulacro). Verificado: BFF real con las 4 guías de prueba (200, datos personales anulados; inexistente 404) y `/rastreo` con `NEXT_PUBLIC_SIBOX_REAL=1` mostrando datos reales. **Además:** `npm audit` reportó una vulnerabilidad **crítica nueva en Next 16.4.0** (RCE en el optimizador de imágenes con SVG, DoS en Server Actions, RCE en `use cache`; publicada tras el 20-oct) → actualizado a **16.4.3**, 0 vulnerabilidades. Efecto en el Go / No-Go: B1 ya no es un alto abierto (ver acta). Siguiente: mensaje al cliente (`docs/mensajes/2026-10-27-cliente.md`), conectar endpoints de lectura y probar producción.

- **2026-10-20 — Revisión 360°, Fase 7 (cierre): decisión recomendada GO para demostración protegida / NO-GO para producción** (`docs/GO_NO_GO.md`): re-ejecución completa con el nuevo `npm run qa:todo` (tipos, ESLint 0 errores, 208 pruebas, 0 código muerto, duplicación 1.60 %, 0 vulnerabilidades de producción, semgrep 0, Lighthouse en presupuesto, simulacro 3/3) y **3 corridas seguidas de 484 casos E2E sin reintentos (481 pasan, 0 fallan)**. Tablero: 1 verde, 5 amarillos, 4 rojos (hallazgos altos abiertos B1/B8/B12, contenido y legal, operación sin ensayar, UAT). Fases 3 y 4 **no ejecutadas** (esperan Cloudflare y Figma Dev Mode): la decisión se repite al hacerlas. Camino de 14 pasos a producción en el acta §4. Siguiente: enviar el mensaje al cliente (B1 + textos legales + contenido).

- **2026-10-20 — Revisión 360°, Fase 6 (operación, legal y UAT) preparada** (`docs/fases/REVISION_360_FASES.md`, Fase 6): `/api/salud`, `X-Request-Id` y registros JSON; SIBOX inalcanzable ahora responde 503 (el simulacro local `npm run qa:simulacro` lo encontró); aviso de privacidad corto en los 7 formularios con datos personales; `docs/RUNBOOKS.md`, `docs/DESPLIEGUE.md` (variables y checklist de corte), 9 ADR, diccionario de seams, guía de pruebas, `CONTRIBUTING.md`, borradores legales (`docs/legal/`) y kit de UAT con SUS (`docs/uat/`). Onboarding mecánico ≈ 3 min. **Sin ejecutar** (requieren personas o Vercel): UAT, revisión legal, rollback real, monitores. Nuevo B14. Siguiente: 7 (corte intermedio) o 3/4 cuando se destraben.

- **2026-10-20 — Revisión 360°, Fase 5 (rendimiento y SEO) completada** (`docs/fases/REVISION_360_FASES.md`, Fase 5; se hizo antes que la 3 y la 4, que dependen de Cloudflare y de Figma): Lighthouse móvil con presupuestos (`npm run qa:lighthouse`, también en CI sin bloquear): las 6 rutas públicas ≥ 93 en Rendimiento y SEO 100; `/rastreo` pasó de 71 a 95 (CLS 0.646 → 0). JS de Home 205 → 177 KB (Zod ya no se descarga en todo el sitio), fotos del banner bajo demanda, logos de 626/517 KB a 12/9 KB, caché de estáticos, `vercel.json` (región `dfw1`), migas de pan JSON-LD, `lang=es-MX`, 23 pruebas E2E de SEO, prueba de carga (900–1 200 peticiones/s sin errores). LCP con limitación real 1.8–2.6 s (objetivo 2.5 s: 4 de 6 rutas; confirmar con datos de campo). Plan de analítica e inventario de contenido provisional (nuevo B13). Siguiente: 6 (legal/operación), o 3 y 4 cuando se destraben.

- **2026-10-20 — Revisión 360°, Fase 2 (seguridad) completada** (`docs/fases/REVISION_360_FASES.md`, Fase 2): semgrep 0 hallazgos, historial de git sin secretos, `npm audit` de producción 0. Corregido: límite de peticiones en el BFF (429 + `Retry-After`, 30/min en rastreo; **solo en memoria, ver B12**), CSP completa, defensa entre sitios (`Origin` + `application/json`), esquemas estrictos, bitácora con datos personales enmascarados, solo HTTPS hacia SIBOX, vitest 5 (sin críticas). Archivos listos para activar en GitHub: gitleaks, CodeQL, Dependabot, CODEOWNERS. 204 pruebas unitarias. Siguiente: Fase 3.

- **2026-10-20 — Revisión 360°, Fase 1 completada** (`docs/fases/REVISION_360_FASES.md` (Fase 1)): TypeScript con 8 banderas estrictas y ESLint con a11y estricta + seguridad + calidad (53 hallazgos → 0 errores, 12 avisos de complejidad/tamaño como deuda visible); knip limpio; duplicación 2.46 % → 1.84 %; `ModalShell` (5 modales), `PantallaSinSesion` (3 páginas), `step-pago` 759 → 385 líneas (+ `lib/tarjeta.ts`), `cobertura`, `hero` divididos; 181 pruebas unitarias (+26) con piso de cobertura (`src/lib` ≥ 88 %) exigido en CI. Siguiente: Fase 2 (seguridad).

- **2026-10-20 — Revisión 360°, Fase 0 completada** (`docs/fases/REVISION_360_FASES.md` (Fase 0), plan en `docs/PLAN_REVISION_360.md`): herramientas de calidad instaladas (knip, jscpd, madge, cspell, html-validate, prettier, cobertura), CI de GitHub Actions definida, línea base en `docs/qa-baseline/` (cobertura global 15.8 %, BFF 94 %; duplicación 2.46 %; 0 ciclos; JS 200–250 KB por ruta). Se corrigieron 3 defectos de HTML (div en button, region→section, clase de color duplicada que impedía el naranja del selector de ciudad). Corregida la referencia errónea a Webflow. Siguiente: Fase 1.

- **2026-10-20 — B1 reverificado: SIGUE BLOQUEADO.** Cliente avisó que hicieron un cambio en Cloudflare. Desde la IP `187.189.155.14` (confirmada vigente): `curl` pasa (HTTP 200, Ray `a4d8f1c9dcfab476-DFW`), Node `fetch` y `https.request` reciben 403 `cf-mitigated: challenge` (Ray `a4d8f1e4ba24e93e-DFW`), 4 de 4 intentos; `api.inbox.com.mx` (producción) igual. La regla no aplica al cliente Node o no está en la zona/host correcto. Mensaje de seguimiento al cliente redactado en la conversación.

- **2026-10-12 (sesión 3, parte 5 — QA analista, ronda 4)** — Reporte completo en `docs/REPORTE_QA.md` (51 hallazgos, 49 corregidos). Nuevo: axe-core (0 violaciones), SEO (metadatos por página, Open Graph, JSON-LD, respaldo de `SITE_URL` con variables de Vercel), `autocomplete` en todos los formularios, `prefers-reduced-motion`, moneda `$1,234.50`, "Último estado" y Reintentar en rastreo, `/rastreo` con contenido sin JavaScript. Brechas frente al plan: etiqueta PDF, catálogo SAT, historial de recolecciones, sucursal más cercana, sesión expirada, rate limiting, Sentry. Figma no verificado (requiere Dev Mode). E2E: 360 casos, 356 pasan.

- **2026-10-12 (sesión 3, parte 4 — E2E y robustez)** — Suite Playwright en `e2e/` (`npm run build && npm run test:e2e`): 248 pasan en 4 navegadores. Encontró y se corrigió: desbordes a 320 px y a 1280 px (con barra de scroll), y datos locales corruptos / almacenamiento bloqueado que tumbaban /perfil y /cotizar (`src/lib/almacen-schemas.ts`). Carga del BFF: 3000 peticiones/300 simultáneas sin caídas, **sin límite de peticiones (pendiente)**. Reporte completo en `docs/REPORTE_SESION_2026-10-12.md`.

- **2026-10-12 (sesión 3, parte 3 — QA módulo por módulo)** — Revisión de M1–M13 (ver `docs/QA_MODULO_POR_MODULO.md`). BFF probado contra la API real con un puente local (curl) porque Cloudflare sigue bloqueando a Node: 1 solo Login con 15 peticiones simultáneas, datos personales siempre en null. Contrato real fijado en `schemas/catalogos.ts`. Corregidos: parser de horarios (12 de 42 textos reales mostraban "Cerrado" sin saberlo), desbordes a 1024 px en cotizador/somos/navbar con sesión, controles muertos, límite de 10 guías, modales con foco atrapado, foco visible, páginas legales 404, CLS 0.39→0 en /cotizar (Lighthouse móvil: 95/100/100/100), mapa perezoso. Nuevos bloqueos B10 (contenido del cliente) y B11 (teselas del mapa). 147 tests.

- **2026-10-12 (sesión 3, parte 2 — correcciones de la auditoría)** — Probado en navegador con
  casos hostiles. Corregido: validación real (CP de 5 dígitos solo numérico, peso/medidas > 0,
  teléfono 10 dígitos, correo, RFC con formato, tarjeta con Luhn + vencimiento) con botones
  `disabled` de verdad (antes solo `pointer-events-none`: se podían activar con Enter → doble envío);
  errores de red que dejaban "Generando…"/"Procesando…" para siempre (guía, pago, facturación,
  recolección, contactos, direcciones, soporte, chat); fechas de entrega fijas ("02 de agosto") →
  calculadas desde hoy; recolección permitía ventanas de hoy ya pasadas y ignoraba la hora límite
  de captura; archivo de constancia ≤ 5 MB; modales con `role="dialog"` y Escape; menú móvil con
  `aria-expanded` y Escape; etiquetas accesibles en todos los campos; pines del mapa con nombre;
  imágenes pesadas (4–9 MB) → WebP de ~150 KB (originales en `../originales-imagenes`, fuera del
  repo); `sitemap.xml` y `robots.txt` (requieren `SITE_URL` en Vercel). Nuevos bloqueos B8 y B9.
  107 tests.

- **2026-10-12 (sesión 3, auditoría QA pre-Vercel)** — Next 16.4.0 (parche RCE), headers
  de seguridad (`next.config.ts`), blindaje del BFF (login single-flight + enfriamiento,
  límite de body, regex de guía, errores genéricos), privacidad en rastreo público, 100 tests.
  Corregido: fecha de `/recoleccion` se adelantaba un día después de las 6 pm (UTC vs local),
  `<main>` anidado en 4 vistas, h1 en `/cotizar` y `/cobertura`, `not-found`/`error`/`robots`,
  títulos por página. **Pendiente de la auditoría**: aria-label en ~10 inputs/selects por página,
  nombre accesible de pines Leaflet, sitemap, comprimir imágenes pesadas (about-truck 8.9 MB),
  pruebas interactivas restantes, commit+push.
  *(Actualización misma sesión: todo lo anterior ya está hecho salvo CSP/E2E.)*

- **2026-10-12 (sesión 2)** — Modo demo/real del rastreo (con aviso en
  `/rastreo`); agenda de **Contactos** en `/perfil` y selector en *Confirmar*
  (mock); 84 tests. Se explica el flujo Vercel preview → producción al dueño del
  proyecto (primera vez con un sistema así). Pendiente: desplegar a Vercel.
- **2026-10-12** — Retomo tras ~10 días. Guías de prueba reales: se corrigió el
  timeline (LISTO PARA ENTREGAR se veía "Entregado") y se cerró una **fuga de
  datos personales** del rastreo. Auditoría completa del proyecto; probados 6
  endpoints más (hallazgo B3). Timeout de 20 s y errores internos ocultos en el
  BFF. Reglas del cliente (invitado/registro). Se crea este índice y el mensaje
  al cliente.
- **2026-10-02** — Credencial de servicio recibida: primera prueba real exitosa.
  BFF corregido (token en `resp.token`), `/rastreo` conectado, detección del
  bloqueo de Cloudflare (B1).
- **2026-09-23** — Cliente pide origen/IP para whitelist; evaluación de Vercel
  Static IPs ($100/mes) vs proxy en VPS.
- **2026-08-25** — Esqueleto del BFF; cliente confirma que `Login` es cuenta de
  servicio única; placeholders de cuenta.
- **2026-08-20** — Pruebas reales de `Login`/`wsRastreo`: sin CORS, sobre
  `{resp}` universal.
- **2026-08-14** — `/envio` (hecho por fuera), `/soporte`, `/perfil`,
  `/recoleccion`; ajustes de z-index; `NOTAS_PROYECTO.md`.
- **2026-08-11 → 08-13** — Home, Navbar/Footer, mapa Leaflet, chat flotante,
  login demo, `/cotizar`, facturación, `/rastreo`, `/somos`, `/cobertura`,
  Vitest (33 commits el 13).
