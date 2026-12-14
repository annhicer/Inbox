import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buscarCodigoPostal, CodigoPostalError } from "./codigo-postal";

const respuesta = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const LEON = { cp: "37545", estado: "GUANAJUATO", ciudad: "LEON", colonias: ["CENTRO"] };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("buscarCodigoPostal (modo real)", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SIBOX_REAL", "1"));

  it("manda solo el C.P. (sin espacios) y regresa el primer resultado", async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuesta({ data: [LEON] }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(buscarCodigoPostal(" 37545 ")).resolves.toEqual(LEON);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/codigo-postal");
    expect(JSON.parse(init?.body)).toEqual({ CP: "37545" });
  });

  it("regresa null (no error) si el C.P. no existe: lista vacia, 404 o 400", async () => {
    for (const r of [respuesta({ data: [] }), respuesta({ error: "x" }, 404), respuesta({ error: "x" }, 400)]) {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(r));
      await expect(buscarCodigoPostal("12345")).resolves.toBeNull();
    }
  });

  it("lanza CodigoPostalError si el servidor falla, para no confundir no existe con fallo", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respuesta({ error: "x" }, 502)));
    await expect(buscarCodigoPostal("37545")).rejects.toBeInstanceOf(CodigoPostalError);
  });

  it("explica el limite de consultas cuando el BFF responde 429", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respuesta({ error: "x" }, 429)));
    await expect(buscarCodigoPostal("37545")).rejects.toThrow("muchas consultas");
  });

  it("lanza CodigoPostalError si no hay red", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(buscarCodigoPostal("37545")).rejects.toBeInstanceOf(CodigoPostalError);
  });
});

describe("buscarCodigoPostal (modo demo)", () => {
  it("no llama al BFF", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const promesa = buscarCodigoPostal("37545");
    await vi.runAllTimersAsync();
    expect((await promesa)?.estado).toBe("GUANAJUATO");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
