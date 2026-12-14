import { LIMITES } from "@/lib/api/rate-limit";
import { proxySibox } from "@/lib/api/route-helpers";
import { oficinasRequestSchema, oficinasResponseSchema } from "@/lib/api/schemas/catalogos";

/** SIBOX tiene un tope propio de 20 s (sibox-client.ts); la función debe poder esperarlo y responder el 504 limpio. */
export const maxDuration = 25;

/**
 * Catálogo público de oficinas (`ListadoOficinas`). El navegador no manda nada (`{}`): el servidor
 * fija el resto del payload. La respuesta ya sale limpia y tipada como `Sucursal[]`.
 */
export async function POST(request: Request) {
  return proxySibox(request, {
    endpoint: "/ListadoOficinas",
    requestSchema: oficinasRequestSchema,
    responseSchema: oficinasResponseSchema,
    notFoundMessage: "No encontramos sucursales.",
    genericErrorMessage: "Error al consultar las sucursales.",
    limite: LIMITES.sucursales,
  });
}
