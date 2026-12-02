// Hook PreToolUse: bloqueia leitura do .env e comandos destrutivos.
// Sai com código 2 para bloquear; a mensagem em stderr volta para o Claude.
// Teste: echo '{"tool_name":"Bash","tool_input":{"command":"cat .env"}}' | node .claude/hooks/bloqueios.mjs; echo $?
let entrada = "";
process.stdin.on("data", (c) => (entrada += c));
process.stdin.on("end", () => {
  let dados;
  try {
    dados = JSON.parse(entrada || "{}");
  } catch {
    process.exit(0);
  }
  const ferramenta = dados.tool_name ?? "";
  const input = dados.tool_input ?? {};
  const alvo = String(input.command ?? input.file_path ?? "");

  const tocaEnv = /(^|[\s/"'=])\.env(\.(?!example\b)[\w-]+)?(\s|$|["'])/;
  if (tocaEnv.test(alvo)) {
    console.error("Bloqueado: o .env guarda chaves e não pode ser lido nem alterado pelo agente. Use .env.example.");
    process.exit(2);
  }
  if (ferramenta === "Bash" && /\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r)\b/.test(alvo)) {
    console.error("Bloqueado: rm -rf não é permitido neste projeto. Peça à pessoa para apagar manualmente.");
    process.exit(2);
  }
  process.exit(0);
});
