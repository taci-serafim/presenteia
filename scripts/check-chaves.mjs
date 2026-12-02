// Procura chaves, tokens e CPFs nos arquivos que vão para o Git.
// Roda antes de cada commit (decisão 6). Sai com erro se achar algo.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const arquivos = execSync("git ls-files --cached --others --exclude-standard", { encoding: "utf8" })
  .split("\n")
  .filter((f) => f && !f.endsWith(".lock") && !f.startsWith("node_modules/") && !f.endsWith("package-lock.json"));

const padroes = [
  { nome: "chave secret do Supabase", re: /sb_secret_[A-Za-z0-9_-]{10,}/ },
  { nome: "service_role JWT", re: /eyJhbGciOi[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/ },
  { nome: "chave do Stripe", re: /\b(sk|rk)_(live|test)_[A-Za-z0-9]{10,}/ },
  { nome: "CPF", re: /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/ },
  { nome: "chave privada", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
];

const permitidos = [/scripts\/check-chaves\.mjs$/];
let achados = 0;
for (const arquivo of arquivos) {
  if (permitidos.some((p) => p.test(arquivo))) continue;
  let texto;
  try {
    texto = readFileSync(arquivo, "utf8");
  } catch {
    continue;
  }
  texto.split("\n").forEach((linha, i) => {
    for (const { nome, re } of padroes) {
      if (re.test(linha) && !/check-chaves:ignorar/.test(linha)) {
        console.error(`${arquivo}:${i + 1} parece conter ${nome}`);
        achados++;
      }
    }
  });
}
if (achados) {
  console.error(`\n${achados} possível(is) segredo(s). Mova para o .env antes de commitar.`);
  process.exit(1);
}
console.log(`check:chaves ok (${arquivos.length} arquivos)`);
