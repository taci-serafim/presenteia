// Sobe API e web juntas: npm run dev
import { spawn } from "node:child_process";

const procs = [
  spawn("npm", ["run", "dev", "-w", "apps/api"], { stdio: "inherit" }),
  spawn("npm", ["run", "dev", "-w", "apps/web"], { stdio: "inherit" }),
];
const parar = () => procs.forEach((p) => p.kill("SIGINT"));
process.on("SIGINT", parar);
process.on("SIGTERM", parar);
