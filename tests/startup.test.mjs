import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

for (const mode of ["development", "production"]) {
  test(`${mode}: starts and serves a prepared book without API keys`, { timeout: 30_000 }, async (t) => {
    const output = await mkdtemp(path.join(os.tmpdir(), "firefly-startup-"));
    const child = spawn(process.execPath, ["--import", "tsx", mode === "production" ? "scripts/start.mjs" : "server.ts"], {
      cwd: root,
      env: {
        ...process.env,
        // The production launcher must override this even on Windows.
        NODE_ENV: "development",
        PORT: "0",
        FIREFLY_CONFIG: path.join(root, "config/demo.json"),
        FIREFLY_OUTPUT: output,
        FIREFLY_ADMIN_TOKEN: "",
        OPENAI_API_KEY: "",
        GEMINI_API_KEY: "",
        AZURE_SPEECH_KEY: "",
        ELEVENLABS_API_KEY: "",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const exited = once(child, "exit");
    t.after(async () => {
      if (child.exitCode === null) child.kill();
      await exited;
      await rm(output, { recursive: true, force: true });
    });
    const base = await new Promise((resolve, reject) => {
      let logs = "";
      const timeout = setTimeout(() => reject(new Error(`Startup timed out: ${logs}`)), 20_000);
      const collect = (chunk) => {
        logs += chunk;
        const match = logs.match(/http:\/\/localhost:\d+/);
        if (match) {
          clearTimeout(timeout);
          resolve(match[0]);
        }
      };
      child.stdout.on("data", collect);
      child.stderr.on("data", collect);
      child.once("error", (error) => { clearTimeout(timeout); reject(error); });
      child.once("exit", (code) => { clearTimeout(timeout); reject(new Error(`Server exited (${code}): ${logs}`)); });
    });
    const get = async (route) => {
      const response = await fetch(`${base}${route}`);
      assert.equal(response.status, 200, route);
      return response;
    };
    const health = await (await get("/api/health")).json();
    assert.equal(health.ok, true);
    assert.equal(health.mode, "demo");
    assert.equal(health.openai_configured, false);
    assert.equal(health.gemini_configured, false);
    const html = await (await get("/")).text();
    assert.match(html, /id="root"/);
    assert.equal(html.includes("/src/main.tsx"), mode === "development");
    await get("/voice-studio.html");
    const readiness = await (await get("/api/demo/readiness")).json();
    const photo = readiness.photos.find((row) => row.photo_id === "dog-brown");
    assert.equal(photo?.status, "ready");
    const jobResponse = await fetch(`${base}/api/jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photo_ids: [photo.photo_id] }),
    });
    assert.equal(jobResponse.status, 202);
    assert.equal((await jobResponse.json()).status, "complete");
    const book = await (await get(`/api/books/${photo.book_id}`)).json();
    assert.equal(Object.keys(book.stories).length, 4);
    const audio = await get(`${book.files_url}${book.audio.pages[0].file}`);
    assert.ok((await audio.arrayBuffer()).byteLength > 0);
  });
}
