import { describe, expect, it } from "vitest";
import { crc16, gerarPixCopiaECola, lerCampos } from "../src/pix.js";

describe("Pix copia e cola", () => {
  it("CRC16-CCITT bate com o vetor de referência", () => {
    expect(crc16("123456789")).toBe("29B1");
  });

  it("monta os campos do BR Code com valor, recebedor e código", () => {
    const pix = gerarPixCopiaECola({
      chave: "teste@example.com",
      nome: "José da Conceição",
      cidade: "São Paulo",
      valorCentavos: 15000,
      txid: "PRE-ABC123",
    });
    const c = lerCampos(pix);
    expect(c["00"]).toBe("01");
    expect(lerCampos(c["26"])).toEqual({ "00": "br.gov.bcb.pix", "01": "teste@example.com" });
    expect(c["53"]).toBe("986");
    expect(c["54"]).toBe("150.00");
    expect(c["59"]).toBe("Jose da Conceicao");
    expect(c["60"]).toBe("Sao Paulo");
    expect(lerCampos(c["62"])["05"]).toBe("PREABC123");
    expect(pix.slice(-4)).toBe(crc16(pix.slice(0, -4)));
  });
});
