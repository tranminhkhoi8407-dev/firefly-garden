import { spawn, type ChildProcess } from "node:child_process";
import { capitalizeName } from "./frontend/src/names.js";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Express, Request, Response } from "express";
import { paidApiPaused, paidPauseMessage } from "./paidApi.js";

type Photo = { id: string; path: string; url: string };
type Options = {
  root: string;
  output: string;
  photos: () => Photo[];
  authorize: (req: Request, res: Response) => boolean;
  rateLimit: (req: Request, res: Response) => boolean;
};
type Journey = {
  id: string;
  photo_id: string;
  child: { name: string; age: number };
  created_at: string;
  action: "prepare" | "finish";
  character_name?: string;
  topic_id?: string;
  reader_language?: string;
  status: string;
  step: string;
  error?: string;
};
type State = {
  status?: string;
  step?: string;
  readable?: boolean;
  error?: string;
  reason?: string;
  problem?: Record<string, unknown>;
};

/** Books that stopped before the worker recorded a structured problem still get a clear reason. */
function legacyProblem(state: State) {
  const error = state.error || "";
  // The application spending ceiling no longer exists: a book it stopped simply continues
  // (whether the stop was recorded as text or as the short-lived "budget" problem code).
  if (state.problem?.code === "budget" || error.startsWith("Application budget would exceed"))
    return { code: "resumable", step: state.step, retry_helps: true };
  if (error.includes("Paid API requests are paused"))
    return { code: "paid_paused", step: state.step, retry_helps: false };
  if (/edge voice|TTS/i.test(error))
    return { code: "voice_service", step: state.step, retry_helps: true };
  return { code: "other", step: state.step, retry_helps: true };
}
const read = <T>(file: string): T =>
  JSON.parse(fs.readFileSync(file, "utf8")) as T;
function write(file: string, value: unknown) {
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(value, null, 2), "utf8");
  fs.renameSync(temp, file);
}

export function registerJourneys(app: Express, options: Options) {
  const { root, output } = options;
  const jobs = path.join(output, ".journeys");
  const booksRoot = path.join(output, "books");
  fs.mkdirSync(jobs, { recursive: true });
  fs.mkdirSync(booksRoot, { recursive: true });
  const configPath = path.resolve(
    process.env.FIREFLY_JOURNEY_CONFIG || path.join(root, "config/journey.json"),
  );
  const python =
    process.env.FIREFLY_PYTHON ||
    path.join(
      root,
      ".venv",
      process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
    );
  const active = new Map<string, ChildProcess>();
  const pending: string[] = [];
  const metadata = (id: string) => path.join(jobs, `${id}.json`);
  const stateFile = (id: string) => path.join(jobs, `${id}.state.json`);
  const folder = (id: string) => path.join(booksRoot, `book-${id}`);
  const exists = (id: string) =>
    /^[a-f0-9]{24}$/.test(id) && fs.existsSync(metadata(id));
  let capabilities: {
    ok: boolean;
    errors: string[];
    mode: string;
    paid_requests: number;
  } | null = null;

  // A restart preserves checkpoints but must not leave an endless spinner.
  for (const file of fs.readdirSync(jobs)) {
    if (!/^[a-f0-9]{24}\.json$/.test(file)) continue;
    const job = read<Journey>(path.join(jobs, file));
    const state = fs.existsSync(stateFile(job.id))
      ? read<State>(stateFile(job.id))
      : job;
    if (["running", "queued"].includes(state.status || "")) {
      write(stateFile(job.id), {
        status: "interrupted",
        step: state.step || "setup",
      });
    }
  }

  function startNext() {
    if (active.size || !pending.length) return;
    const id = pending.shift()!;
    const job = read<Journey>(metadata(id));
    const photo = options.photos().find((p) => p.id === job.photo_id);
    if (!photo) {
      write(stateFile(id), {
        status: "failed",
        step: "input",
        error: "The original photo is unavailable.",
      });
      startNext();
      return;
    }
    const request = path.join(jobs, `${id}.request.json`);
    write(request, {
      id,
      action: job.action,
      config: configPath,
      photo: photo.path,
      output: booksRoot,
      status_file: stateFile(id),
      personalization: job.character_name
        ? {
            character_name: job.character_name,
            child: job.child,
            topic_id: job.topic_id,
            reader_language: job.reader_language,
          }
        : null,
    });
    write(stateFile(id), {
      status: "running",
      step: job.action === "prepare" ? "scan" : "story",
    });
    const child = spawn(python, ["-m", "firefly.worker", request], {
      cwd: root,
      windowsHide: true,
      stdio: "ignore",
      env: { ...process.env, PYTHONUTF8: "1" },
    });
    active.set(id, child);
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      active.delete(id);
      const state = read<State>(stateFile(id));
      if (state.status === "running")
        write(stateFile(id), {
          status: "failed",
          step: state.step,
          error:
            "The processing worker stopped. Check Python setup in the adult area, then retry.",
        });
      startNext();
    };
    child.once("error", done);
    child.once("exit", done);
  }

  async function doctor() {
    if (capabilities) {
      if (capabilities.mode === "live" && paidApiPaused(root)) {
        return { ...capabilities, ok: false, errors: [paidPauseMessage] };
      }
      return capabilities;
    }
    const id = `doctor-${crypto.randomBytes(6).toString("hex")}`;
    const request = path.join(jobs, `${id}.json`);
    const status = path.join(jobs, `${id}.state.json`);
    write(request, {
      action: "doctor",
      config: configPath,
      status_file: status,
    });
    const result = await new Promise<{
      ok: boolean;
      errors: string[];
      mode: string;
      paid_requests: number;
    }>((resolve) => {
      const child = spawn(python, ["-m", "firefly.worker", request], {
        cwd: root,
        windowsHide: true,
        stdio: "ignore",
      });
      const fallback = {
        ok: false,
        mode: "live",
        errors: ["Prepare the Python worker: python scripts/setup_worker.py"],
        paid_requests: 0,
      };
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try {
          resolve(
            fs.existsSync(status) ? read<typeof fallback>(status) : fallback,
          );
        } catch {
          resolve(fallback);
        } finally {
          fs.rmSync(request, { force: true });
          fs.rmSync(status, { force: true });
        }
      };
      const timer = setTimeout(() => {
        child.kill();
        finish();
      }, 15_000);
      child.once("error", finish);
      child.once("exit", finish);
    });
    // Missing setup is rechecked, so installing weights does not require a restart.
    if (result.ok) capabilities = result;
    return result;
  }

  function snapshot(id: string) {
    const job = read<Journey>(metadata(id));
    const state = fs.existsSync(stateFile(id))
      ? read<State>(stateFile(id))
      : job;
    const refinedScan = path.join(folder(id), "scan-refined.json");
    const scanPath = fs.existsSync(refinedScan)
      ? refinedScan
      : path.join(folder(id), "scan.json");
    const appearancePath = path.join(folder(id), "appearance.json");
    return {
      id,
      child: job.child,
      character_name: job.character_name || "",
      topic_id: job.topic_id || "kindness",
      photo_id: job.photo_id,
      photo_url: `/api/photos/${encodeURIComponent(job.photo_id)}/image`,
      created_at: job.created_at,
      mode:
        capabilities?.mode ||
        (fs.existsSync(path.join(folder(id), "config.used.json"))
          ? read<{ mode: string }>(path.join(folder(id), "config.used.json"))
              .mode
          : "live"),
      status: state.status,
      step: state.step,
      error: state.error || null,
      problem:
        state.status === "failed"
          ? (state as State).problem?.code === "budget"
            ? legacyProblem(state as State)
            : (state as State).problem || legacyProblem(state as State)
          : null,
      scan: fs.existsSync(scanPath) ? read(scanPath) : null,
      appearance: fs.existsSync(appearancePath) ? read(appearancePath) : null,
      character_url: fs.existsSync(path.join(folder(id), "character.png"))
        ? `/api/journeys/${id}/character`
        : null,
      // Photo -> 2.5D painting -> 3D figure: the painting appears first.
      painted_url: fs.existsSync(path.join(folder(id), "character-painted.png"))
        ? `/api/journeys/${id}/painted`
        : null,
      // The child's own language is readable before the other languages finish.
      readable: state.status === "complete" || Boolean((state as State).readable),
      book_id:
        state.status === "complete" || (state as State).readable
          ? `book-${id}`
          : null,
    };
  }

  app.get("/api/story-topics", (_req, res) => {
    const value = read<{
      topics: { id: string; labels: Record<string, string> }[];
    }>(path.join(root, "config/story-topics.json"));
    res.json(value.topics.map(({ id, labels }) => ({ id, labels })));
  });
  app.get("/api/journeys/capabilities", async (_req, res, next) => {
    try {
      res.json(await doctor());
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/journeys", async (req, res, next) => {
    if (!options.authorize(req, res) || !options.rateLimit(req, res)) return;
    try {
      const child = req.body?.child;
      const photo = options.photos().find((p) => p.id === req.body?.photo_id);
      if (
        !photo ||
        !fs.existsSync(photo.path) ||
        !child ||
        typeof child.name !== "string" ||
        !child.name.trim() ||
        child.name.trim().length > 28 ||
        ![5, 6, 7].includes(child.age)
      ) {
        res.status(422).json({
          detail: "Choose a photo and enter the child's name and age (5–7).",
        });
        return;
      }
      if (pending.length + active.size >= 5) {
        res
          .status(429)
          .json({ detail: "The garden is busy. Please try again shortly." });
        return;
      }
      const ready = await doctor();
      if (!ready.ok) {
        res.status(503).json({
          detail:
            "Live character creation needs local setup. Ask an adult to open the setup details, or read a prepared demo book.",
          setup_required: true,
        });
        return;
      }
      const requestedId =
        typeof req.body?.request_id === "string" ? req.body.request_id : "";
      if (requestedId && !/^[a-f0-9]{24}$/.test(requestedId)) {
        res.status(422).json({ detail: "Invalid request identifier" });
        return;
      }
      const id = requestedId || crypto.randomBytes(12).toString("hex");
      if (exists(id)) {
        const previous = read<Journey>(metadata(id));
        const previousPhoto = options
          .photos()
          .find((item) => item.id === previous.photo_id);
        if (
          !previousPhoto ||
          previous.child.name !== child.name.trim() ||
          previous.child.age !== child.age ||
          !fs
            .readFileSync(previousPhoto.path)
            .equals(fs.readFileSync(photo.path))
        ) {
          res.status(409).json({
            detail: "This request identifier belongs to a different input.",
          });
          return;
        }
        res.status(202).json(snapshot(id));
        return;
      }
      const job: Journey = {
        id,
        photo_id: photo.id,
        child: { name: capitalizeName(child.name), age: child.age },
        created_at: new Date().toISOString(),
        action: "prepare",
        status: "queued",
        step: "scan",
      };
      write(metadata(id), job);
      write(stateFile(id), { status: "queued", step: "scan" });
      pending.push(id);
      startNext();
      res.status(202).json(snapshot(id));
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/journeys/:id", (req, res) => {
    if (!exists(req.params.id)) {
      res.status(404).json({ detail: "Journey not found" });
      return;
    }
    res.json(snapshot(req.params.id));
  });
  for (const [route, file] of [
    ["character", "character.png"],
    ["painted", "character-painted.png"],
  ] as const) {
    app.get(`/api/journeys/:id/${route}`, (req, res) => {
      if (
        !exists(req.params.id) ||
        !fs.existsSync(path.join(folder(req.params.id), file))
      ) {
        res.status(404).json({ detail: "Character not ready" });
        return;
      }
      res.sendFile(path.join(folder(req.params.id), file));
    });
  }
  app.post("/api/journeys/:id/continue", (req, res) => {
    if (!options.authorize(req, res) || !options.rateLimit(req, res)) return;
    if (paidApiPaused(root) && capabilities?.mode !== "demo") {
      res.status(503).json({ detail: paidPauseMessage, paid_api_paused: true });
      return;
    }
    const id = req.params.id;
    if (!exists(id)) {
      res.status(404).json({ detail: "Journey not found" });
      return;
    }
    const current = snapshot(id);
    if (
      pending.includes(id) ||
      (active.has(id) && current.status !== "awaiting_name")
    ) {
      res.status(409).json({ detail: "This journey is already processing." });
      return;
    }
    if (
      !["awaiting_name", "failed", "interrupted"].includes(current.status || "")
    ) {
      res
        .status(409)
        .json({ detail: "This journey is not waiting for a name or retry." });
      return;
    }
    const job = read<Journey>(metadata(id));
    const typed =
      typeof req.body?.character_name === "string"
        ? capitalizeName(req.body.character_name)
        : "";
    // A retry that sends the book's existing name (in any capitalization) keeps it exactly,
    // so the story checkpoint stays valid and is not paid for again.
    const name =
      job.character_name && capitalizeName(job.character_name) === typed
        ? job.character_name
        : typed;
    if (current.status === "awaiting_name" || job.action === "finish") {
      if (!/^[\p{L}][\p{L}\p{M} '\-’]{0,27}$/u.test(name)) {
        res.status(422).json({
          detail:
            "Choose a name with 1–28 letters, spaces, apostrophes or hyphens.",
        });
        return;
      }
      job.character_name = name;
      const topics = read<{ topics: { id: string }[] }>(
        path.join(root, "config/story-topics.json"),
      ).topics;
      const topic = req.body?.topic_id ?? job.topic_id ?? "kindness";
      if (!topics.some((t) => t.id === topic)) {
        res.status(422).json({ detail: "Choose a supported story topic." });
        return;
      }
      if (job.action === "finish" && job.topic_id && topic !== job.topic_id) {
        res
          .status(409)
          .json({
            detail:
              "A saved book keeps its chosen topic. Start a new book for another adventure.",
          });
        return;
      }
      job.topic_id = topic;
      const readerLanguage = req.body?.reader_language;
      if (["en", "vi", "fr-FR", "es-ES"].includes(readerLanguage)) {
        job.reader_language = readerLanguage;
      }
      const world = read<{
        characters: { given_name: string; species: string; role: string }[];
        banned_words: Record<string, string[]>;
      }>(path.join(root, "config/world.json"));
      const scan = current.scan as { species?: string } | null;
      const collision = world.characters.some(
        (actor) =>
          actor.given_name.toLocaleLowerCase() === name.toLocaleLowerCase() &&
          !(actor.role === "main" && actor.species === scan?.species),
      );
      const banned = Object.values(world.banned_words)
        .flat()
        .some((word) => {
          const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          return new RegExp(
            `(^|[^\\p{L}\\p{M}])${escaped}($|[^\\p{L}\\p{M}])`,
            "iu",
          ).test(name);
        });
      if (collision || banned) {
        res.status(422).json({
          detail:
            "Choose another friendly name that is different from the other characters.",
        });
        return;
      }
      job.action = "finish";
    }
    job.status = "queued";
    write(metadata(id), job);
    write(stateFile(id), {
      status: "queued",
      step: job.action === "prepare" ? "scan" : "story",
    });
    pending.push(id);
    startNext();
    res.status(202).json(snapshot(id));
  });
  return { booksRoot };
}
