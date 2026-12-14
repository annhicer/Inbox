import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const login = () => json({ resp: { result: 0, data: [{ K_Cliente: 1, D_Cliente: "X", K_Usuario: 2 }], token: "t" } });

const fila = (cp: string, colonia: string, kColonia = 1) => ({
  D_Estado: "GUANAJUATO",
  D_Ciudad: "LEON",
  K_Colonia: kColonia,
  D_Colonia: colonia,
  CodigoPostal: Number(cp),
});

async function pedir(cuerpo: unknown, respuestaSibox: Response) {
  vi.resetModules();
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(login()).mockResolvedValueOnce(respuestaSibox);
  vi.stubGlobal("fetch", fetchMock);
  const { POST } = await import("./route");
  const res = await POST(
    new Request("http://localhost/api/codigo-postal", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "10.0.0.2" },
      body: JSON.stringify(cuerpo),
    }),
  );
  return { res, fetchMock };
}

describe("POST /api/codigo-postal", () => {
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

  it("agrupa las colonias de un C.P. y manda a SIBOX solo el CP elegido por el usuario", async () => {
    const { res, fetchMock } = await pedir(
      { CP: "37545" },
      json({
        resp: {
          result: 0,
          data: [fila("37545", "CENTRO"), fila("37545", "SAN JUAN", 2), fila("37545", "Especifique Otra Colonia", -1)],
        },
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      data: [{ cp: "37545", estado: "GUANAJUATO", ciudad: "LEON", colonias: ["CENTRO", "SAN JUAN"] }],
    });
    const [url, init] = fetchMock.mock.calls[1] ?? [];
    expect(String(url)).toBe("https://apitest.example.mx/BusquedaCP");
    expect(JSON.parse(String(init?.body))).toMatchObject({ CP: "37545", Colonia: "", B_Remitente: false });
  });

  it("un C.P. inexistente (SIBOX regresa filas de otros C.P.) sale como lista vacia, no como datos equivocados", async () => {
    const { res } = await pedir(
      { CP: "12345" },
      json({ resp: { result: 0, data: [fila("37545", "CENTRO"), fila("64000", "CENTRO")] } }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: [] });
  });

  it.each(["abcde", "1234", "123456", "00000", "99999", " "])(
    "rechaza con 400, sin llamar a SIBOX, el C.P. %j",
    async (cp) => {
      const { res, fetchMock } = await pedir({ CP: cp }, json({ resp: { result: 0, data: [] } }));
      expect(res.status).toBe(400);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("rechaza con 400 campos extra: el navegador no puede cambiar el payload", async () => {
    const { res, fetchMock } = await pedir({ CP: "37545", B_Cobertura: true }, json({ resp: { result: 0, data: [] } }));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
