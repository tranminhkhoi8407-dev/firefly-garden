import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import archiver from "archiver";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import express, { type NextFunction, type Request, type Response } from "express";
import multer from "multer";
import { registerJourneys } from "./journeys.js";
import { paidApiPaused, paidPauseMessage } from "./paidApi.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;

dotenv.config({ path: path.join(ROOT, ".env"), override: false });

const PORT = Number(process.env.PORT || 3000);
// Same rule as firefly/config.py: a gateway key (OPENAI_BASE_URL) is never sent to api.openai.com.
const OPENAI_BASE_URL = (process.env.OPENAI_BASE_URL || "").trim().replace(/^["']|["']$/g, "").replace(/\/+$/, "")
  || "https://api.openai.com/v1";
const HOST = "0.0.0.0";
const LOCALES = new Set(["en", "vi", "fr-FR", "es-ES"]);
const MAX_UPLOAD_MEGAPIXELS = 24_000_000;
const ALLOWED_BOOK_FILES = new Set([
  ".png",
  ".jpg",
  ".webp",
  ".gif",
  ".wav",
  ".mp3",
  ".json",
  ".jsonl",
  ".txt",
  ".html",
]);

// Standard server-side Gemini Vision/Text client (never exposed to browser)
const geminiAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// Dedicated v1beta TTS client for optional server-side Gemini 3.8 TTS synthesis (never auto-invoked)
const ttsAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

type Config = {
  mode: "live" | "demo";
  text: { model: string; [k: string]: unknown };
  image: { model: string; [k: string]: unknown };
  voice: { model: string; [k: string]: unknown };
  alignment: Record<string, unknown>;
  languages: string[];
  audio_languages: string[];
  max_repairs: number;
  bonuses: Record<string, boolean>;
  [k: string]: unknown;
};

type PhotoRow = {
  id: string;
  file: string;
  main_id?: string | null;
  species?: string | null;
  color?: string | null;
  source?: string;
  show_in_picker?: boolean;
  [k: string]: unknown;
};

type PhotoRecord = PhotoRow & {
  path: string;
  url: string;
};

type BookResult = {
  id: string;
  mode: string;
  main_id: string;
  supporting_id?: string;
  input_sha256: string;
  status: string;
  finished_at: string;
  character_file: string;
  companion_audio_file?: string;
  story_files: Record<string, string>;
  scan: { species: string; color: string; confidence?: number; [k: string]: unknown };
  [k: string]: unknown;
};

function readJson<T = unknown>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
}

function readJsonSafe(filePath: string): unknown {
  try {
    return fs.existsSync(filePath) ? readJson(filePath) : null;
  } catch {
    return null;
  }
}

function writeJson(filePath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(value, null, 2) + "\n", "utf-8");
  fs.renameSync(temp, filePath);
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      out[key] = sortKeys((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}

function digest(value: Buffer | unknown): string {
  const raw = Buffer.isBuffer(value)
    ? value
    : Buffer.from(JSON.stringify(sortKeys(value)), "utf-8");
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function mergeConfig(
  base: Record<string, unknown>,
  update: Record<string, unknown>,
): Record<string, unknown> {
  const result = structuredClone(base);
  for (const [key, value] of Object.entries(update)) {
    const existing = result[key];
    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      existing &&
      typeof existing === "object" &&
      !Array.isArray(existing)
    ) {
      result[key] = mergeConfig(
        existing as Record<string, unknown>,
        value as Record<string, unknown>,
      );
    } else {
      result[key] = structuredClone(value);
    }
  }
  return result;
}

function loadConfig(configPath?: string, seen = new Set<string>()): Config {
  const target = path.resolve(
    configPath || process.env.FIREFLY_CONFIG || path.join(ROOT, "config/demo.json"),
  );
  if (seen.has(target)) {
    throw new Error("Configuration extends cycle");
  }
  seen.add(target);
  const data = readJson<Record<string, unknown>>(target);
  const parent = data.extends;
  delete data.extends;
  const config = (
    typeof parent === "string"
      ? mergeConfig(loadConfig(path.join(path.dirname(target), parent), seen), data)
      : data
  ) as Config;
  if (config.mode !== "live" && config.mode !== "demo") {
    throw new Error("mode must be live or demo");
  }
  if (config.max_repairs < 0 || config.max_repairs > 5) {
    throw new Error("max_repairs must be between 0 and 5");
  }
  const langs = new Set(config.languages);
  if (langs.size !== 4 || ![...LOCALES].every((l) => langs.has(l))) {
    throw new Error("All four story languages are required");
  }
  return config;
}

function loadWorld(): Record<string, unknown> {
  return readJson<Record<string, unknown>>(path.join(ROOT, "config/world.json"));
}

/** World for a book without its own world file (the authored demos): adds the demo-only places. */
function loadDemoWorld(): Record<string, unknown> {
  const world = loadWorld();
  const extra = readJson<{ areas: unknown[] }>(path.join(ROOT, "config/demo-areas.json")).areas;
  return { ...world, areas: [...((world.areas as unknown[]) || []), ...extra] };
}

function detectImageExt(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: ".jpg", mime: "image/jpeg" };
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: ".png", mime: "image/png" };
  }
  if (
    buf.length >= 16 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: ".webp", mime: "image/webp" };
  }
  return null;
}

function readImageDimensions(
  buf: Buffer,
  mime: string,
): { width: number; height: number } | null {
  try {
    if (mime === "image/png") {
      if (buf.length < 24 || buf.subarray(12, 16).toString("ascii") !== "IHDR") {
        return null;
      }
      const width = buf.readUInt32BE(16);
      const height = buf.readUInt32BE(20);
      return width > 0 && height > 0 ? { width, height } : null;
    }

    if (mime === "image/jpeg") {
      let offset = 2;
      while (offset + 4 <= buf.length) {
        if (buf[offset] !== 0xff) {
          offset += 1;
          continue;
        }
        while (offset < buf.length && buf[offset] === 0xff) offset += 1;
        if (offset >= buf.length) break;
        const marker = buf[offset];
        offset += 1;
        if (marker === 0xd9 || marker === 0xda) break;
        if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
        if (offset + 2 > buf.length) break;
        const segLen = buf.readUInt16BE(offset);
        if (segLen < 2 || offset + segLen > buf.length) break;
        const isSof =
          (marker >= 0xc0 && marker <= 0xc3) ||
          (marker >= 0xc5 && marker <= 0xc7) ||
          (marker >= 0xc9 && marker <= 0xcb) ||
          (marker >= 0xcd && marker <= 0xcf);
        if (isSof && segLen >= 7) {
          const height = buf.readUInt16BE(offset + 3);
          const width = buf.readUInt16BE(offset + 5);
          return width > 0 && height > 0 ? { width, height } : null;
        }
        offset += segLen;
      }
      return null;
    }

    if (mime === "image/webp") {
      const chunk = buf.subarray(12, 16).toString("ascii");
      if (chunk === "VP8 " && buf.length >= 30) {
        const width = buf.readUInt16LE(26) & 0x3fff;
        const height = buf.readUInt16LE(28) & 0x3fff;
        return width > 0 && height > 0 ? { width, height } : null;
      }
      if (chunk === "VP8L" && buf.length >= 25) {
        const b0 = buf[21];
        const b1 = buf[22];
        const b2 = buf[23];
        const b3 = buf[24];
        const width = 1 + (((b1 & 0x3f) << 8) | b0);
        const height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
        return width > 0 && height > 0 ? { width, height } : null;
      }
      if (chunk === "VP8X" && buf.length >= 30) {
        const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
        const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
        return width > 0 && height > 0 ? { width, height } : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function isSafeRelativePath(folder: string, relativeName: string): string | null {
  if (!relativeName) return null;
  const parts = relativeName.split(/[\\/]+/).filter(Boolean);
  if (parts.some((p) => p.startsWith("."))) return null;
  const resolvedFolder = path.resolve(folder);
  const resolvedTarget = path.resolve(resolvedFolder, relativeName);
  if (
    resolvedTarget !== resolvedFolder &&
    !resolvedTarget.startsWith(resolvedFolder + path.sep)
  ) {
    return null;
  }
  return resolvedTarget;
}

function preparedBookReady(folder: string, result: BookResult): boolean {
  const artifact = (name: string): string => {
    const target = isSafeRelativePath(folder, name);
    if (!target || !fs.existsSync(target)) {
      throw new Error("Missing demo artifact");
    }
    const stat = fs.statSync(target);
    if (!stat.isFile() || stat.size === 0) {
      throw new Error("Empty demo artifact");
    }
    return target;
  };
  const readArtifactJson = <T = unknown>(name: string): T =>
    JSON.parse(fs.readFileSync(artifact(name), "utf-8")) as T;

  try {
    if (result.status !== "complete" || result.mode !== "demo") return false;
    artifact(result.character_file);
    const required = new Set<string>();
    for (const lang of LOCALES) {
      const storyFile = result.story_files?.[lang];
      if (!storyFile) return false;
      const story = readArtifactJson<{
        main_id: string;
        pages: { number: number }[];
      }>(storyFile);
      if (story.main_id !== result.main_id) return false;
      const nums = story.pages.map((p) => p.number);
      if (nums.length < 8 || nums.some((n, i) => n !== i + 1)) return false;
      for (const p of story.pages) {
        required.add(`${lang}::${p.number}`);
      }
    }
    type AudioManifest = {
      pages: {
        language: string;
        page: number;
        valid?: boolean;
        duration: number;
        file: string;
      }[];
    };
    const manifests: AudioManifest[] = [readArtifactJson<AudioManifest>("audio-manifest.json")];
    if (fs.existsSync(path.join(folder, "audio-manifest-character.json"))) {
      manifests.push(readArtifactJson<AudioManifest>("audio-manifest-character.json"));
    }
    for (const manifest of manifests) {
      const covered = new Set(manifest.pages.map((p) => `${p.language}::${p.page}`));
      if (covered.size !== required.size || ![...required].every((k) => covered.has(k))) {
        return false;
      }
      for (const page of manifest.pages) {
        if (!page.valid || page.duration <= 0) return false;
        artifact(page.file);
      }
    }
    const provenancePath = path.join(folder, "audio-provenance.json");
    if (fs.existsSync(provenancePath)) {
      const provenance = readArtifactJson<{
        manifest_sha256: string;
        files: Record<string, string>;
        json_files?: Record<string, string>;
      }>("audio-provenance.json");
      if (digest(manifests[0]) !== provenance.manifest_sha256) return false;
      const allManifestFiles = manifests.flatMap((m) => m.pages.map((p) => p.file));
      if (!allManifestFiles.every((f) => f in provenance.files)) return false;
      for (const [name, checksum] of Object.entries(provenance.files)) {
        if (digest(fs.readFileSync(artifact(name))) !== checksum) return false;
      }
      for (const [name, checksum] of Object.entries(provenance.json_files || {})) {
        if (digest(readArtifactJson(name)) !== checksum) return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

function estimateVoiceAuditionCost(provider: string, model: string, text: string) {
  const clean = text.trim();
  const chars = clean.length;
  const estTokens = Math.max(1, Math.ceil(chars / 4));
  // Transparent heuristic estimates only; authoritative billing remains on provider dashboards.
  if (provider === "gemini_tts") {
    const isFlagship = model.includes("flash-tts") && !model.includes("lite");
    const ratePerMillionAudioTokens = isFlagship ? 10.0 : 5.0;
    const estUsd = Number(((estTokens * 4 * ratePerMillionAudioTokens) / 1_000_000).toFixed(6));
    return {
      provider,
      model,
      chars,
      est_tokens: estTokens,
      estimated_usd: estUsd,
      note: "Google AI Studio offers a free-tier GEMINI_API_KEY quota; paid tier uses published audio token rates.",
    };
  }
  if (provider === "openai_realtime" || provider === "openai_tts") {
    const estUsd = Number(((chars / 1000) * 0.015).toFixed(6));
    return {
      provider,
      model,
      chars,
      est_tokens: estTokens,
      estimated_usd: estUsd,
      note: "Estimated OpenAI Speech/Realtime audio cost; provider billing dashboard is authoritative.",
    };
  }
  if (provider === "azure_speech") {
    const estUsd = Number(((chars / 1_000_000) * 16.0).toFixed(6));
    return {
      provider,
      model,
      chars,
      est_tokens: estTokens,
      estimated_usd: estUsd,
      note: "Azure F0 Free tier includes 500k Neural chars/month; S0 standard is ~$16/1M chars.",
    };
  }
  return {
    provider,
    model,
    chars,
    est_tokens: estTokens,
    estimated_usd: Number(((chars / 1000) * 0.03).toFixed(6)),
    note: "Estimated third-party voice design/TTS rate; requires explicit confirmation.",
  };
}

async function startServer() {
  const distDir = path.join(ROOT, "frontend/dist");
  if (process.env.NODE_ENV === "production" && !fs.existsSync(path.join(distDir, "index.html"))) {
    throw new Error("Frontend build not found. Run npm run build before npm start, or use npm run dev.");
  }
  const config = loadConfig();
  const outputDir = path.resolve(
    process.env.FIREFLY_OUTPUT || path.join(ROOT, "outputs", config.mode),
  );
  const jobsDir = path.join(outputDir, ".jobs");
  const uploadsDir = path.join(outputDir, ".uploads");
  const scansDir = path.join(outputDir, ".scans");
  fs.mkdirSync(jobsDir, { recursive: true });
  fs.mkdirSync(uploadsDir, { recursive: true });
  fs.mkdirSync(scansDir, { recursive: true });

  // Mark any previously interrupted jobs
  for (const file of fs.readdirSync(jobsDir)) {
    if (!file.endsWith(".json")) continue;
    const jobPath = path.join(jobsDir, file);
    try {
      const job = readJson<Record<string, unknown>>(jobPath);
      if (job.status === "queued" || job.status === "running") {
        job.status = "interrupted";
        job.error = "Server restarted; start the same photos to resume.";
        writeJson(jobPath, job);
      }
    } catch {
      /* ignore corrupt job file */
    }
  }

  const app = express();
  app.set("trust proxy", true);
  app.use(express.json({ limit: "2mb" }));

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
  });

  // In-memory sliding-window rate limiter for mutation routes
  const rateHits = new Map<string, number[]>();
  function checkRateLimit(req: Request, res: Response): boolean {
    const key = req.ip || "local";
    const now = Date.now();
    const hits = (rateHits.get(key) || []).filter((ts) => now - ts < 60_000);
    if (hits.length >= 30) {
      res.status(429).json({ detail: "Too many requests; please wait a moment." });
      return false;
    }
    hits.push(now);
    rateHits.set(key, hits);
    return true;
  }

  function authorize(req: Request, res: Response): boolean {
    if (paidApiPaused(ROOT) && (
      ["/api/scan", "/api/voices/audition", "/api/tts/speak"].includes(req.path) ||
      (config.mode === "live" && req.path === "/api/jobs")
    )) {
      res.status(503).json({ detail: paidPauseMessage, paid_api_paused: true });
      return false;
    }
    const origin = req.headers.origin;
    if (origin) {
      try {
        const originUrl = new URL(origin);
        const forwardedHost = (req.headers["x-forwarded-host"] as string | undefined)
          ?.split(",")[0]
          ?.trim();
        const host = forwardedHost || req.headers.host || "";
        const localHosts = new Set(["localhost", "127.0.0.1"]);
        const isLocal = localHosts.has(originUrl.hostname) && localHosts.has(req.hostname);
        if (originUrl.host !== host && !isLocal) {
          res.status(403).json({ detail: "Cross-origin mutations are not allowed" });
          return false;
        }
      } catch {
        res.status(403).json({ detail: "Cross-origin mutations are not allowed" });
        return false;
      }
    }
    const adminToken = process.env.FIREFLY_ADMIN_TOKEN || "";
    if (adminToken) {
      const provided = String(req.headers["x-admin-token"] || "");
      const expectedBuf = Buffer.from(adminToken, "utf-8");
      const providedBuf = Buffer.from(provided, "utf-8");
      if (
        expectedBuf.length !== providedBuf.length ||
        !crypto.timingSafeEqual(expectedBuf, providedBuf)
      ) {
        res.status(401).json({ detail: "Adult access token required" });
        return false;
      }
    }
    return true;
  }

  function listPhotos(): PhotoRecord[] {
    const manifestPath = path.join(ROOT, "data/photos/manifest.json");
    const rows = fs.existsSync(manifestPath)
      ? readJson<{ images: PhotoRow[] }>(manifestPath).images
      : [];
    const result: PhotoRecord[] = rows.map((r) => ({
      ...r,
      path: path.join(ROOT, "data/photos", r.file),
      url: `/api/photos/${r.id}/image`,
    }));
    if (fs.existsSync(uploadsDir)) {
      for (const file of fs.readdirSync(uploadsDir)) {
        if (!file.endsWith(".json")) continue;
        try {
          const row = readJson<PhotoRow>(path.join(uploadsDir, file));
          result.push({
            ...row,
            path: path.join(uploadsDir, row.file),
            url: `/api/photos/${row.id}/image`,
          });
        } catch {
          /* ignore malformed metadata */
        }
      }
    }
    return result;
  }

  function listBooks(): Map<string, { folder: string; result: BookResult }> {
    const found = new Map<string, { folder: string; result: BookResult }>();
    const roots: [string, string][] = [
      ["", outputDir],
      ["", path.join(outputDir, "books")],
      ["sample-", path.join(ROOT, "samples/demo")],
      ["sample-", path.join(ROOT, "samples/live")],
    ];
    for (const [prefix, dir] of roots) {
      if (!fs.existsSync(dir)) continue;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const folder = path.join(dir, entry.name);
        const resultFile = path.join(folder, "result.json");
        if (!fs.existsSync(resultFile)) continue;
        try {
          const result = readJson<BookResult>(resultFile);
          // "partial": the child's own language (text and voice) is ready; the rest is still being made.
          if ((result.status === "complete" || result.status === "partial") && result.id) {
            found.set(prefix + result.id, { folder, result });
          }
        } catch {
          continue;
        }
      }
    }
    return found;
  }

  function resolveBook(ident: string): { folder: string; result: BookResult } | null {
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(ident)) return null;
    return listBooks().get(ident) || null;
  }

  function readBookQualityAndBackTranslations(folder: string) {
    const quality: Record<string, unknown> = {};
    const qualityDir = path.join(folder, "quality");
    if (fs.existsSync(qualityDir)) {
      for (const sub of fs.readdirSync(qualityDir, { withFileTypes: true })) {
        if (!sub.isDirectory()) continue;
        const qFile = path.join(qualityDir, sub.name, "result.json");
        if (fs.existsSync(qFile)) quality[sub.name] = readJson(qFile);
      }
    }
    const backTranslations: Record<string, unknown> = {};
    const btDir = path.join(folder, "back-translation");
    if (fs.existsSync(btDir)) {
      for (const file of fs.readdirSync(btDir)) {
        if (file.endsWith(".json")) {
          backTranslations[path.basename(file, ".json")] = readJson(path.join(btDir, file));
        }
      }
    }
    return { quality, backTranslations };
  }

  // Pose frames are cut by rules, so an adult may turn one off after looking at it.
  // The choice lives in pose-review.json beside the frames; the reader only gets frames still on.
  type PosePanel = { page: number; pose?: string; file?: string; reason?: string };
  function readPoseReview(folder: string, result: BookResult) {
    const manifest = readJsonSafe(path.join(folder, "pose-frames.json")) as { panels?: PosePanel[] } | null;
    const frames = (result.pose_frames || {}) as Record<string, string>;
    const panels = (manifest?.panels || []).map((panel) => ({
      page: Number(panel.page),
      pose: panel.pose || "",
      file: panel.file && frames[String(panel.page)] === panel.file ? panel.file : null,
      reason: panel.reason || null,
    }));
    const saved = readJsonSafe(path.join(folder, "pose-review.json")) as { off?: unknown } | null;
    const usable = new Set(panels.filter((panel) => panel.file).map((panel) => panel.page));
    const off = Array.isArray(saved?.off)
      ? [...new Set(saved.off.map(Number))].filter((page) => usable.has(page)).sort((a, b) => a - b)
      : [];
    return { panels, off };
  }

  function activePoseFrames(folder: string, result: BookResult): Record<string, string> | null {
    const frames = result.pose_frames as Record<string, string> | null | undefined;
    if (!frames) return frames ?? null;
    const { off } = readPoseReview(folder, result);
    return Object.fromEntries(Object.entries(frames).filter(([page]) => !off.includes(Number(page))));
  }

  function readBookPerformance(folder: string): Record<string, unknown> | null {
    const perfFile = path.join(folder, "performance-manifest.json");
    if (fs.existsSync(perfFile)) {
      try {
        return readJson<Record<string, unknown>>(perfFile);
      } catch {
        return null;
      }
    }
    return null;
  }

  registerJourneys(app, { root: ROOT, output: outputDir, photos: listPhotos, authorize, rateLimit: checkRateLimit });

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      mode: config.mode,
      openai_configured: Boolean(process.env.OPENAI_API_KEY),
      paid_api_paused: paidApiPaused(ROOT),
      gemini_configured: Boolean(process.env.GEMINI_API_KEY),
      azure_configured: Boolean(process.env.AZURE_SPEECH_KEY),
      admin_token_required: Boolean(process.env.FIREFLY_ADMIN_TOKEN),
      capabilities: {
        demo_reader: true,
        voice_studio: true,
        gemini_tts_adapter: Boolean(ttsAi),
        gemini_vision_scan: Boolean(geminiAi),
        live_batch_worker: true,
      },
    });
  });

  app.get("/api/world", (_req, res) => {
    res.json(loadWorld());
  });

  app.get("/api/photos", (_req, res) => {
    const rows = listPhotos().map(({ path: _path, ...rest }) => rest);
    res.json(rows);
  });

  app.get("/api/demo/readiness", (_req, res) => {
    const ready: [string, BookResult][] = [];
    if (config.mode === "demo") {
      for (const [ident, { folder, result }] of listBooks().entries()) {
        if (preparedBookReady(folder, result)) {
          ready.push([ident, result]);
        }
      }
    }
    const rows = listPhotos().map((photo) => {
      const checksum = fs.existsSync(photo.path) ? digest(fs.readFileSync(photo.path)) : null;
      const match = ready.find(([, b]) => checksum && b.input_sha256 === checksum)?.[0] || null;
      return {
        photo_id: photo.id,
        main_id: photo.main_id ?? null,
        status: match ? "ready" : "unavailable",
        book_id: match,
        reason: match ? null : "prepared_demo_unavailable",
      };
    });
    res.json({ mode: config.mode, photos: rows, source: "prepared_authored_demo" });
  });

  app.get("/api/photos/:ident/image", (req, res) => {
    const row = listPhotos().find((p) => p.id === req.params.ident);
    if (!row || !fs.existsSync(row.path)) {
      res.status(404).json({ detail: "Unknown photo" });
      return;
    }
    res.sendFile(row.path);
  });

  app.get("/api/library", (_req, res) => {
    const entries = [...listBooks().entries()].sort((a, b) =>
      String(b[1].result.finished_at).localeCompare(String(a[1].result.finished_at)),
    );
    const seen = new Set<string>();
    const result = [];
    for (const [ident, { folder, result: book }] of entries) {
      const sig = book.world_file ? book.id : `${book.input_sha256}::${book.mode}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      const titles: Record<string, string> = {};
      for (const [lang, rel] of Object.entries(book.story_files || {})) {
        const storyTarget = isSafeRelativePath(folder, rel);
        if (storyTarget && fs.existsSync(storyTarget)) {
          try {
            titles[lang] = readJson<{ title: string }>(storyTarget).title;
          } catch {
            /* skip malformed locale title */
          }
        }
      }
      let pagesCount = 8;
      for (const rel of Object.values(book.story_files || {})) {
        const storyTarget = isSafeRelativePath(folder, rel);
        if (storyTarget && fs.existsSync(storyTarget)) {
          try {
            const parsed = readJson<{ pages?: unknown[] }>(storyTarget);
            if (Array.isArray(parsed.pages) && parsed.pages.length > 0) {
              pagesCount = parsed.pages.length;
              break;
            }
          } catch {
            /* ignore malformed story */
          }
        }
      }
      const fallbackTitle = titles.vi || titles.en || Object.values(titles)[0] || book.id;
      const companionFile = book.companion_audio_file || "audio-manifest-character.json";
      const characterName = (book.personalization as { character_name?: string } | undefined)?.character_name;
      const personal = !ident.startsWith("sample-") && Boolean(characterName);
      result.push({
        id: ident,
        main_id: book.main_id,
        supporting_id: book.supporting_id,
        mode: book.mode,
        title: fallbackTitle,
        titles,
        languages: Object.keys(titles),
        has_character_audio: fs.existsSync(path.join(folder, companionFile)),
        created_at: book.finished_at,
        image: `/api/books/${ident}/files/character.png`,
        species: book.scan?.species,
        color: book.scan?.color,
        pages_count: pagesCount,
        character_name: characterName || null,
        collection: personal ? "personal" : "prepared",
        friend_key: personal && book.input_sha256
          ? digest([book.input_sha256, characterName?.normalize("NFC").toLowerCase()]).slice(0, 20)
          : null,
        topic: book.topic || null,
      });
    }
    res.json(result);
  });

  app.get("/api/books/:ident", (req, res) => {
    const entry = resolveBook(req.params.ident);
    if (!entry) {
      res.status(404).json({ detail: "Unknown book" });
      return;
    }
    const { folder, result } = entry;
    const companion = result.companion_audio_file || "audio-manifest-character.json";
    const companionPath = companion ? path.join(folder, companion) : null;

    const stories: Record<string, unknown> = {};
    for (const [lang, relPath] of Object.entries(result.story_files)) {
      stories[lang] = readJson(path.join(folder, relPath));
    }

    const { quality, backTranslations } = readBookQualityAndBackTranslations(folder);
    const performance = readBookPerformance(folder);

    res.json({
      id: req.params.ident,
      result: result.pose_frames ? { ...result, pose_frames: activePoseFrames(folder, result) } : result,
      stories,
      audio: readJson(path.join(folder, "audio-manifest.json")),
      character_audio: companionPath && fs.existsSync(companionPath) ? readJson(companionPath) : null,
      performance,
      quality,
      back_translations: backTranslations,
      world: result.world_file && isSafeRelativePath(folder, result.world_file as string)
        ? readJson(isSafeRelativePath(folder, result.world_file as string)!) : loadDemoWorld(),
      files_url: `/api/books/${req.params.ident}/files/`,
    });
  });

  app.get("/api/books/:ident/inspector", (req, res) => {
    const entry = resolveBook(req.params.ident);
    if (!entry) {
      res.status(404).json({ detail: "Unknown book" });
      return;
    }
    const { folder, result } = entry;
    const safeReadJson = (rel: string) => {
      const target = isSafeRelativePath(folder, rel);
      return target && fs.existsSync(target) ? readJson(target) : null;
    };
    const eventsPath = path.join(folder, "events.jsonl");
    const events: unknown[] = [];
    if (fs.existsSync(eventsPath)) {
      for (const line of fs.readFileSync(eventsPath, "utf-8").split("\n")) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          events.push(JSON.parse(trimmed));
        } catch {
          events.push({ raw: trimmed });
        }
      }
    }
    const artifacts: { file: string; bytes: number; ext: string }[] = [];
    const walk = (dir: string, relBase = "") => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        if (ent.name.startsWith(".")) continue;
        const rel = relBase ? `${relBase}/${ent.name}` : ent.name;
        const abs = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(abs, rel);
        else if (ent.isFile()) {
          artifacts.push({
            file: rel,
            bytes: fs.statSync(abs).size,
            ext: path.extname(ent.name).toLowerCase(),
          });
        }
      }
    };
    walk(folder);
    const { quality, backTranslations } = readBookQualityAndBackTranslations(folder);
    const audioManifest = safeReadJson("audio-manifest.json") as
      | { provider?: string; model?: string; pages?: { language: string; timing_source?: string; alignment_coverage?: number; duration?: number }[] }
      | null;
    const timingSummary: Record<string, { pages: number; mean_coverage: number; total_duration_s: number }> = {};
    if (audioManifest?.pages) {
      for (const p of audioManifest.pages) {
        const bucket = (timingSummary[p.language] ||= {
          pages: 0,
          mean_coverage: 0,
          total_duration_s: 0,
        });
        bucket.pages += 1;
        bucket.mean_coverage += Number(p.alignment_coverage || 0);
        bucket.total_duration_s += Number(p.duration || 0);
      }
      for (const bucket of Object.values(timingSummary)) {
        if (bucket.pages > 0) {
          bucket.mean_coverage = Number((bucket.mean_coverage / bucket.pages).toFixed(4));
          bucket.total_duration_s = Number(bucket.total_duration_s.toFixed(2));
        }
      }
    }

    res.json({
      id: req.params.ident,
      result,
      scan: safeReadJson("scan.json") || result.scan,
      status: safeReadJson("status.json"),
      character_meta: safeReadJson("character-meta.json"),
      config_used: safeReadJson("config.used.json"),
      prompts: safeReadJson("illustration-prompts.json"),
      audio_provenance: safeReadJson("audio-provenance.json"),
      performance: readBookPerformance(folder),
      events,
      quality,
      back_translations: backTranslations,
      timing_summary: timingSummary,
      artifacts,
    });
  });

  app.get("/api/books/:ident/poses", (req, res) => {
    const entry = resolveBook(req.params.ident);
    if (!entry) {
      res.status(404).json({ detail: "Unknown book" });
      return;
    }
    res.json(readPoseReview(entry.folder, entry.result));
  });

  app.put("/api/books/:ident/poses", (req, res) => {
    if (!authorize(req, res)) return;
    if (!checkRateLimit(req, res)) return;
    const entry = resolveBook(req.params.ident);
    if (!entry) {
      res.status(404).json({ detail: "Unknown book" });
      return;
    }
    const { panels } = readPoseReview(entry.folder, entry.result);
    const usable = new Set(panels.filter((panel) => panel.file).map((panel) => panel.page));
    const off = req.body?.off;
    if (!Array.isArray(off) || off.length > 64 || !off.every((page) => Number.isInteger(page) && usable.has(page))) {
      res.status(400).json({ detail: "off must list pages that have a pose frame" });
      return;
    }
    writeJson(path.join(entry.folder, "pose-review.json"), {
      off: [...new Set(off as number[])].sort((a, b) => a - b),
      updated_at: new Date().toISOString(),
    });
    res.json(readPoseReview(entry.folder, entry.result));
  });

  app.get("/api/books/:ident/files/*", (req, res) => {
    const entry = resolveBook(req.params.ident);
    if (!entry) {
      res.status(404).json({ detail: "Unknown book" });
      return;
    }
    const relName = (req.params as Record<string, string>)["0"] || "";
    const target = isSafeRelativePath(entry.folder, relName);
    if (
      !target ||
      !fs.existsSync(target) ||
      !fs.statSync(target).isFile() ||
      !ALLOWED_BOOK_FILES.has(path.extname(target).toLowerCase())
    ) {
      res.status(404).json({ detail: "Unknown artifact" });
      return;
    }
    res.sendFile(target);
  });

  app.get("/api/books/:ident/download", (req, res) => {
    const entry = resolveBook(req.params.ident);
    if (!entry) {
      res.status(404).json({ detail: "Unknown book" });
      return;
    }
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="${req.params.ident}.zip"`);
    const archive = archiver("zip", { zlib: { level: 6 } });
    archive.on("error", () => {
      if (!res.headersSent) res.status(500).end();
    });
    archive.pipe(res);
    archive.glob("**/*", {
      cwd: entry.folder,
      dot: false,
      nodir: true,
    });
    void archive.finalize();
  });

  app.post("/api/uploads", (req, res, next) => {
    if (!authorize(req, res)) return;
    if (!checkRateLimit(req, res)) return;
    upload.single("file")(req, res, (err: unknown) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
          res.status(413).json({ detail: "Photo limit is 10 MB" });
          return;
        }
        next(err);
        return;
      }
      if (!req.file) {
        res.status(400).json({ detail: "Upload a readable JPEG, PNG or WebP image" });
        return;
      }
      const detected = detectImageExt(req.file.buffer);
      if (!detected) {
        res.status(400).json({ detail: "Upload a readable JPEG, PNG or WebP image" });
        return;
      }
      const dims = readImageDimensions(req.file.buffer, detected.mime);
      if (!dims) {
        res.status(400).json({ detail: "Upload a readable JPEG, PNG or WebP image" });
        return;
      }
      if (dims.width * dims.height > MAX_UPLOAD_MEGAPIXELS) {
        res.status(413).json({ detail: "Image exceeds 24 megapixels limit" });
        return;
      }
      const ident = "upload-" + digest(req.file.buffer).slice(0, 16);
      const filename = ident + detected.ext;
      fs.writeFileSync(path.join(uploadsDir, filename), req.file.buffer);
      const row = {
        id: ident,
        file: filename,
        source: "User upload",
        species: null,
        color: null,
        width: dims.width,
        height: dims.height,
        created_at: new Date().toISOString(),
      };
      writeJson(path.join(uploadsDir, ident + ".json"), row);
      res.json({ ...row, url: `/api/photos/${ident}/image` });
    });
  });

  const ALLOWED_SPECIES = new Set(["rabbit", "cat", "dog", "duck", "turtle"]);
  const ALLOWED_COLORS = new Set(["white", "black", "brown", "orange", "yellow"]);
  const SPECIES_TO_FRIEND: Record<string, string> = {
    rabbit: "mimi",
    cat: "nori",
    dog: "bobo",
    duck: "lulu",
    turtle: "tilo",
  };

  function resolveBookForSpecies(species: string): string | null {
    const mainId = SPECIES_TO_FRIEND[species];
    if (!mainId) return null;
    for (const [ident, { folder, result }] of listBooks().entries()) {
      if (
        result.main_id === mainId &&
        !ident.includes("festival-all-stars") &&
        preparedBookReady(folder, result)
      ) {
        return ident;
      }
    }
    return null;
  }

  app.get("/api/scans/:ident", (req, res) => {
    const ident = req.params.ident;
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(ident)) {
      res.status(400).json({ detail: "Invalid scan identifier" });
      return;
    }
    const scanFile = path.join(scansDir, `${ident}.json`);
    if (!fs.existsSync(scanFile)) {
      res.status(404).json({ detail: "Scan result not found" });
      return;
    }
    res.json(readJson(scanFile));
  });

  app.post("/api/scan", async (req, res) => {
    if (!authorize(req, res)) return;
    if (!checkRateLimit(req, res)) return;
    const photoId = typeof req.body?.photo_id === "string" ? req.body.photo_id.trim() : "";
    if (!photoId) {
      res.status(422).json({ detail: "photo_id is required" });
      return;
    }
    const photo = listPhotos().find((p) => p.id === photoId);
    if (!photo || !fs.existsSync(photo.path)) {
      res.status(404).json({ detail: "Unknown photo ID" });
      return;
    }

    const imgBuf = fs.readFileSync(photo.path);
    const detected = detectImageExt(imgBuf);
    if (!detected) {
      res.status(400).json({ detail: "Unreadable image format" });
      return;
    }
    const photoSha = digest(imgBuf);

    // 1. Live Vision scan via Gemini when GEMINI_API_KEY is configured
    if (geminiAi) {
      const scanPromptPath = path.join(ROOT, "prompts/scan.md");
      const basePrompt = fs.existsSync(scanPromptPath)
        ? fs.readFileSync(scanPromptPath, "utf-8")
        : "";
      const promptText =
        basePrompt
          .replace("{species}", "rabbit, cat, dog, duck, turtle")
          .replace("{colors}", "white, black, brown, orange, yellow") +
        "\n\nReturn strict JSON matching the schema. For bbox, return normalized [xmin, ymin, xmax, ymax] coordinates in 0..1 relative to image width and height, or [] when unknown.";

      try {
        const response = await geminiAi.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: detected.mime,
                  data: imgBuf.toString("base64"),
                },
              },
              { text: promptText },
            ],
          },
          config: {
            systemInstruction:
              "You are a computer-vision animal recognition classifier for a children's picture-book app. Be strictly accurate on the 5 supported species (rabbit, cat, dog, duck, turtle) and 5 coat/shell colors (white, black, brown, orange, yellow). Reject unrelated animals as unknown.",
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                species: {
                  type: Type.STRING,
                  description:
                    "One of: rabbit, cat, dog, duck, turtle, or unknown.",
                },
                color: {
                  type: Type.STRING,
                  description:
                    "Dominant animal color: white, black, brown, orange, yellow, or none if unknown.",
                },
                confidence: {
                  type: Type.NUMBER,
                  description: "Model confidence score between 0 and 1.",
                },
                ambiguous_color: {
                  type: Type.BOOLEAN,
                  description: "True if coat/shell has multiple competing colors.",
                },
                reason: {
                  type: Type.STRING,
                  description: "Short visual explanation of the dominant subject.",
                },
                bbox: {
                  type: Type.ARRAY,
                  items: { type: Type.NUMBER },
                  description:
                    "Normalized [xmin, ymin, xmax, ymax] in 0..1, or empty array when unknown.",
                },
              },
              required: [
                "species",
                "color",
                "confidence",
                "ambiguous_color",
                "reason",
                "bbox",
              ],
            },
          },
        });

        const parsed = JSON.parse((response.text ?? "{}").trim()) as {
          species?: string;
          color?: string | null;
          confidence?: number;
          ambiguous_color?: boolean;
          reason?: string;
          bbox?: number[];
        };

        const rawSpecies = String(parsed.species || "unknown").toLowerCase().trim();
        const species = ALLOWED_SPECIES.has(rawSpecies) ? rawSpecies : "unknown";
        const rawColor = String(parsed.color || "").toLowerCase().trim();
        const color =
          species === "unknown" || !ALLOWED_COLORS.has(rawColor) ? null : rawColor;
        const confidence = Math.max(0, Math.min(1, Number(parsed.confidence ?? 0.5)));
        const bbox =
          species !== "unknown" &&
          Array.isArray(parsed.bbox) &&
          parsed.bbox.length === 4 &&
          parsed.bbox.every((n) => Number.isFinite(n))
            ? parsed.bbox.map((n) => Math.max(0, Math.min(1, Number(n))))
            : [];
        const mainId = SPECIES_TO_FRIEND[species] || null;
        // A live scan is input for a new job, never a species-only shortcut to a stock book.
        const bookId = null;

        const scanRecord = {
          photo_id: photo.id,
          file: photo.file,
          sha256: photoSha,
          species,
          color,
          main_id: mainId,
          book_id: bookId,
          confidence,
          ambiguous_color: Boolean(parsed.ambiguous_color),
          reason: String(parsed.reason || ""),
          bbox,
          scan_source: "live_gemini_vision",
          model: "gemini-4-hydrogen",
          scanned_at: new Date().toISOString(),
        };

        writeJson(path.join(scansDir, `${photo.id}.json`), scanRecord);
        const uploadMetaPath = path.join(uploadsDir, `${photo.id}.json`);
        if (fs.existsSync(uploadMetaPath)) {
          const uploadMeta = readJson<Record<string, unknown>>(uploadMetaPath);
          writeJson(uploadMetaPath, {
            ...uploadMeta,
            species,
            color,
            main_id: mainId,
            confidence,
            bbox,
          });
        }

        res.json(scanRecord);
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Vision scan failed";
        const status = msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") ? 429 : 502;
        res.status(status).json({ detail: `Animal scan failed: ${msg}` });
        return;
      }
    }

    // 2. When GEMINI_API_KEY is absent, allow explicitly labeled recorded benchmark rows for the 10 test photos only
    const evidencePath = path.join(ROOT, "docs/evidence/scan/metrics.json");
    if (fs.existsSync(evidencePath)) {
      try {
        const evidence = readJson<{
          rows?: {
            file: string;
            prediction: {
              species: string;
              color: string | null;
              confidence: number;
              reason: string;
              ambiguous_color: boolean;
              bbox: number[];
            };
          }[];
        }>(evidencePath);
        const row = evidence.rows?.find((r) => r.file === photo.file);
        if (row) {
          const species = ALLOWED_SPECIES.has(row.prediction.species)
            ? row.prediction.species
            : "unknown";
          const mainId = SPECIES_TO_FRIEND[species] || null;
          const bookId = species !== "unknown" ? resolveBookForSpecies(species) : null;
          const scanRecord = {
            photo_id: photo.id,
            file: photo.file,
            sha256: photoSha,
            species,
            color: row.prediction.color,
            main_id: mainId,
            book_id: bookId,
            confidence: row.prediction.confidence,
            ambiguous_color: row.prediction.ambiguous_color,
            reason: row.prediction.reason,
            bbox: row.prediction.bbox || [],
            scan_source: "recorded_benchmark_fixture",
            model: "recorded-scan-evidence",
            scanned_at: new Date().toISOString(),
          };
          writeJson(path.join(scansDir, `${photo.id}.json`), scanRecord);
          res.json(scanRecord);
          return;
        }
      } catch {
        /* ignore malformed benchmark evidence */
      }
    }

    res.status(503).json({
      detail:
        "Live animal scan requires GEMINI_API_KEY on the server. Configure GEMINI_API_KEY in Settings > Secrets, or test with the labeled sample photos.",
    });
  });

  app.post("/api/jobs", (req, res) => {
    if (!authorize(req, res)) return;
    if (!checkRateLimit(req, res)) return;
    if (config.mode === "live" && !process.env.OPENAI_API_KEY) {
      res.status(503).json({
        detail:
          "OPENAI_API_KEY is not configured. Copy .env.example to .env and set it locally, or use demo mode for prepared authored fixtures.",
      });
      return;
    }
    const photoIds = Array.isArray(req.body?.photo_ids)
      ? [...new Set((req.body.photo_ids as unknown[]).filter((x): x is string => typeof x === "string"))]
      : [];
    if (photoIds.length < 1 || photoIds.length > 10) {
      res.status(422).json({ detail: "Select between 1 and 10 photos" });
      return;
    }
    const allPhotos = listPhotos();
    const byId = new Map(allPhotos.map((p) => [p.id, p]));
    if (photoIds.some((id) => !byId.has(id))) {
      res.status(400).json({ detail: "Unknown photo ID" });
      return;
    }

    if (config.mode === "demo") {
      const readyBooks = [...listBooks().entries()].filter(([, { folder, result }]) =>
        preparedBookReady(folder, result),
      );
      const results = photoIds.map((pid) => {
        const photo = byId.get(pid)!;
        const sha = fs.existsSync(photo.path) ? digest(fs.readFileSync(photo.path)) : null;
        const match = readyBooks.find(([, b]) => sha && b.result.input_sha256 === sha);
        if (match) {
          return { id: match[0], status: "complete", step: "complete" };
        }
        return {
          id: pid,
          status: photo.species === "unknown" ? "skipped_unknown" : "failed",
          step: "scan",
          reason: "prepared_demo_unavailable",
        };
      });
      const completed = results.filter((r) => r.status === "complete").length;
      const unknown = results.filter((r) => r.status === "skipped_unknown").length;
      const failed = results.length - completed - unknown;
      const ident = crypto.randomBytes(8).toString("hex");
      const job = {
        id: ident,
        status: completed > 0 ? "complete" : "failed",
        mode: config.mode,
        photo_ids: photoIds,
        photos: results,
        created_at: new Date().toISOString(),
        finished_at: new Date().toISOString(),
        summary: { photos: results, completed, unknown, failed },
      };
      writeJson(path.join(jobsDir, `${ident}.json`), job);
      res.status(202).json(job);
      return;
    }

    res.status(503).json({
      detail:
        "Live generation requires running the AI pipeline worker; switch to demo mode for prepared authored books.",
    });
  });

  app.get("/api/jobs/:ident", (req, res) => {
    const ident = req.params.ident;
    const jobFile = path.join(jobsDir, `${ident}.json`);
    if (!/^[0-9a-f]{16}$/.test(ident) || !fs.existsSync(jobFile)) {
      res.status(404).json({ detail: "Unknown job" });
      return;
    }
    res.json(readJson(jobFile));
  });

  const LANGUAGE_SPEECH_INSTRUCTIONS: Record<string, string> = {
    vi: "Speak clear, warm standard Vietnamese with accurate 6 lexical tones, gentle storybook pacing for ages 5–7.",
    en: "Speak warm, soothing English fairy-tale narration with clear articulation and gentle pauses for ages 5–7.",
    "fr-FR": "Parlez un français doux, chaleureux et bien articulé, adapté aux contes pour enfants de 5 à 7 ans.",
    "es-ES": "Habla español claro, cálido y expresivo con ritmo pausado ideal para cuentos infantiles de 5 a 7 años.",
  };

  app.get("/api/voices/providers", (_req, res) => {
    res.json({
      spend_policy: "confirmation_required",
      language_specialties: {
        vi: {
          label: "Tiếng Việt",
          recommended_voices: ["sage", "vi-VN-HoaiMyNeural", "vi-VN-NamMinhNeural", "Kore"],
          note: "Giọng OpenAI Sage ấm áp, truyền cảm chuẩn thanh điệu tiếng Việt.",
        },
        en: {
          label: "English",
          recommended_voices: ["en-US-AvaNeural", "en-US-AndrewNeural", "marin", "sage", "Aoede"],
          note: "Warm picture-book English storytelling voices.",
        },
        "fr-FR": {
          label: "Français",
          recommended_voices: ["fr-FR-DeniseNeural", "fr-FR-HenriNeural", "shimmer", "verse", "Aoede"],
          note: "Voix françaises natives douces et chantantes.",
        },
        "es-ES": {
          label: "Español",
          recommended_voices: ["es-ES-ElviraNeural", "es-ES-AlvaroNeural", "coral", "ash", "Kore"],
          note: "Voces españolas cálidas y expresivas.",
        },
      },
      providers: [
        {
          id: "gemini_tts",
          label: "Gemini Multilingual TTS",
          configured: Boolean(process.env.GEMINI_API_KEY),
          paid: false,
          models: [
            "gemini-2.5-flash-preview-tts",
            "gemini-3.8-flash-lite-tts",
            "gemini-3.8-flash-tts",
          ],
          voices: ["Kore", "Puck", "Zephyr", "Aoede", "Leda", "Charon", "Fenrir"],
          note: "Hỗ trợ đa ngôn ngữ tự nhiên (Tiếng Việt, English, Français, Español) theo giọng từng bạn nhỏ.",
        },
        {
          id: "openai_realtime",
          label: "OpenAI Storytelling Speech",
          configured: Boolean(process.env.OPENAI_API_KEY),
          paid: true,
          models: ["gpt-4o-mini-tts", "gpt-realtime-2.1-mini"],
          voices: ["coral", "shimmer", "ash", "verse", "sage", "marin", "cedar", "alloy"],
          note: "Giọng kể chuyện biểu cảm đa ngôn ngữ (vi, en, fr-FR, es-ES) với điều chỉnh cảm xúc từng vai.",
        },
        {
          id: "azure_speech",
          label: "Azure Native Neural Voices",
          configured: Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION),
          paid: false,
          models: ["Neural"],
          voices: [
            "vi-VN-HoaiMyNeural",
            "vi-VN-NamMinhNeural",
            "en-US-AvaNeural",
            "fr-FR-DeniseNeural",
            "es-ES-ElviraNeural",
          ],
          note: "Giọng bản ngữ chuyên biệt từng quốc gia (Hoài My/Nam Minh, Ava, Denise, Elvira).",
        },
      ],
    });
  });

  app.post("/api/voices/audition-estimate", (req, res) => {
    const provider = String(req.body?.provider || "openai_realtime");
    const model = String(req.body?.model || "gpt-4o-mini-tts");
    const text = String(req.body?.text || "");
    if (!text.trim() || text.length > 2000) {
      res.status(422).json({ detail: "Text must be between 1 and 2000 characters." });
      return;
    }
    res.json({
      ...estimateVoiceAuditionCost(provider, model, text),
      confirmation_required: true,
    });
  });

  app.post("/api/voices/audition", async (req, res) => {
    if (!authorize(req, res)) return;
    if (!checkRateLimit(req, res)) return;
    const provider = String(req.body?.provider || "");
    const model = String(req.body?.model || "gpt-4o-mini-tts");
    const language = typeof req.body?.language === "string" ? req.body.language : "vi";
    const defaultVoice = language === "vi" ? "sage" : "coral";
    const voice = String(req.body?.voice || defaultVoice);
    const text = String(req.body?.text || "");
    const userStyle = typeof req.body?.style === "string" ? req.body.style.trim() : "";
    const langInstruction = LANGUAGE_SPEECH_INSTRUCTIONS[language] || LANGUAGE_SPEECH_INSTRUCTIONS.vi;
    const style = userStyle ? `${langInstruction} ${userStyle}` : langInstruction;
    const confirmed = req.body?.confirmed === true;

    if (!text.trim() || text.length > 1000) {
      res.status(422).json({ detail: "Audition text must be 1–1000 characters." });
      return;
    }
    if (!confirmed) {
      res.status(400).json({
        detail: "Confirmation is required before generating a live voice preview.",
        estimate: estimateVoiceAuditionCost(provider, model, text),
      });
      return;
    }

    if (provider === "gemini_tts") {
      if (!ttsAi) {
        res.status(503).json({
          detail: "Gemini TTS is not enabled on this server yet.",
        });
        return;
      }
      const allowedModels = new Set([
        "gemini-2.5-flash-preview-tts",
        "gemini-3.8-flash-lite-tts",
        "gemini-3.8-flash-tts",
      ]);
      const selectedModel = allowedModels.has(model) ? model : "gemini-2.5-flash-preview-tts";
      try {
        const response = await ttsAi.models.generateContent({
          model: selectedModel,
          contents: [
            {
              role: "user",
              parts: [
                {
                  text,
                  speechMetadata: { style },
                } as unknown as { text: string },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voice },
              },
            },
          },
        });
        const base64Audio =
          response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
          res.status(502).json({ detail: "Gemini TTS returned an empty audio payload." });
          return;
        }
        res.json({
          provider: "gemini_tts",
          model: selectedModel,
          voice,
          language,
          mime_type: "audio/wav",
          audio_base64: base64Audio,
          estimate: estimateVoiceAuditionCost(provider, selectedModel, text),
        });
        return;
      } catch (error) {
        res.status(502).json({
          detail: (error as Error).message || "Gemini TTS request failed.",
        });
        return;
      }
    }

    if (provider === "openai_realtime" || provider === "openai_tts") {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          detail: "OpenAI Speech is not configured on this server.",
        });
        return;
      }
      const allowedVoices = new Set([
        "alloy",
        "ash",
        "coral",
        "sage",
        "shimmer",
        "verse",
        "marin",
        "cedar",
      ]);
      const selectedVoice = allowedVoices.has(voice) ? voice : "coral";
      const selectedModel = model === "tts-1" || model === "tts-1-hd" ? model : "gpt-4o-mini-tts";
      try {
        const openaiRes = await fetch(`${OPENAI_BASE_URL}/audio/speech`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: selectedModel,
            voice: selectedVoice,
            input: text,
            instructions: style,
            response_format: "mp3",
          }),
        });
        if (!openaiRes.ok) {
          const errText = await openaiRes.text();
          res.status(502).json({
            detail: `OpenAI Speech error (${openaiRes.status}): ${errText.slice(0, 220)}`,
          });
          return;
        }
        const buf = Buffer.from(await openaiRes.arrayBuffer());
        res.json({
          provider: "openai_realtime",
          model: selectedModel,
          voice: selectedVoice,
          language,
          mime_type: "audio/mpeg",
          audio_base64: buf.toString("base64"),
          estimate: estimateVoiceAuditionCost(provider, selectedModel, text),
        });
        return;
      } catch (error) {
        res.status(502).json({
          detail: (error as Error).message || "OpenAI Speech request failed.",
        });
        return;
      }
    }

    res.status(503).json({
      detail: `Provider '${provider}' live audition is not enabled on this preview server; configure credentials or listen to recorded studio references.`,
    });
  });

  // Persistent disk-cached OpenAI Speech playback (defaults to OpenAI 'sage' for Vietnamese)
  const ttsCacheDir = path.join(outputDir, "tts-cache");
  const ttsInFlight = new Map<string, Promise<Buffer>>();
  const TTS_ALLOWED_VOICES = new Set([
    "alloy",
    "ash",
    "coral",
    "sage",
    "shimmer",
    "verse",
    "marin",
    "cedar",
  ]);
  const OPENAI_VOICE_DEFAULTS: Record<string, Record<string, string>> = {
    vi: {
      bobo: "sage",
      nori: "sage",
      mimi: "sage",
      lulu: "sage",
      tilo: "sage",
      pip: "sage",
      narrator: "sage",
    },
    en: {
      bobo: "ash",
      nori: "shimmer",
      mimi: "alloy",
      lulu: "verse",
      tilo: "sage",
      pip: "cedar",
      narrator: "marin",
    },
    "fr-FR": {
      bobo: "sage",
      nori: "shimmer",
      mimi: "coral",
      lulu: "verse",
      tilo: "ash",
      pip: "cedar",
      narrator: "shimmer",
    },
    "es-ES": {
      bobo: "ash",
      nori: "coral",
      mimi: "shimmer",
      lulu: "verse",
      tilo: "sage",
      pip: "cedar",
      narrator: "coral",
    },
  };

  app.post("/api/tts/speak", async (req, res) => {
    if (!authorize(req, res)) return;
    const text = String(req.body?.text || "").trim();
    const language = typeof req.body?.language === "string" ? req.body.language : "vi";
    const speaker = typeof req.body?.speaker === "string" ? req.body.speaker : "narrator";
    const requestedVoice = typeof req.body?.voice === "string" ? req.body.voice : "";
    if (!text || text.length > 1000) {
      res.status(422).json({ detail: "Speech text must be 1–1000 characters." });
      return;
    }
    const defaultVoice =
      language === "vi"
        ? "sage"
        : OPENAI_VOICE_DEFAULTS[language]?.[speaker] || "sage";
    const voice = TTS_ALLOWED_VOICES.has(requestedVoice)
      ? requestedVoice
      : defaultVoice;
    const model = "gpt-4o-mini-tts";
    const instruction =
      LANGUAGE_SPEECH_INSTRUCTIONS[language] || LANGUAGE_SPEECH_INSTRUCTIONS.vi;

    const cacheKey = digest({ model, voice, language, text });
    const cacheFile = path.join(ttsCacheDir, `${cacheKey}.mp3`);

    if (fs.existsSync(cacheFile)) {
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("X-TTS-Voice", voice);
      res.setHeader("X-TTS-Cache", "HIT");
      res.sendFile(cacheFile);
      return;
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      res.status(503).json({ detail: "OpenAI Speech is not configured on this server." });
      return;
    }

    if (!checkRateLimit(req, res)) return;

    try {
      let pending = ttsInFlight.get(cacheKey);
      if (!pending) {
        pending = (async () => {
          const openaiRes = await fetch(`${OPENAI_BASE_URL}/audio/speech`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model,
              voice,
              input: text,
              instructions: instruction,
              response_format: "mp3",
            }),
          });
          if (!openaiRes.ok) {
            const errText = await openaiRes.text();
            throw new Error(`OpenAI Speech error (${openaiRes.status}): ${errText.slice(0, 200)}`);
          }
          const buf = Buffer.from(await openaiRes.arrayBuffer());
          fs.mkdirSync(ttsCacheDir, { recursive: true });
          const tmp = `${cacheFile}.${process.pid}.tmp`;
          fs.writeFileSync(tmp, buf);
          fs.renameSync(tmp, cacheFile);
          return buf;
        })();
        ttsInFlight.set(cacheKey, pending);
        pending.finally(() => ttsInFlight.delete(cacheKey)).catch(() => {});
      }
      const audioBuf = await pending;
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("X-TTS-Voice", voice);
      res.setHeader("X-TTS-Cache", "MISS");
      res.send(audioBuf);
    } catch (error) {
      res.status(502).json({
        detail: (error as Error).message || "Speech synthesis unavailable.",
      });
    }
  });

  app.get("/api/settings", (_req, res) => {
    const ledgerCandidates = [
      path.join(outputDir, "budget-ledger.json"),
      path.join(ROOT, "outputs/live/budget-ledger.json"),
    ];
    let budgetLedger: unknown = null;
    for (const candidate of ledgerCandidates) {
      if (fs.existsSync(candidate)) {
        try {
          budgetLedger = readJson(candidate);
          break;
        } catch {
          /* ignore malformed ledger */
        }
      }
    }

    res.json({
      mode: config.mode,
      text_model: config.text?.model,
      image_model: config.image?.model,
      voice_model: config.voice?.model,
      audio_languages: config.audio_languages,
      bonuses: config.bonuses,
      alignment: config.alignment,
      providers_configured: {
        openai: Boolean(process.env.OPENAI_API_KEY),
        gemini: Boolean(process.env.GEMINI_API_KEY),
        azure_speech: Boolean(process.env.AZURE_SPEECH_KEY),
        elevenlabs: Boolean(process.env.ELEVENLABS_API_KEY),
      },
      budget_ledger: budgetLedger,
      note: "Configuration is not evidence of a successful live run.",
    });
  });

  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ detail: "API endpoint not found" });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith("/api/")) {
      next(err);
      return;
    }
    const status =
      typeof (err as { status?: number })?.status === "number"
        ? (err as { status: number }).status
        : 500;
    const message =
      err instanceof Error ? err.message : "Unexpected server error";
    res.status(status).json({ detail: message });
  });

  const isSpaHtmlRequest = (req: Request) => {
    if (req.method !== "GET" || req.path.startsWith("/api/")) return false;
    const ext = path.extname(req.path).toLowerCase();
    return !ext || ext === ".html";
  };

  if (process.env.NODE_ENV === "production") {
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (!isSpaHtmlRequest(req)) {
        next();
        return;
      }
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
        return;
      }
      next();
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      configFile: path.resolve(ROOT, "frontend/vite.config.ts"),
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: "mpa",
    });
    app.use(vite.middlewares);
    app.use(async (req: Request, res: Response, next: NextFunction) => {
      if (!isSpaHtmlRequest(req)) {
        next();
        return;
      }
      try {
        const htmlPath = path.join(ROOT, "frontend/index.html");
        const template = fs.readFileSync(htmlPath, "utf-8");
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).setHeader("Content-Type", "text/html").end(html);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  }

  const server = app.listen(PORT, HOST, () => {
    const address = server.address();
    const port = address && typeof address === "object" ? address.port : PORT;
    console.log(`Firefly Garden server listening on http://localhost:${port} (mode: ${config.mode})`);
  });
  server.on("error", (error: NodeJS.ErrnoException) => {
    console.error(error.code === "EADDRINUSE"
      ? `Port ${PORT} is already in use. Stop the other server or set PORT to another port (see README.md).`
      : `Could not start Firefly Garden: ${error.message}`);
    process.exit(1);
  });
}

void startServer().catch((error: unknown) => {
  console.error(`Could not start Firefly Garden: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
