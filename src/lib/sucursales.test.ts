import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cargarSucursales, reiniciarCacheSucursales, SucursalesError, sucursalesDemo } from "./sucursales";

const respuesta = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  reiniciarCacheSucursales();
});

describe("cargarSucursales (modo demo)", () => {
  it("entrega la muestra sin tocar la red", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(cargarSucursales()).resolves.toEqual(sucursalesDemo());
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("cargarSucursales (modo real)", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SIBOX_REAL", "1"));

  it("pide al BFF una sola vez por visita y comparte el resultado", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => respuesta({ data: [{ K_Oficina: 7 }] }));
    vi.stubGlobal("fetch", fetchMock);

    const [a, b] = await Promise.all([cargarSucursales(), cargarSucursales()]);
    await cargarSucursales();

    expect(a).toEqual([{ K_Oficina: 7 }]);
    expect(b).toBe(a);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/sucursales");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(init?.body)).toEqual({});
  });

  it("un fallo no se queda en la cache: el siguiente intento vuelve a pedir", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(respuesta({ error: "x" }, 502))
      .mockResolvedValueOnce(respuesta({ data: [{ K_Oficina: 7 }] }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(cargarSucursales()).rejects.toBeInstanceOf(SucursalesError);
    await expect(cargarSucursales()).resolves.toEqual([{ K_Oficina: 7 }]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("explica el limite de consultas cuando el BFF responde 429", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respuesta({ error: "x" }, 429)));
    await expect(cargarSucursales()).rejects.toThrow("muchas consultas");
  });

  it("lanza SucursalesError si no hay red", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(cargarSucursales()).rejects.toThrow("No pudimos conectar");
  });
});
