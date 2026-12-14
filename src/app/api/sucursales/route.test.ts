import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const login = () => json({ resp: { result: 0, data: [{ K_Cliente: 1, D_Cliente: "X", K_Usuario: 2 }], token: "t" } });

const OFICINA = {
  K_Oficina: "7",
  D_Oficina: "ALDAMA",
  C_Oficina: "ALD",
  K_Estado: "28",
  C_Estado: "TAM",
  K_Ciudad: "39",
  D_Ciudad: "ALDAMA",
  Calle: "CARR. KM 36",
  Codigo_Postal: "89670",
  Telefono: "836 274 0862",
  B_Ocurre: "SI",
  B_Frontera: "NO",
  Latitud: "22.9",
  Longitud: "-98.0",
  Observaciones: "Lunes a Viernes 09:00 a 18:00",
};

async function pedir(cuerpo: unknown, respuestaSibox: Response) {
  vi.resetModules();
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(login()).mockResolvedValueOnce(respuestaSibox);
  vi.stubGlobal("fetch", fetchMock);
  const { POST } = await import("./route");
  const res = await POST(
    new Request("http://localhost/api/sucursales", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "10.0.0.1" },
      body: JSON.stringify(cuerpo),
    }),
  );
  return { res, fetchMock };
}

describe("POST /api/sucursales", () => {
  beforeEach(() => {
    process.env.SIBOX_API_BASE_URL = "https://apitest.example.mx";
    process.env.SIBOX_SERVICE_USER = "u";
    process.env.SIBOX_SERVICE_PASSWORD = "p";
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("entrega las oficinas limpias y tipadas, y llama a ListadoOficinas con el payload fijado por el servidor", async () => {
    const { res, fetchMock } = await pedir({}, json({ resp: { result: 0, data: [OFICINA] } }));
    expect(res.status).toBe(200);
    const { data } = (await res.json()) as { data: Record<string, unknown>[] };
    expect(data[0]).toMatchObject({
      K_Oficina: 7,
      D_Estado: "TAMAULIPAS",
      B_Ocurre: true,
      tipo: "sucursal",
      Latitud: 22.9,
    });
    const [url, init] = fetchMock.mock.calls[1] ?? [];
    expect(String(url)).toBe("https://apitest.example.mx/ListadoOficinas");
    expect(JSON.parse(String(init?.body))).toMatchObject({ K_Oficina: "", K_Estado: "", Mensaje: "" });
  });

  it("rechaza con 400, sin llamar a SIBOX, un cuerpo con campos extra (el navegador no decide el payload)", async () => {
    const { res, fetchMock } = await pedir({ K_Estado: "28" }, json({ resp: { result: 0, data: [] } }));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("responde 502 genérico si SIBOX regresa una forma inesperada", async () => {
    const { res } = await pedir({}, json({ resp: { result: 0, data: [{ K_Oficina: "x" }] } }));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "SIBOX regreso datos con una forma inesperada." });
  });

  it("limita a 30 peticiones por minuto por IP", async () => {
    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn<typeof fetch>());
    const { POST } = await import("./route");
    const pedirUna = () =>
      POST(
        new Request("http://localhost/api/sucursales", {
          method: "POST",
          headers: { "content-type": "application/json", "x-real-ip": "10.9.9.9" },
          // Responde 400 de inmediato: lo que se prueba es el límite, no a SIBOX.
          body: JSON.stringify({ extra: 1 }),
        }),
      );
    for (let i = 0; i < 30; i++) expect((await pedirUna()).status).toBe(400);
    const bloqueada = await pedirUna();
    expect(bloqueada.status).toBe(429);
    expect(Number(bloqueada.headers.get("Retry-After"))).toBeGreaterThan(0);
  });
});
