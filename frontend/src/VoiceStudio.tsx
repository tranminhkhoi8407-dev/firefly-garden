import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Globe2,
  Languages,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import type { VoiceProviderInfo } from "./types";
import {
  fetchOpenAISpeechUrl,
  getLanguageVoiceProfile,
  pickSpecializedBrowserVoice,
  resolveOpenAIVoice,
} from "./voiceProfiles";

type Candidate = {
  id: string;
  label: string;
  voice: string | null;
  provider: string;
  model: string;
};
type Profile = {
  id: string;
  name: string;
  label: string;
  identity: string;
  art: string;
  candidates: Candidate[];
  script: Record<string, string>;
  spoken_script: Record<string, string>;
};
type Sample = {
  id: string;
  owner: string;
  language: string;
  provider: string;
  model: string;
  voice: string;
  file: string;
  text: string;
  transcript: string | null;
  transcript_matches_text: boolean | null;
  scope: string;
  timing_source: string;
  sha256: string;
  metrics: { duration: number; peak_dbfs: number; rms_dbfs: number };
};
type Catalog = {
  version: number;
  profiles: Profile[];
  samples: Sample[];
  performance_rules: string;
  emotions: { id: string; label: string; direction: string }[];
  context: Record<
    string,
    { page: number; segments: { id: string; speaker: string; text: string }[] }[]
  >;
};
type Preference = {
  character: string;
  language: string;
  emotion: string;
  candidate: string;
  notes: string;
  saved_at: string;
  production_approval: false;
};

type EstimateResult = {
  provider: string;
  model: string;
  characters: number;
  estimated_usd: number;
  confirmation_required: boolean;
  budget_limit_usd: number;
};

const storageKey = "firefly-voice-studio-v1";
function readPreferences(): Preference[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(value)
      ? value.filter(
          (p): p is Preference =>
            p &&
            typeof p === "object" &&
            typeof p.character === "string" &&
            typeof p.language === "string" &&
            typeof p.emotion === "string" &&
            typeof p.candidate === "string" &&
            typeof p.notes === "string" &&
            typeof p.saved_at === "string" &&
            p.production_approval === false,
        )
      : [];
  } catch {
    return [];
  }
}

function savedSample(
  catalog: Catalog,
  _profile: Profile,
  candidate: Candidate,
  language: string,
) {
  return catalog.samples.find(
    (s) =>
      s.language === language &&
      s.provider !== "espeak_fixture" &&
      s.provider === candidate.provider &&
      s.voice === candidate.voice,
  );
}

function RealWaveform({ fileUrl }: { fileUrl: string }) {
  const [bars, setBars] = useState<number[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    setBars(null);
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return;

    const controller = new AbortController();
    fetch(fileUrl, { signal: controller.signal })
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject()))
      .then(async (buf) => {
        const ctx = new Ctx();
        try {
          const decoded = await ctx.decodeAudioData(buf.slice(0));
          const channel = decoded.getChannelData(0);
          const count = 32;
          const step = Math.max(1, Math.floor(channel.length / count));
          const computed: number[] = [];
          for (let i = 0; i < count; i++) {
            let maxAmp = 0;
            const start = i * step;
            const end = Math.min(channel.length, start + step);
            for (let j = start; j < end; j += 4) {
              const v = Math.abs(channel[j]);
              if (v > maxAmp) maxAmp = v;
            }
            computed.push(Math.max(0.08, Math.min(1, maxAmp)));
          }
          if (!cancelled) setBars(computed);
        } finally {
          void ctx.close().catch(() => {});
        }
      })
      .catch(() => {
        if (!cancelled) setBars(null);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [fileUrl]);

  if (!bars) return null;
  return (
    <div className="vs-waveform" aria-hidden="true">
      {bars.map((val, idx) => (
        <span
          key={idx}
          className="vs-wave-bar"
          style={{ height: `${Math.round(val * 100)}%` }}
        />
      ))}
    </div>
  );
}

function Take({
  side,
  catalog,
  profile,
  candidateId,
  language,
  emotion,
  uiLang,
  onCandidate,
}: {
  side: "A" | "B";
  catalog: Catalog;
  profile: Profile;
  candidateId: string;
  language: string;
  emotion: string;
  uiLang: "vi" | "en";
  onCandidate: (id: string) => void;
}) {
  const candidate =
    profile.candidates.find((c) => c.id === candidateId) || profile.candidates[0];
  const sample = savedSample(catalog, profile, candidate, language);
  const ref = useRef<HTMLAudioElement>(null);
  const [error, setError] = useState("");
  const [playback, setPlayback] = useState("");

  useEffect(() => {
    setError("");
    setPlayback("");
  }, [sample?.id, emotion]);

  async function replay() {
    if (!ref.current) return;
    ref.current.currentTime = 0;
    try {
      await ref.current.play();
    } catch {
      setError(
        uiLang === "vi"
          ? "Chưa phát được âm thanh. Bé hoặc ba mẹ thử bấm lại nhé."
          : "Could not play audio. Please tap replay again.",
      );
    }
  }

  return (
    <section className="vs-take" aria-labelledby={`take-${side}`}>
      <h3 id={`take-${side}`}>
        {uiLang === "vi" ? `Giọng mẫu ${side}` : `Voice Sample ${side}`}
      </h3>
      <label htmlFor={`candidate-${side}`}>
        {uiLang === "vi" ? `Chọn chất giọng ${side}` : `Voice choice ${side}`}
      </label>
      <select
        id={`candidate-${side}`}
        value={candidate.id}
        onChange={(e) => onCandidate(e.target.value)}
      >
        {profile.candidates.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>

      {sample ? (
        <>
          <p className="vs-availability">
            <Volume2 size={17} aria-hidden="true" />{" "}
            {uiLang === "vi"
              ? `Bản thu phòng thu · ${sample.metrics.duration.toFixed(1)} giây`
              : `Studio recording · ${sample.metrics.duration.toFixed(1)}s`}
          </p>
          <RealWaveform fileUrl={sample.file} />
          <button
            type="button"
            className="vs-secondary vs-replay"
            onClick={replay}
          >
            <RotateCcw size={16} aria-hidden="true" />{" "}
            {uiLang === "vi" ? `Nghe lại mẫu ${side}` : `Replay ${side}`}
          </button>
          <audio
            key={`${sample.id}-${emotion}`}
            ref={ref}
            controls
            preload="none"
            src={sample.file}
            aria-label={uiLang === "vi" ? `Nghe mẫu ${side}` : `Listen sample ${side}`}
            onError={() =>
              setError(
                uiLang === "vi"
                  ? "Không tải được âm thanh lúc này."
                  : "Unable to load audio right now.",
              )
            }
            onPlay={(e) => {
              setPlayback(
                uiLang === "vi" ? `Đang phát mẫu ${side}.` : `Playing sample ${side}.`,
              );
              setError("");
              document.querySelectorAll("audio").forEach((a) => {
                if (a !== e.currentTarget) a.pause();
              });
            }}
            onPause={(e) =>
              setPlayback(
                e.currentTarget.ended
                  ? uiLang === "vi"
                    ? "Đã phát xong."
                    : "Finished."
                  : uiLang === "vi"
                    ? "Đã tạm dừng."
                    : "Paused.",
              )
            }
            onEnded={() =>
              setPlayback(uiLang === "vi" ? "Đã phát xong." : "Finished.")
            }
          />
          <p className="vs-playback" aria-live="polite">
            {playback}
          </p>
          <details>
            <summary>
              {uiLang === "vi" ? `Lời thoại mẫu ${side}` : `Sample script ${side}`}
            </summary>
            <blockquote lang={language}>{sample.text}</blockquote>
          </details>
          {error && (
            <p role="alert" className="vs-error">
              {error}{" "}
              <button
                type="button"
                onClick={() => {
                  setError("");
                  ref.current?.load();
                }}
              >
                {uiLang === "vi" ? "Tải lại" : "Reload"}
              </button>
            </p>
          )}
        </>
      ) : (
        <div className="vs-pending">
          <p>
            {uiLang === "vi"
              ? "Chưa có bản thu sẵn cho ngôn ngữ này"
              : "No pre-recorded studio take in this language"}
          </p>
          <p>
            {uiLang === "vi"
              ? "Bạn có thể nghe ngay giọng bản ngữ chuyên biệt hoặc tạo bản nghe thử trực tiếp bên dưới."
              : "Use the native specialized preview or live studio generator below to hear this voice immediately."}
          </p>
        </div>
      )}
    </section>
  );
}

export default function VoiceStudio() {
  const [uiLang, setUiLang] = useState<"vi" | "en">(() => {
    try {
      const storedLoc = JSON.parse(
        localStorage.getItem("firefly-locale") || '"vi"',
      );
      return storedLoc === "en" ? "en" : "vi";
    } catch {
      return "vi";
    }
  });
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [request, setRequest] = useState(0);
  const [character, setCharacter] = useState("bobo");
  const [language, setLanguage] = useState("vi");
  const [emotion, setEmotion] = useState("reference");
  const [a, setA] = useState("openai-sage");
  const [b, setB] = useState("openai-ash");
  const [preferred, setPreferred] = useState("A");
  const [notes, setNotes] = useState("");
  const [preferences, setPreferences] = useState(readPreferences);
  const [notice, setNotice] = useState("");

  const [providers, setProviders] = useState<VoiceProviderInfo[]>([]);
  const [audProvider, setAudProvider] = useState("openai_realtime");
  const [audModel, setAudModel] = useState("gpt-4o-mini-tts");
  const [audVoice, setAudVoice] = useState("sage");
  const [audStyle, setAudStyle] = useState("");
  const [audText, setAudText] = useState("");
  const [estimate, setEstimate] = useState<EstimateResult | null>(null);
  const [confirmedSpend, setConfirmedSpend] = useState(false);
  const [auditionAudioUrl, setAuditionAudioUrl] = useState<string | null>(null);
  const [auditionBusy, setAuditionBusy] = useState(false);
  const [auditionMsg, setAuditionMsg] = useState("");
  const [nativeSpeaking, setNativeSpeaking] = useState(false);
  const [browserVoiceName, setBrowserVoiceName] = useState("");
  const nativeAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoadError(false);
    fetch("/voice-studio/catalog.json", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error("Catalog unavailable");
        return r.json();
      })
      .then((data: Catalog) => {
        if (
          data.version !== 1 ||
          !data.profiles?.length ||
          !Array.isArray(data.samples)
        )
          throw new Error("Invalid catalog");
        const sanitized: Catalog = {
          ...data,
          profiles: data.profiles.map((p) => ({
            ...p,
            candidates: p.candidates.filter((c) => c.provider !== "espeak_fixture"),
          })),
          samples: data.samples.filter((s) => s.provider !== "espeak_fixture"),
        };
        setCatalog(sanitized);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setLoadError(true);
      });

    fetch("/api/voices/providers", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.providers)) {
          const list = (data.providers as VoiceProviderInfo[]).filter(
            (p) => p.id !== "espeak_fixture",
          );
          setProviders(list);
          const firstConfigured = list.find((p) => p.configured);
          if (firstConfigured) {
            setAudProvider(firstConfigured.id);
          }
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [request]);

  const profile = catalog?.profiles.find((p) => p.id === character);
  const langVoiceProfile = getLanguageVoiceProfile(language);

  useEffect(() => {
    const updateVoiceLabel = () => {
      const matched = pickSpecializedBrowserVoice(language, character);
      setBrowserVoiceName(matched ? `${matched.name} (${matched.lang})` : "");
    };
    updateVoiceLabel();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.addEventListener("voiceschanged", updateVoiceLabel);
      return () =>
        window.speechSynthesis.removeEventListener(
          "voiceschanged",
          updateVoiceLabel,
        );
    }
  }, [language, character]);

  const MULTILINGUAL_FALLBACKS: Record<string, Record<string, string>> = {
    "fr-FR": {
      bobo: "Je suis Chien Bobo ! Je suis là pour aider mes amis avec douceur.",
      nori: "Je suis Chatte Nori ! Regarde bien derrière la feuille, quelle merveille !",
      mimi: "Je suis Lapine Mimi ! On essaie ensemble avec un grand sourire !",
      lulu: "Je suis Cane Lulu ! Essayons autrement avec cette jolie feuille !",
      tilo: "Je suis Tortue Tilo ! Un pas à la fois, nous allons y arriver !",
      pip: "Je suis Écureuil Pip ! Un petit nœud solide va tout arranger !",
      narrator: "Dans Firefly Garden, chaque petit ami a une belle qualité à partager.",
    },
    "es-ES": {
      bobo: "¡Soy Perrito Bobo! ¡Aquí estoy para ayudar a mis amigos!",
      nori: "¡Soy Gatita Nori! ¡Mira bien detrás de esa hoja y descubre maravillas!",
      mimi: "¡Soy Conejita Mimi! ¡Vamos a intentarlo juntos paso a paso!",
      lulu: "¡Soy Patita Lulu! ¡Probemos otra idea genial con estas hojas!",
      tilo: "¡Soy Tortuga Tilo! ¡Un paso cada vez y llegaremos juntos!",
      pip: "¡Soy Ardilla Pip! ¡Un nudito seguro nos ayuda un montón!",
      narrator: "En Firefly Garden, cada amigo tiene un don maravilloso para compartir.",
    },
  };

  // Sync script text & specialized voice recommendation when character, language, or provider changes
  useEffect(() => {
    const scriptText =
      profile?.script[language] ||
      MULTILINGUAL_FALLBACKS[language]?.[character] ||
      profile?.script.en ||
      profile?.script.vi ||
      "";
    if (scriptText) setAudText(scriptText);
    setAudStyle(langVoiceProfile.deliveryInstruction);
  }, [profile?.id, language, character, langVoiceProfile.deliveryInstruction]);

  useEffect(() => {
    const selectedInfo = providers.find((p) => p.id === audProvider);
    if (audProvider === "openai_realtime") {
      const rec = resolveOpenAIVoice(language, character);
      if (!selectedInfo?.voices.length || selectedInfo.voices.includes(rec)) {
        setAudVoice(rec);
      }
    } else if (audProvider === "gemini_tts") {
      const rec =
        langVoiceProfile.recommendedGeminiVoice[character] || "Kore";
      if (!selectedInfo?.voices.length || selectedInfo.voices.includes(rec)) {
        setAudVoice(rec);
      }
    } else if (audProvider === "azure_speech") {
      const rec =
        langVoiceProfile.recommendedAzureVoice[character] ||
        "vi-VN-HoaiMyNeural";
      setAudVoice(rec);
    }
    if (selectedInfo?.models.length && !selectedInfo.models.includes(audModel)) {
      setAudModel(selectedInfo.models[0]);
    }
  }, [audProvider, character, language, providers, langVoiceProfile]);

  useEffect(() => {
    if (!audText.trim()) {
      setEstimate(null);
      return;
    }
    const timer = setTimeout(() => {
      fetch("/api/voices/audition-estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: audProvider,
          model: audModel,
          text: audText.slice(0, 2000),
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: EstimateResult | null) => {
          if (data) setEstimate(data);
        })
        .catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [audProvider, audModel, audText]);

  useEffect(() => {
    const onHide = () => {
      if (document.hidden) {
        document.querySelectorAll("audio").forEach((a) => a.pause());
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        setNativeSpeaking(false);
      }
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  function stop() {
    document.querySelectorAll("audio").forEach((a) => a.pause());
    if (nativeAudioRef.current) {
      nativeAudioRef.current.onended = null;
      nativeAudioRef.current.onerror = null;
      nativeAudioRef.current.pause();
      nativeAudioRef.current = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setNativeSpeaking(false);
    setNotice("");
  }

  function playSpecializedNativePreview() {
    if (nativeSpeaking) {
      stop();
      return;
    }
    const text = audText.trim() || profile?.script[language] || "";
    if (!text) return;
    stop();
    setNativeSpeaking(true);

    const runBrowserFallback = () => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setNativeSpeaking(false);
        return;
      }
      const u = new SpeechSynthesisUtterance(text);
      u.lang = langVoiceProfile.bcp47;
      const matched = pickSpecializedBrowserVoice(language, character);
      if (matched) u.voice = matched;
      u.rate = character === "tilo" ? 0.9 : character === "pip" ? 1.02 : 0.95;
      u.pitch =
        character === "pip"
          ? 1.24
          : character === "mimi"
            ? 1.14
            : character === "bobo"
              ? 0.98
              : character === "tilo"
                ? 0.92
                : 1.04;
      u.onend = () => setNativeSpeaking(false);
      u.onerror = () => setNativeSpeaking(false);
      window.speechSynthesis.speak(u);
    };

    void fetchOpenAISpeechUrl({
      text,
      language,
      speaker: character,
      voice: resolveOpenAIVoice(language, character),
    }).then((audioUrl) => {
      if (!audioUrl) {
        runBrowserFallback();
        return;
      }
      const audioEl = new Audio(audioUrl);
      nativeAudioRef.current = audioEl;
      audioEl.onended = () => setNativeSpeaking(false);
      audioEl.onerror = () => runBrowserFallback();
      void audioEl.play().catch(() => runBrowserFallback());
    });
  }

  function save() {
    const row: Preference = {
      character,
      language,
      emotion,
      candidate: preferred === "A" ? a : b,
      notes: notes.trim().slice(0, 2000),
      saved_at: new Date().toISOString(),
      production_approval: false,
    };
    const next = [
      ...preferences.filter(
        (p) =>
          !(
            p.character === character &&
            p.language === language &&
            p.emotion === emotion
          ),
      ),
      row,
    ];
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setPreferences(next);
      setNotice(
        uiLang === "vi"
          ? "Đã lưu lựa chọn giọng đọc yêu thích trên máy này."
          : "Saved your preferred voice choice on this device.",
      );
    } catch {
      setPreferences(next);
    }
  }

  async function runConfirmedAudition() {
    if (!confirmedSpend || !audText.trim()) return;
    setAuditionBusy(true);
    setAuditionMsg("");
    setAuditionAudioUrl(null);
    try {
      const res = await fetch("/api/voices/audition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: audProvider,
          model: audModel,
          voice: audVoice,
          language,
          style: audStyle,
          text: audText.slice(0, 1000),
          confirmed: true,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setAuditionMsg(payload.detail || "Could not create preview right now.");
        return;
      }
      if (payload.audio_base64) {
        setAuditionAudioUrl(
          `data:${payload.mime_type || "audio/wav"};base64,${payload.audio_base64}`,
        );
        setAuditionMsg(
          uiLang === "vi"
            ? `Đã tạo giọng đọc ${langVoiceProfile.languageName} (${payload.voice}).`
            : `Created ${langVoiceProfile.languageName} preview (${payload.voice}).`,
        );
      }
    } catch {
      setAuditionMsg(
        uiLang === "vi"
          ? "Không kết nối được dịch vụ tạo giọng đọc lúc này."
          : "Could not reach live voice service right now.",
      );
    } finally {
      setAuditionBusy(false);
    }
  }

  const selectedEmotion = catalog?.emotions.find((e) => e.id === emotion);
  const currentPreference = preferences.find(
    (p) =>
      p.character === character &&
      p.language === language &&
      p.emotion === emotion,
  );
  const activeProviderMeta = useMemo(
    () => providers.find((p) => p.id === audProvider),
    [providers, audProvider],
  );

  return (
    <div className="voice-studio">
      <a className="vs-skip" href="#studio-main">
        {uiLang === "vi" ? "Đến phòng thu giọng đọc" : "Skip to Voice Studio"}
      </a>
      <header className="vs-header">
        <a href="/" className="vs-back-link">
          <ArrowLeft size={18} aria-hidden="true" />{" "}
          {uiLang === "vi" ? "Về Firefly Garden" : "Back to Firefly Garden"}
        </a>
        <div className="vs-header-right">
          <div className="vs-brand-lockup">
            <img
              src="/art/gameloft-logo.png"
              alt="Gameloft"
              className="vs-gameloft-logo"
              draggable="false"
            />
            <span className="vs-brand-name">Firefly Garden · Voice Studio</span>
          </div>
          <button
            type="button"
            className="vs-secondary vs-lang-btn"
            onClick={() => setUiLang((l) => (l === "vi" ? "en" : "vi"))}
          >
            <Globe2 size={15} />
            {uiLang === "vi" ? "English" : "Tiếng Việt"}
          </button>
        </div>
      </header>
      <main id="studio-main" tabIndex={-1}>
        <div className="vs-title">
          <div>
            <h1>Firefly Garden · Voice Studio</h1>
            <p>
              {uiLang === "vi"
                ? "Nghe và chọn giọng kể ấm áp, chuyên biệt theo từng ngôn ngữ cho từng người bạn nhỏ."
                : "Listen and choose warm, language-specialized storytelling voices for every garden friend."}
            </p>
          </div>
          <div className="vs-lang-specialty-card">
            <Languages size={18} />
            <div>
              <strong>{langVoiceProfile.languageName}</strong>
              <span>{langVoiceProfile.nativeSpecialty}</span>
            </div>
          </div>
        </div>

        {loadError ? (
          <div role="alert" className="vs-load">
            <h2>
              {uiLang === "vi"
                ? "Chưa tải được danh sách giọng đọc"
                : "Could not load voice studio"}
            </h2>
            <p>
              {uiLang === "vi"
                ? "Vui lòng thử tải lại trang để nghe giọng các nhân vật nhé."
                : "Please try refreshing to load character voices."}
            </p>
            <button type="button" onClick={() => setRequest((r) => r + 1)}>
              {uiLang === "vi" ? "Thử tải lại" : "Retry"}
            </button>
          </div>
        ) : !catalog || !profile ? (
          <p role="status" className="vs-load">
            {uiLang === "vi"
              ? "Đang chuẩn bị phòng thu giọng đọc…"
              : "Preparing character voices…"}
          </p>
        ) : (
          <>
            <nav
              className="vs-friends"
              aria-label={
                uiLang === "vi"
                  ? "Chọn nhân vật thử giọng"
                  : "Select character to audition"
              }
            >
              {catalog.profiles.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  aria-label={p.name}
                  aria-pressed={p.id === character}
                  onClick={() => {
                    stop();
                    setCharacter(p.id);
                    if (p.candidates.length >= 2) {
                      const sageCandidate = p.candidates.find((c) => c.id === "openai-sage");
                      if (language === "vi" && sageCandidate) {
                        const other = p.candidates.find((c) => c.id !== "openai-sage") || p.candidates[1];
                        setA(sageCandidate.id);
                        setB(other.id);
                      } else {
                        setA(p.candidates[0].id);
                        setB(p.candidates[1].id);
                      }
                    }
                    setNotes("");
                    setPreferred("A");
                  }}
                >
                  <img src={p.art} alt="" />
                  <span
                    className={
                      p.id === "narrator" ? "vs-narrator-label" : undefined
                    }
                  >
                    {p.name}
                  </span>
                  {p.id === "narrator" && (
                    <span className="vs-narrator-short" aria-hidden="true">
                      {uiLang === "vi" ? "Kể" : "Narr."}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <div className="vs-desk">
              <aside className="vs-character">
                <img src={profile.art} alt={profile.label} />
                <h2>{profile.label}</h2>
                <p className="vs-note">{profile.identity}</p>
                <button
                  type="button"
                  className="vs-native-preview-btn"
                  onClick={playSpecializedNativePreview}
                >
                  {nativeSpeaking ? <Square size={15} /> : <Play size={15} />}
                  {nativeSpeaking
                    ? uiLang === "vi"
                      ? "Dừng nghe thử"
                      : "Stop preview"
                    : uiLang === "vi"
                      ? `Nghe giọng ${langVoiceProfile.languageName}`
                      : `Listen (${langVoiceProfile.languageName})`}
                </button>
                {browserVoiceName && (
                  <p className="vs-browser-voice-tag">{browserVoiceName}</p>
                )}
              </aside>
              <div className="vs-workspace">
                <div className="vs-filters">
                  <div>
                    <label htmlFor="studio-language">
                      {uiLang === "vi" ? "Ngôn ngữ" : "Language"}
                    </label>
                    <select
                      id="studio-language"
                      value={language}
                      onChange={(e) => {
                        stop();
                        setLanguage(e.target.value);
                        setNotes("");
                      }}
                    >
                      <option value="vi">Tiếng Việt</option>
                      <option value="en">English</option>
                      <option value="fr-FR">Français</option>
                      <option value="es-ES">Español</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="studio-emotion">
                      {uiLang === "vi" ? "Sắc thái kể chuyện" : "Storytelling mood"}
                    </label>
                    <select
                      id="studio-emotion"
                      value={emotion}
                      onChange={(e) => {
                        stop();
                        setEmotion(e.target.value);
                        setNotes("");
                      }}
                    >
                      <option value="reference">
                        {uiLang === "vi"
                          ? "Giọng kể tự nhiên ấm áp"
                          : "Warm natural reading"}
                      </option>
                      {catalog.emotions.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="vs-comparison" key={`${character}-${language}`}>
                  <Take
                    side="A"
                    {...{ catalog, profile, language, emotion, uiLang }}
                    candidateId={a}
                    onCandidate={(v) => {
                      stop();
                      setA(v);
                    }}
                  />
                  <Take
                    side="B"
                    {...{ catalog, profile, language, emotion, uiLang }}
                    candidateId={b}
                    onCandidate={(v) => {
                      stop();
                      setB(v);
                    }}
                  />
                </div>

                <section className="vs-choice" aria-labelledby="choice-title">
                  <h3 id="choice-title">
                    {uiLang === "vi"
                      ? "Chọn giọng yêu thích cho nhân vật"
                      : "Save favorite voice for this friend"}
                  </h3>
                  <fieldset>
                    <legend>
                      {uiLang === "vi" ? "Mẫu yêu thích" : "Preferred voice"}
                    </legend>
                    <label>
                      <input
                        type="radio"
                        name="preferred"
                        value="A"
                        checked={preferred === "A"}
                        onChange={() => setPreferred("A")}
                      />{" "}
                      {uiLang === "vi" ? "Giọng mẫu A" : "Sample A"}
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="preferred"
                        value="B"
                        checked={preferred === "B"}
                        onChange={() => setPreferred("B")}
                      />{" "}
                      {uiLang === "vi" ? "Giọng mẫu B" : "Sample B"}
                    </label>
                  </fieldset>
                  <label htmlFor="voice-notes">
                    {uiLang === "vi" ? "Ghi chú của ba mẹ" : "Voice notes"}
                  </label>
                  <textarea
                    id="voice-notes"
                    value={notes}
                    maxLength={2000}
                    rows={2}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      uiLang === "vi"
                        ? "Ví dụ: Giọng êm tai, phát âm rõ ràng cho bé nghe trước giờ ngủ…"
                        : "Warm tone, clear pronunciation for bedtime…"
                    }
                  />
                  <div className="vs-actions">
                    <button type="button" onClick={save}>
                      <Save size={17} aria-hidden="true" />{" "}
                      {uiLang === "vi"
                        ? "Lưu lựa chọn giọng đọc"
                        : "Save voice preference"}
                    </button>
                  </div>
                  <p role="status">
                    {notice ||
                      (currentPreference
                        ? `${uiLang === "vi" ? "Đã lưu:" : "Saved:"} ${
                            profile.candidates.find(
                              (c) => c.id === currentPreference.candidate,
                            )?.label || currentPreference.candidate
                          }`
                        : "")}
                  </p>
                </section>
              </div>
            </div>

            {providers.length > 0 && (
              <section
                className="vs-providers-section"
                aria-labelledby="providers-title"
              >
                <div className="vs-section-head">
                  <div>
                    <h2 id="providers-title">
                      <Sparkles size={22} />
                      {uiLang === "vi"
                        ? "Tạo giọng kể trực tiếp theo từng ngôn ngữ"
                        : "Live Language-Specialized Voice Generator"}
                    </h2>
                    <p>
                      {uiLang === "vi"
                        ? `Tự động chọn giọng chuyên biệt phù hợp cho ${langVoiceProfile.languageName} và phong cách của ${profile.name}.`
                        : `Automatically selects specialized voices tailored for ${langVoiceProfile.languageName} and ${profile.name}.`}
                    </p>
                  </div>
                </div>

                <div className="vs-provider-cards">
                  {providers.map((prov) => (
                    <article
                      key={prov.id}
                      className={
                        "vs-provider-card " +
                        (prov.configured ? "configured" : "missing")
                      }
                    >
                      <header>
                        <strong>{prov.label}</strong>
                        <span className="vs-prov-status">
                          {prov.configured ? (
                            <>
                              <CheckCircle2 size={14} />{" "}
                              {uiLang === "vi" ? "Sẵn sàng" : "Ready"}
                            </>
                          ) : uiLang === "vi" ? (
                            "Chưa kích hoạt"
                          ) : (
                            "Not active"
                          )}
                        </span>
                      </header>
                      <p className="vs-prov-note">{prov.note}</p>
                    </article>
                  ))}
                </div>

                <div className="vs-audition-box">
                  <div className="vs-audition-grid">
                    <div>
                      <label htmlFor="aud-provider">
                        {uiLang === "vi" ? "Hệ thống giọng" : "Voice Engine"}
                      </label>
                      <select
                        id="aud-provider"
                        value={audProvider}
                        onChange={(e) => {
                          setAudProvider(e.target.value);
                          setConfirmedSpend(false);
                        }}
                      >
                        {providers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="aud-model">
                        {uiLang === "vi" ? "Chất lượng" : "Voice Quality"}
                      </label>
                      <select
                        id="aud-model"
                        value={audModel}
                        onChange={(e) => setAudModel(e.target.value)}
                      >
                        {(activeProviderMeta?.models || [audModel]).map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="aud-voice">
                        {uiLang === "vi"
                          ? `Giọng khuyên dùng (${langVoiceProfile.languageName})`
                          : `Recommended Voice (${langVoiceProfile.languageName})`}
                      </label>
                      <select
                        id="aud-voice"
                        value={audVoice}
                        onChange={(e) => setAudVoice(e.target.value)}
                      >
                        {(activeProviderMeta?.voices.length
                          ? activeProviderMeta.voices
                          : [audVoice]
                        ).map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <label htmlFor="aud-style" style={{ marginTop: 12 }}>
                    {uiLang === "vi"
                      ? "Hướng dẫn truyền cảm theo ngôn ngữ"
                      : "Language Delivery Style"}
                  </label>
                  <input
                    id="aud-style"
                    type="text"
                    className="vs-text-input"
                    value={audStyle}
                    onChange={(e) => setAudStyle(e.target.value)}
                  />
                  <label htmlFor="aud-text" style={{ marginTop: 12 }}>
                    {uiLang === "vi" ? "Câu thoại thử giọng" : "Sample line"}
                  </label>
                  <textarea
                    id="aud-text"
                    rows={2}
                    maxLength={1000}
                    value={audText}
                    onChange={(e) => setAudText(e.target.value)}
                  />

                  <div className="vs-estimate-bar">
                    <div>
                      <strong>
                        {uiLang === "vi" ? "Ước tính:" : "Estimate:"}
                      </strong>{" "}
                      {estimate ? `$${estimate.estimated_usd.toFixed(5)}` : "—"}
                    </div>
                    <label className="vs-confirm-check">
                      <input
                        type="checkbox"
                        checked={confirmedSpend}
                        disabled={!activeProviderMeta?.configured}
                        onChange={(e) => setConfirmedSpend(e.target.checked)}
                      />
                      <span>
                        {uiLang === "vi"
                          ? "Xác nhận tạo bản nghe thử trực tiếp"
                          : "Confirm generating live voice sample"}
                      </span>
                    </label>
                    <button
                      type="button"
                      disabled={
                        auditionBusy ||
                        !confirmedSpend ||
                        !activeProviderMeta?.configured ||
                        !audText.trim()
                      }
                      onClick={() => void runConfirmedAudition()}
                    >
                      <Sparkles size={16} />
                      {auditionBusy
                        ? uiLang === "vi"
                          ? "Đang tạo…"
                          : "Generating…"
                        : uiLang === "vi"
                          ? "Nghe thử ngay"
                          : "Generate Voice"}
                    </button>
                  </div>
                  {auditionMsg && (
                    <p role="status" className="vs-note-muted">
                      {auditionMsg}
                    </p>
                  )}
                  {auditionAudioUrl && (
                    <audio
                      controls
                      src={auditionAudioUrl}
                      style={{ marginTop: 12, width: "100%" }}
                    />
                  )}
                </div>
              </section>
            )}

            <section className="vs-direction">
              <h2>
                {uiLang === "vi"
                  ? `Lời thoại giới thiệu của ${profile.name}`
                  : `${profile.name}’s story lines`}
              </h2>
              <blockquote lang={language}>
                {profile.script[language] || audText}
              </blockquote>
              {selectedEmotion && <p>{selectedEmotion.direction}</p>}
              <details>
                <summary>
                  {uiLang === "vi"
                    ? "Các câu thoại tiêu biểu trong truyện"
                    : "Story dialogue lines"}
                </summary>
                {(catalog.context[language] || catalog.context.en || []).map((p) => (
                  <div key={p.page}>
                    <h3>
                      {uiLang === "vi" ? "Cảnh" : "Scene"} {p.page}
                    </h3>
                    {p.segments.map((s) => (
                      <p key={s.id} lang={language}>
                        <strong>{s.speaker}:</strong> {s.text}
                      </p>
                    ))}
                  </div>
                ))}
              </details>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
