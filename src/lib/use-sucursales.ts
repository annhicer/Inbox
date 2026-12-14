"use client";

import { useCallback, useEffect, useState } from "react";
import { siboxEsDemo } from "@/lib/modo-datos";
import { cargarSucursales, SucursalesError, sucursalesDemo } from "@/lib/sucursales";
import type { Sucursal } from "@/types/sucursal";

export type EstadoSucursales =
  | { tipo: "cargando"; sucursales: Sucursal[] }
  | { tipo: "listo"; sucursales: Sucursal[] }
  | { tipo: "error"; sucursales: Sucursal[]; mensaje: string };

/**
 * Sucursales para el mapa y el listado. En modo demo arranca ya con la muestra (mismo HTML en el
 * servidor y en el navegador, sin parpadeo). En modo real arranca "cargando" y pide al BFF.
 */
export function useSucursales(): EstadoSucursales & { reintentar: () => void } {
  const [estado, setEstado] = useState<EstadoSucursales>(() =>
    siboxEsDemo() ? { tipo: "listo", sucursales: sucursalesDemo() } : { tipo: "cargando", sucursales: [] },
  );
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (siboxEsDemo()) return;
    let vigente = true;
    cargarSucursales().then(
      (sucursales) => {
        if (vigente) setEstado({ tipo: "listo", sucursales });
      },
      (error: unknown) => {
        if (!vigente) return;
        const mensaje =
          error instanceof SucursalesError ? error.message : "No pudimos cargar las sucursales. Intenta de nuevo.";
        setEstado({ tipo: "error", sucursales: [], mensaje });
      },
    );
    return () => {
      vigente = false;
    };
  }, [intento]);

  const reintentar = useCallback(() => {
    setEstado({ tipo: "cargando", sucursales: [] });
    setIntento((n) => n + 1);
  }, []);

  return { ...estado, reintentar };
}
