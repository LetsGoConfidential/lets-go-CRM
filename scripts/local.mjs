/**
 * Local Windows/portable workspace entrypoint.
 * Initializes D1, then starts the Vinext/Vite development server on loopback.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setupLocalDatabase } from "./local-db.mjs";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const openBrowser = process.env.LETSGO_OPEN_BROWSER !== "0";
const hostname = "127.0.0.1";
const port = process.env.LETSGO_PORT || "5173";
const signInUrl = `http://${hostname}:${port}/signin-with-chatgpt?return_to=/`;

function openUrl(url) {
  const platform = process.platform;
  if (platform === "win32") {
    spawn("cmd", ["/c", "start", "", url], {
      cwd: projectRoot,
      detached: true,
      stdio: "ignore",
      windowsHide: true,
    }).unref();
    return;
  }
  spawn(platform === "darwin" ? "open" : "xdg-open", [url], {
    detached: true,
    stdio: "ignore",
  }).unref();
}

console.log("[local] Preparing local database…");
setupLocalDatabase();

console.log(`[local] Starting workspace on http://${hostname}:${port}`);
console.log(`[local] Founder mock sign-in (loopback only): letsgoconfidential@gmail.com`);

const child = spawn(
  process.execPath,
  [
    path.join(projectRoot, "scripts", "run-framework.mjs"),
    "dev",
    "--host",
    hostname,
    "--port",
    String(port),
  ],
  {
    cwd: projectRoot,
    stdio: ["inherit", "pipe", "pipe"],
    env: process.env,
  },
);

let opened = false;
function maybeOpen(chunk) {
  if (!openBrowser || opened) return;
  const text = String(chunk);
  if (
    /Local:\s+http/i.test(text) ||
    /ready in/i.test(text) ||
    new RegExp(`http://${hostname}:${port}`, "i").test(text)
  ) {
    opened = true;
    console.log(`[local] Opening ${signInUrl}`);
    openUrl(signInUrl);
  }
}

child.stdout.on("data", (chunk) => {
  process.stdout.write(chunk);
  maybeOpen(chunk);
});
child.stderr.on("data", (chunk) => {
  process.stderr.write(chunk);
  maybeOpen(chunk);
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (!child.killed) child.kill(signal);
  });
}
