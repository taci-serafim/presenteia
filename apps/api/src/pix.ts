// Pix copia e cola (BR Code estático com valor), padrão EMV do Banco Central.
// Provisório até o Stripe Connect: o dinheiro cai na PIX_CHAVE da plataforma.

function campo(id: string, valor: string): string {
  return `${id}${String(valor.length).padStart(2, "0")}${valor}`;
}

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), exigido no campo 63. */
export function crc16(texto: string): string {
  let crc = 0xffff;
  for (const byte of Buffer.from(texto, "utf8")) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function semAcento(texto: string, max: number): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, "")
    .trim()
    .slice(0, max);
}

export interface PedidoPix {
  chave: string;
  nome: string;
  cidade: string;
  valorCentavos: number;
  txid: string;
}

export function gerarPixCopiaECola({ chave, nome, cidade, valorCentavos, txid }: PedidoPix): string {
  const conta = campo("00", "br.gov.bcb.pix") + campo("01", chave.trim());
  const id = txid.replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";
  const semCrc =
    campo("00", "01") +
    campo("26", conta) +
    campo("52", "0000") +
    campo("53", "986") +
    campo("54", (valorCentavos / 100).toFixed(2)) +
    campo("58", "BR") +
    campo("59", semAcento(nome, 25) || "PRESENTEIA") +
    campo("60", semAcento(cidade, 15) || "SAO PAULO") +
    campo("62", campo("05", id)) +
    "6304";
  return semCrc + crc16(semCrc);
}

/** Lê os campos de primeiro nível de um BR Code (usado nos testes e para conferência). */
export function lerCampos(payload: string): Record<string, string> {
  const out: Record<string, string> = {};
  let i = 0;
  while (i < payload.length) {
    const id = payload.slice(i, i + 2);
    const tam = Number(payload.slice(i + 2, i + 4));
    out[id] = payload.slice(i + 4, i + 4 + tam);
    i += 4 + tam;
  }
  return out;
}
