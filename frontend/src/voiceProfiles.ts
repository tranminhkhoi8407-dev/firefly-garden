import type { LocaleCode } from "./types";

export type LanguageVoiceProfile = {
  locale: LocaleCode;
  bcp47: string;
  languageName: string;
  nativeSpecialty: string;
  browserVoiceHints: RegExp[];
  recommendedOpenAIVoice: Record<string, string>;
  recommendedGeminiVoice: Record<string, string>;
  recommendedAzureVoice: Record<string, string>;
  deliveryInstruction: string;
};

export const LANGUAGE_VOICE_PROFILES: Record<LocaleCode, LanguageVoiceProfile> = {
  vi: {
    locale: "vi",
    bcp47: "vi-VN",
    languageName: "Tiếng Việt",
    nativeSpecialty: "OpenAI Sage — Giọng kể tiếng Việt ấm áp, tự nhiên, chuẩn thanh điệu",
    browserVoiceHints: [
      /hoaimy|hoài\s*my/i,
      /namminh|nam\s*minh/i,
      /google\s*tiếng\s*việt|tieng\s*viet/i,
      /linh|microsoft.*viet/i,
      /natural|neural/i,
    ],
    recommendedOpenAIVoice: {
      bobo: "sage",
      nori: "shimmer",
      mimi: "coral",
      lulu: "verse",
      tilo: "sage",
      pip: "cedar",
      narrator: "sage",
    },
    recommendedGeminiVoice: {
      bobo: "Puck",
      nori: "Zephyr",
      mimi: "Kore",
      lulu: "Aoede",
      tilo: "Charon",
      pip: "Leda",
      narrator: "Kore",
    },
    recommendedAzureVoice: {
      bobo: "vi-VN-NamMinhNeural",
      nori: "vi-VN-HoaiMyNeural",
      mimi: "vi-VN-HoaiMyNeural",
      lulu: "vi-VN-HoaiMyNeural",
      tilo: "vi-VN-NamMinhNeural",
      pip: "vi-VN-NamMinhNeural",
      narrator: "vi-VN-HoaiMyNeural",
    },
    deliveryInstruction:
      "Speak warm, crystal-clear standard Vietnamese with accurate 6 lexical tones, gentle fairy-tale pacing for children aged 5-7.",
  },
  en: {
    locale: "en",
    bcp47: "en-US",
    languageName: "English",
    nativeSpecialty: "Warm American/British picture-book voices (Ava / Samantha / Andrew / Puck)",
    browserVoiceHints: [
      /ava|samantha|jenny|aria/i,
      /google\s*us\s*english|google\s*uk\s*english/i,
      /microsoft.*(ava|andrew|aria|sonia)/i,
      /daniel|karen|moira/i,
      /natural|neural/i,
    ],
    recommendedOpenAIVoice: {
      bobo: "ash",
      nori: "shimmer",
      mimi: "alloy",
      lulu: "verse",
      tilo: "sage",
      pip: "cedar",
      narrator: "marin",
    },
    recommendedGeminiVoice: {
      bobo: "Puck",
      nori: "Aoede",
      mimi: "Kore",
      lulu: "Zephyr",
      tilo: "Charon",
      pip: "Leda",
      narrator: "Aoede",
    },
    recommendedAzureVoice: {
      bobo: "en-US-AndrewNeural",
      nori: "en-US-AvaNeural",
      mimi: "en-US-JennyNeural",
      lulu: "en-US-AriaNeural",
      tilo: "en-US-GuyNeural",
      pip: "en-US-BrianNeural",
      narrator: "en-US-AvaNeural",
    },
    deliveryInstruction:
      "Speak warm, soothing English picture-book narration with friendly expression and gentle pauses for ages 5-7.",
  },
  "fr-FR": {
    locale: "fr-FR",
    bcp47: "fr-FR",
    languageName: "Français",
    nativeSpecialty: "Voix françaises natives douces pour enfants (Denise / Amélie / Thomas / Aoede)",
    browserVoiceHints: [
      /denise|amélie|amelie|audrey/i,
      /google\s*français|google\s*francais/i,
      /thomas|henri|hortense|celine|céline/i,
      /microsoft.*fr/i,
      /natural|neural/i,
    ],
    recommendedOpenAIVoice: {
      bobo: "sage",
      nori: "shimmer",
      mimi: "coral",
      lulu: "verse",
      tilo: "ash",
      pip: "cedar",
      narrator: "shimmer",
    },
    recommendedGeminiVoice: {
      bobo: "Charon",
      nori: "Aoede",
      mimi: "Leda",
      lulu: "Zephyr",
      tilo: "Puck",
      pip: "Kore",
      narrator: "Aoede",
    },
    recommendedAzureVoice: {
      bobo: "fr-FR-HenriNeural",
      nori: "fr-FR-DeniseNeural",
      mimi: "fr-FR-DeniseNeural",
      lulu: "fr-FR-EloiseNeural",
      tilo: "fr-FR-HenriNeural",
      pip: "fr-FR-JeromeNeural",
      narrator: "fr-FR-DeniseNeural",
    },
    deliveryInstruction:
      "Parlez un français doux, chantant et bien articulé, adapté aux histoires du soir pour les enfants de 5 à 7 ans.",
  },
  "es-ES": {
    locale: "es-ES",
    bcp47: "es-ES",
    languageName: "Español",
    nativeSpecialty: "Voces españolas cálidas para cuentos infantiles (Elvira / Mónica / Álvaro / Kore)",
    browserVoiceHints: [
      /elvira|lucía|lucia|mónica|monica/i,
      /google\s*español|google\s*espanol/i,
      /álvaro|alvaro|jorge|helena|paloma/i,
      /microsoft.*(elvira|alvaro|paloma)/i,
      /natural|neural/i,
    ],
    recommendedOpenAIVoice: {
      bobo: "ash",
      nori: "coral",
      mimi: "shimmer",
      lulu: "verse",
      tilo: "sage",
      pip: "cedar",
      narrator: "coral",
    },
    recommendedGeminiVoice: {
      bobo: "Puck",
      nori: "Kore",
      mimi: "Zephyr",
      lulu: "Aoede",
      tilo: "Charon",
      pip: "Leda",
      narrator: "Kore",
    },
    recommendedAzureVoice: {
      bobo: "es-ES-AlvaroNeural",
      nori: "es-ES-ElviraNeural",
      mimi: "es-ES-ElviraNeural",
      lulu: "es-ES-AbrilNeural",
      tilo: "es-ES-AlvaroNeural",
      pip: "es-ES-ArnauNeural",
      narrator: "es-ES-ElviraNeural",
    },
    deliveryInstruction:
      "Habla español claro, cálido y expresivo con ritmo pausado ideal para cuentos infantiles de 5 a 7 años.",
  },
};

export function getLanguageVoiceProfile(locale: string): LanguageVoiceProfile {
  return (
    LANGUAGE_VOICE_PROFILES[locale as LocaleCode] || LANGUAGE_VOICE_PROFILES.vi
  );
}

/**
 * Selects the highest-quality native SpeechSynthesisVoice available for the exact language,
 * optionally preferring distinct warmth/brightness depending on the character speaker.
 */
export function pickSpecializedBrowserVoice(
  locale: string,
  speakerId = "narrator",
): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const profile = getLanguageVoiceProfile(locale);
  const bcp = profile.bcp47.toLowerCase();
  const short = bcp.split("-")[0];

  const exactLang = voices.filter((v) => v.lang.toLowerCase() === bcp);
  const prefixLang = voices.filter((v) => v.lang.toLowerCase().startsWith(short));
  const pool = exactLang.length ? exactLang : prefixLang;
  if (!pool.length) return null;

  const isMaleOrDeepRole = speakerId === "bobo" || speakerId === "tilo";
  const scored = pool.map((v, idx) => {
    let score = 0;
    const name = v.name.toLowerCase();
    if (v.lang.toLowerCase() === bcp) score += 20;
    if (/natural|neural|online/i.test(name)) score += 30;
    if (/google|microsoft|apple/i.test(name)) score += 12;
    if (/enhanced|premium/i.test(name)) score += 10;
    profile.browserVoiceHints.forEach((re, rank) => {
      if (re.test(name)) score += (profile.browserVoiceHints.length - rank) * 8;
    });
    if (isMaleOrDeepRole && /namminh|andrew|guy|henri|thomas|alvaro|jorge|daniel|male/i.test(name)) {
      score += 18;
    } else if (!isMaleOrDeepRole && /hoaimy|linh|ava|samantha|jenny|aria|denise|amelie|elvira|monica|female/i.test(name)) {
      score += 14;
    }
    return { v, score, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return scored[0]?.v || pool[0];
}

export function resolveOpenAIVoice(locale: string, speakerId = "narrator"): string {
  const profile = getLanguageVoiceProfile(locale);
  if (profile.locale === "vi") return "sage";
  return profile.recommendedOpenAIVoice[speakerId] || "sage";
}

const clientSpeechCache = new Map<string, Promise<string | null>>();

export function fetchOpenAISpeechUrl(params: {
  text: string;
  language: string;
  speaker?: string;
  voice?: string;
}): Promise<string | null> {
  const trimmed = params.text.trim();
  if (!trimmed) return Promise.resolve(null);
  const voice = params.voice || resolveOpenAIVoice(params.language, params.speaker);
  const key = `${params.language}|${voice}|${trimmed}`;
  const existing = clientSpeechCache.get(key);
  if (existing) return existing;

  const task = fetch("/api/tts/speak", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: trimmed.slice(0, 1000),
      language: params.language,
      speaker: params.speaker || "narrator",
      voice,
    }),
  })
    .then(async (res) => {
      if (!res.ok) {
        clientSpeechCache.delete(key);
        return null;
      }
      const blob = await res.blob();
      if (!blob.size) {
        clientSpeechCache.delete(key);
        return null;
      }
      return URL.createObjectURL(blob);
    })
    .catch(() => {
      clientSpeechCache.delete(key);
      return null;
    });

  clientSpeechCache.set(key, task);
  return task;
}

