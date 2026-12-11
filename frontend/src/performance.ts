import type { PerformanceManifest, PerformanceSegment } from "./types";

const VALID_LANGUAGES = new Set(["en", "vi", "fr-FR", "es-ES"]);
const VALID_EMOTIONS = new Set([
  "greeting",
  "curiosity",
  "surprise",
  "concern",
  "thinking",
  "listening",
  "encouragement",
  "focused_action",
  "happiness",
  "calm_ending",
]);

export function validatePerformanceManifest(
  raw: unknown,
  bookId: string,
  language: string,
  pageNumber: number,
  expectedAudioFile?: string,
): PerformanceManifest | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<PerformanceManifest>;
  if (candidate.version !== 1) return null;
  if (candidate.book_id !== bookId) return null;
  if (!candidate.language || !VALID_LANGUAGES.has(candidate.language) || candidate.language !== language) {
    return null;
  }
  if (candidate.page !== pageNumber || typeof candidate.duration !== "number" || candidate.duration <= 0) {
    return null;
  }
  if (expectedAudioFile && candidate.audio_file !== expectedAudioFile) {
    return null;
  }
  if (!Array.isArray(candidate.segments) || !Array.isArray(candidate.visemes)) {
    return null;
  }
  // R4A contract: never synthesize unmeasured visemes
  if (candidate.visemes.length > 0) return null;

  let prevEnd = 0;
  for (const seg of candidate.segments) {
    if (!seg || typeof seg !== "object") return null;
    if (!/^p[1-8]s[1-9][0-9]*$/.test(seg.segment_id || "")) return null;
    if (!VALID_EMOTIONS.has(seg.emotion || "")) return null;
    if (seg.timing_source === "unmeasured") {
      if (seg.start !== null || seg.end !== null) return null;
    } else {
      if (
        typeof seg.start !== "number" ||
        typeof seg.end !== "number" ||
        seg.start < prevEnd ||
        seg.end < seg.start ||
        seg.end > candidate.duration + 0.05
      ) {
        return null;
      }
      prevEnd = seg.end;
    }
  }
  return candidate as PerformanceManifest;
}

export function activePerformanceSegment(
  manifest: PerformanceManifest | null,
  currentTimeSeconds: number,
  isPlaying: boolean,
): PerformanceSegment | null {
  if (!manifest || !isPlaying) return null;
  return (
    manifest.segments.find(
      (s) =>
        s.timing_source !== "unmeasured" &&
        s.start !== null &&
        s.end !== null &&
        currentTimeSeconds >= s.start &&
        currentTimeSeconds < s.end,
    ) || null
  );
}
