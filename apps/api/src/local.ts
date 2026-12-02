// Servidor local (npm run dev). Na Vercel, o ponto de entrada é index.ts.
import { serve } from "@hono/node-server";
import { criarAppDoAmbiente, modoPagamento } from "./ambiente.js";

const app = criarAppDoAmbiente();
const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, () =>
  console.log(`API do Presenteia? em http://localhost:${port} (pagamento: ${modoPagamento}, dados: ${process.env.DATA_DRIVER ?? "memoria"})`),
);
