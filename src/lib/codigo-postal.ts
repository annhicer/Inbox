import { siboxEsDemo } from "@/lib/modo-datos";
import { MOCK_CODIGOS_POSTALES } from "@/lib/mock/codigos-postales";
import type { ResultadoCP } from "@/types/codigo-postal";

/**
 * Seam de `BusquedaCP`: lo comparten todos los formularios que necesitan estado, ciudad y colonias
 * a partir de un C.P. (facturación, domicilio, contacto).
 *
 * - Modo demo: `mock/codigos-postales.ts`, con una espera corta que imita la red.
 * - Modo real (`NEXT_PUBLIC_SIBOX_REAL=1`): `POST /api/codigo-postal` (BFF). El BFF valida el C.P. y
 *   ya descarta las respuestas ambiguas de SIBOX (que no regresa vacío para un C.P. inexistente).
 *
 * Regresa `null` si el C.P. no existe o no tiene forma de C.P. (el formulario ya lo valida);
 * lanza `CodigoPostalError` si no se pudo consultar, para no confundir "no existe" con "falló".
 */
export class CodigoPostalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CodigoPostalError";
  }
}

export async function buscarCodigoPostal(cp: string): Promise<ResultadoCP | null> {
  const limpio = cp.trim();
  if (siboxEsDemo()) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return MOCK_CODIGOS_POSTALES[limpio] ?? null;
  }

  let res: Response;
  try {
    res = await fetch("/api/codigo-postal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ CP: limpio }),
    });
  } catch {
    throw new CodigoPostalError("No pudimos conectar. Revisa tu conexión e intenta de nuevo.");
  }
  // 400 = no tiene forma de C.P. (el BFF lo valida); 404 = SIBOX dijo que no existe. Para la persona, ambos son "no existe".
  if (res.status === 400 || res.status === 404) return null;
  if (res.status === 429) {
    throw new CodigoPostalError("Hiciste muchas consultas seguidas. Espera un momento e intenta de nuevo.");
  }
  if (!res.ok) throw new CodigoPostalError("No pudimos consultar el código postal en este momento.");
  const json = (await res.json()) as { data: ResultadoCP[] };
  return json.data[0] ?? null;
}
