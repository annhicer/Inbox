import { siboxEsDemo } from "@/lib/modo-datos";
import { MOCK_SUCURSALES } from "@/lib/mock/sucursales";
import type { Sucursal } from "@/types/sucursal";

/**
 * Seam de `ListadoOficinas`: la única función por la que la interfaz pide las sucursales.
 *
 * - Modo demo: la muestra de `mock/sucursales.ts`, al instante.
 * - Modo real (`NEXT_PUBLIC_SIBOX_REAL=1`): `POST /api/sucursales` (BFF). La lista cambia muy poco,
 *   así que se pide una vez por visita y se comparte entre el mapa y el listado de la Home.
 *
 * Distingue "no pudimos cargar" (lanza `SucursalesError`, la interfaz ofrece reintentar) de una
 * lista vacía. Un fallo no se guarda en la caché: el siguiente intento vuelve a pedirla.
 */
export class SucursalesError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SucursalesError";
  }
}

/** Lo que se muestra de inmediato en modo demo (la interfaz arranca ya con datos, sin parpadeo de carga). */
export function sucursalesDemo(): Sucursal[] {
  return MOCK_SUCURSALES;
}

let enCurso: Promise<Sucursal[]> | null = null;

async function pedirAlBff(): Promise<Sucursal[]> {
  let res: Response;
  try {
    res = await fetch("/api/sucursales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
  } catch {
    throw new SucursalesError("No pudimos conectar. Revisa tu conexión e intenta de nuevo.");
  }
  if (res.status === 429) {
    throw new SucursalesError("Hiciste muchas consultas seguidas. Espera un momento e intenta de nuevo.");
  }
  if (!res.ok) throw new SucursalesError("No pudimos cargar las sucursales en este momento. Intenta de nuevo.");
  const json = (await res.json()) as { data: Sucursal[] };
  return json.data;
}

export function cargarSucursales(): Promise<Sucursal[]> {
  if (siboxEsDemo()) return Promise.resolve(sucursalesDemo());
  if (!enCurso) {
    enCurso = pedirAlBff().catch((error: unknown) => {
      enCurso = null; // un fallo no se recuerda
      throw error;
    });
  }
  return enCurso;
}

/** Solo para pruebas: vacía la caché de la visita. */
export function reiniciarCacheSucursales(): void {
  enCurso = null;
}

export function getEstados(sucursales: Sucursal[]) {
  const map = new Map<number, { K_Estado: number; D_Estado: string }>();
  for (const s of sucursales) {
    if (!map.has(s.K_Estado)) {
      map.set(s.K_Estado, { K_Estado: s.K_Estado, D_Estado: s.D_Estado });
    }
  }
  return [...map.values()].sort((a, b) => a.D_Estado.localeCompare(b.D_Estado));
}

export function getCiudades(sucursales: Sucursal[], kEstado?: number) {
  const map = new Map<number, { K_Ciudad: number; D_Ciudad: string }>();
  for (const s of sucursales) {
    if (kEstado !== undefined && s.K_Estado !== kEstado) continue;
    if (!map.has(s.K_Ciudad)) {
      map.set(s.K_Ciudad, { K_Ciudad: s.K_Ciudad, D_Ciudad: s.D_Ciudad });
    }
  }
  return [...map.values()].sort((a, b) => a.D_Ciudad.localeCompare(b.D_Ciudad));
}
