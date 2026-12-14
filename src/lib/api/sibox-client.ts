/**
 * Cliente interno server-only para hablar con la API de SIBOX. Solo debe
 * importarse desde Route Handlers (`src/app/api/**\/route.ts`) -- nunca
 * desde un componente cliente ni desde un seam de `src/lib/*.ts` que corra
 * en el navegador.
 *
 * Confirmado con pruebas reales (ver NOTAS_PROYECTO.md / CLAUDE.md):
 * - El sobre de respuesta es universal: {"resp":{"result":0|1,"data":...}}.
 *   El PDF documenta excepciones ({"success","mensaje","data"}) para Login y
 *   Cobertura, pero no se observaron en la practica -- se tolera ese formato
 *   por seguridad, no porque se haya confirmado que hace falta.
 * - Login es una cuenta de servicio unica para todo el sitio (confirmado
 *   por el cliente 2026-08-25), no una cuenta por cliente final.
 * - apitest.inbox.com.mx no soporta CORS y esta detras de Cloudflare
 *   (managed challenge sin headers de navegador) -- de ahi los headers
 *   User-Agent/Origin/Referer abajo. Pendiente confirmar con el cliente si
 *   produccion tiene la misma proteccion y si hace falta whitelistear la IP
 *   del servidor o algo equivalente.
 */

type SiboxEnvelopeOk<T> = { resp: { result: 0; data: T } };
type SiboxEnvelopeErr = { resp: { result: number; data: string } };
type SiboxLegacyEnvelope<T> = { success: boolean; mensaje: string; data: T };

export class SiboxApiError extends Error {
  constructor(
    message: string,
    public readonly endpoint: string,
  ) {
    super(message);
    this.name = "SiboxApiError";
  }
}

/**
 * Cloudflare (delante de SIBOX) respondio con su reto anti-bot en vez de la
 * API. Cloudflare autoriza por IP: una peticion que sale por una IP no
 * permitida (p. ej. una IPv6 cuando solo la IPv4 esta autorizada) recibe el
 * reto aunque lleve los mismos headers que una que pasa. No se arregla
 * agregando headers: el BFF fuerza IPv4 (instrumentation.ts) y la IP de salida
 * debe estar permitida en Cloudflare (ver docs/RUNBOOKS.md).
 */
export class SiboxBlockedError extends SiboxApiError {
  constructor(endpoint: string) {
    super(
      `Cloudflare bloqueo la peticion a ${endpoint} (reto anti-bot). La IP/cliente del servidor no esta permitido en Cloudflare.`,
      endpoint,
    );
    this.name = "SiboxBlockedError";
  }
}

/** Lee el JSON de la respuesta, o lanza SiboxBlockedError si llego el reto HTML de Cloudflare. */
async function readJson(res: Response, endpoint: string): Promise<unknown> {
  const contentType = res.headers.get("content-type") ?? "";
  if (res.headers.get("cf-mitigated") === "challenge" || !contentType.includes("json")) {
    throw new SiboxBlockedError(endpoint);
  }
  return res.json();
}

class SiboxConfigError extends Error {
  constructor(missingVar: string, motivo = "Falta configurar") {
    super(`${motivo} ${missingVar} -- ver .env.example. El BFF no puede autenticar contra SIBOX sin esto.`);
    this.name = "SiboxConfigError";
  }
}

function getBaseUrl(): string {
  const url = process.env.SIBOX_API_BASE_URL;
  if (!url) throw new SiboxConfigError("SIBOX_API_BASE_URL");
  // La credencial de servicio viaja en cada Login: solo por HTTPS (HTTP únicamente hacia localhost, para pruebas).
  let destino: URL;
  try {
    destino = new URL(url);
  } catch {
    throw new SiboxConfigError("SIBOX_API_BASE_URL", "No es una URL válida:");
  }
  const local = destino.hostname === "localhost" || destino.hostname === "127.0.0.1";
  if (destino.protocol !== "https:" && !(local && destino.protocol === "http:")) {
    throw new SiboxConfigError("SIBOX_API_BASE_URL", "Debe usar https://");
  }
  return url.replace(/\/+$/, "");
}

function getServiceCredentials(): { usuario: string; password: string } {
  const usuario = process.env.SIBOX_SERVICE_USER;
  const password = process.env.SIBOX_SERVICE_PASSWORD;
  if (!usuario) throw new SiboxConfigError("SIBOX_SERVICE_USER");
  if (!password) throw new SiboxConfigError("SIBOX_SERVICE_PASSWORD");
  return { usuario, password };
}

/** User-Agent que hizo pasar el reto de Cloudflare en las pruebas manuales. */
const BROWSER_LIKE_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

/** Tope por llamada a SIBOX: una API lenta no debe dejar colgado al visitante. */
const TIMEOUT_MS = 20_000;

function buildHeaders(baseUrl: string, token?: string): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": BROWSER_LIKE_USER_AGENT,
    Origin: baseUrl,
    Referer: `${baseUrl}/`,
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function parseEnvelope<T>(json: unknown, endpoint: string): T {
  if (json && typeof json === "object" && "resp" in json) {
    const envelope = json as SiboxEnvelopeOk<T> | SiboxEnvelopeErr;
    if (envelope.resp.result === 0) return envelope.resp.data as T;
    throw new SiboxApiError(String(envelope.resp.data), endpoint);
  }
  if (json && typeof json === "object" && "success" in json) {
    const envelope = json as SiboxLegacyEnvelope<T>;
    if (envelope.success) return envelope.data;
    throw new SiboxApiError(envelope.mensaje, endpoint);
  }
  throw new SiboxApiError(
    `Respuesta con forma desconocida (ni {resp} ni {success}): ${JSON.stringify(json)}`,
    endpoint,
  );
}

/** Datos de la cuenta de servicio que regresa Login (confirmado con la API real). */
export type SiboxCliente = {
  kCliente: number;
  nombre: string;
  kUsuario: number;
};

// Cache de token en memoria del proceso. Vale para el ciclo de vida de una
// instancia del servidor -- en un entorno serverless (Vercel) cada
// invocacion fria vuelve a hacer Login, lo cual esta bien: es una sola
// cuenta de servicio, no hay limite de sesiones conocido documentado.
let cachedSession: { token: string; cliente: SiboxCliente } | null = null;

/**
 * Forma REAL de la respuesta de Login (probada contra apitest 2026-10-02,
 * el PDF documenta otra): el token viene en `resp.token` (hermano de `data`,
 * no dentro), y `data` es un arreglo con los datos de la cuenta:
 *   {"resp":{"result":0,"data":[{"K_Cliente":63105,"D_Cliente":"PAGINA WEB",
 *     "K_Usuario":2782,"RFC":"...","B_Contrato":false}],"token":"eyJ..."}}
 */
async function login(): Promise<{ token: string; cliente: SiboxCliente }> {
  const baseUrl = getBaseUrl();
  const { usuario, password } = getServiceCredentials();

  const res = await fetch(`${baseUrl}/Login`, {
    method: "POST",
    headers: buildHeaders(baseUrl),
    body: JSON.stringify({ Usuario: usuario, Password: password }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  const json = (await readJson(res, "/Login")) as {
    resp?: { result?: number; data?: unknown; token?: string | null };
  };
  const [cuenta] = parseEnvelope<{ K_Cliente: number; D_Cliente: string; K_Usuario: number }[]>(json, "/Login");
  const token = json.resp?.token;
  if (!token || !cuenta) {
    throw new SiboxApiError("Login no regreso token o datos de cuenta.", "/Login");
  }
  return {
    token,
    cliente: { kCliente: cuenta.K_Cliente, nombre: cuenta.D_Cliente, kUsuario: cuenta.K_Usuario },
  };
}

/**
 * Protecciones del Login (auditoria 2026-10-12): sin ellas, si el Login falla
 * (credencial mala, Cloudflare, SIBOX caido), CADA peticion entrante volvia a
 * intentarlo -- un atacante podia hacer que nuestro servidor martillara SIBOX,
 * bloquear la cuenta de servicio por intentos fallidos, o que baneen la IP.
 *  - single-flight: peticiones simultaneas comparten UN solo Login en curso.
 *  - enfriamiento: tras un fallo no se reintenta durante LOGIN_COOLDOWN_MS; se
 *    repite el mismo error de inmediato. (Un error de configuracion no entra.)
 */
const LOGIN_COOLDOWN_MS = 30_000;
let loginEnCurso: Promise<{ token: string; cliente: SiboxCliente }> | null = null;
let ultimoFalloLogin: { en: number; error: unknown } | null = null;

async function getSession(forceRefresh = false) {
  if (cachedSession && !forceRefresh) return cachedSession;
  if (ultimoFalloLogin && Date.now() - ultimoFalloLogin.en < LOGIN_COOLDOWN_MS) {
    throw ultimoFalloLogin.error;
  }
  if (!loginEnCurso) {
    loginEnCurso = login()
      .then((sesion) => {
        cachedSession = sesion;
        ultimoFalloLogin = null;
        return sesion;
      })
      .catch((error: unknown) => {
        if (!(error instanceof SiboxConfigError)) {
          ultimoFalloLogin = { en: Date.now(), error };
        }
        throw error;
      })
      .finally(() => {
        loginEnCurso = null;
      });
  }
  return loginEnCurso;
}

/**
 * Estado grueso de la conexión con SIBOX, para `/api/salud` (sin detalles internos, que son públicos):
 * "ok" = hay sesión; "degradado" = el último Login falló y se está en enfriamiento; "desconocido" =
 * aún no se ha intentado (arranque en frío).
 */
export function estadoSibox(): "ok" | "degradado" | "desconocido" {
  if (ultimoFalloLogin && Date.now() - ultimoFalloLogin.en < LOGIN_COOLDOWN_MS) return "degradado";
  return cachedSession ? "ok" : "desconocido";
}

async function getToken(forceRefresh = false): Promise<string> {
  return (await getSession(forceRefresh)).token;
}

/**
 * K_Cliente de la CUENTA DE SERVICIO del sitio ("PAGINA WEB"), NO el de cada
 * persona. Sirve (a confirmar con backend) para compras como invitado; NO debe
 * usarse en recolecciones, que requieren el K_Cliente propio del cliente
 * registrado (el cliente confirmo 2026-10-07 que viene del registro).
 */
export async function getSiboxCliente(): Promise<SiboxCliente> {
  return (await getSession()).cliente;
}

/**
 * POST autenticado contra un endpoint de SIBOX. Reintenta una vez con un
 * token nuevo si la primera llamada regresa "token expirado"/formato
 * incorrecto -- confirmado que ambos casos dan result:1 con HTTP 401, no
 * hay forma de distinguir "expirado" de "invalido" solo por status code.
 */
export async function siboxPost<T>(endpoint: string, body: unknown): Promise<T> {
  const baseUrl = getBaseUrl();
  const token = await getToken();

  const attempt = async (authToken: string) =>
    fetch(`${baseUrl}${endpoint}`, {
      method: "POST",
      headers: buildHeaders(baseUrl, authToken),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

  let res = await attempt(token);

  if (res.status === 401) {
    const freshToken = await getToken(true);
    res = await attempt(freshToken);
  }

  const json = await readJson(res, endpoint);
  return parseEnvelope<T>(json, endpoint);
}
