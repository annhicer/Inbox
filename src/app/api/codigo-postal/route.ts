import { LIMITES } from "@/lib/api/rate-limit";
import { proxySibox } from "@/lib/api/route-helpers";
import { busquedaCpRequestSchema, busquedaCpResponseSchema } from "@/lib/api/schemas/catalogos";

/** SIBOX tiene un tope propio de 20 s (sibox-client.ts); la función debe poder esperarlo y responder el 504 limpio. */
export const maxDuration = 25;

/**
 * `BusquedaCP`. El navegador solo manda `{ CP }` (5 dígitos, sin centinelas). SIBOX no regresa
 * vacío para un CP inexistente: el esquema de respuesta lo detecta y entrega `[]` (no encontrado).
 */
export async function POST(request: Request) {
  return proxySibox(request, {
    endpoint: "/BusquedaCP",
    requestSchema: busquedaCpRequestSchema,
    responseSchema: busquedaCpResponseSchema,
    notFoundMessage: "No encontramos ese código postal.",
    genericErrorMessage: "Error al consultar el código postal.",
    limite: LIMITES.codigoPostal,
  });
}
