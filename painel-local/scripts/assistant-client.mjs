import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const descriptorPath = path.join(os.tmpdir(), "bpv-assistant-session.json");

async function main() {
  const raw = process.argv[2];
  if (!raw) throw new Error("Informe um comando JSON.");
  const command = JSON.parse(raw);
  const descriptor = JSON.parse(await fs.readFile(descriptorPath, "utf8"));
  if (Date.now() >= descriptor.expiresAt) throw new Error("A autorização do modo assistido expirou.");
  if (!descriptor.allowedActions?.includes(command.action)) throw new Error(`A ação ${command.action} não está disponível no painel aberto. Reinicie o app e autorize novamente o modo assistido.`);
  const response = await fetch(`http://127.0.0.1:${descriptor.port}/v1/command`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${descriptor.token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(command),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message || `Falha HTTP ${response.status}`);
  if (command.action === "capture-screen" || command.action === "capture-viewport") {
    if (!body.ok || body.mime !== "image/png" || !body.base64) throw new Error(body.code || "Não foi possível capturar a janela.");
    const destination = path.resolve(process.argv[3] || path.join("output", "inspecao-painel.png"));
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination, Buffer.from(body.base64, "base64"));
    process.stdout.write(`${JSON.stringify({ ok: true, path: destination, width: body.width, height: body.height })}\n`);
    return;
  }
  process.stdout.write(`${JSON.stringify(body)}\n`);
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
