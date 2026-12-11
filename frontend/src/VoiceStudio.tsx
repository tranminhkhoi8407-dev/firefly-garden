import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Download, RotateCcw, Save, Volume2 } from "lucide-react";

type Candidate = { id: string; label: string; voice: string | null; provider: string; model: string };
type Profile = { id: string; name: string; label: string; identity: string; art: string;
  candidates: Candidate[]; script: Record<string, string>; spoken_script: Record<string, string> };
type Sample = { id: string; owner: string; language: string; provider: string; model: string;
  voice: string; file: string; text: string; transcript: string | null; transcript_matches_text: boolean | null;
  scope: string; timing_source: string; sha256: string; metrics: { duration: number; peak_dbfs: number; rms_dbfs: number } };
type Catalog = { version: number; profiles: Profile[]; samples: Sample[]; performance_rules: string;
  emotions: { id: string; label: string; direction: string }[];
  context: Record<string, { page: number; segments: { id: string; speaker: string; text: string }[] }[]> };
type Preference = { character: string; language: string; emotion: string; candidate: string;
  notes: string; saved_at: string; production_approval: false };
const storageKey = "firefly-voice-studio-v1";
function readPreferences(): Preference[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(value) ? value.filter((p): p is Preference => p && typeof p === "object"
      && typeof p.character === "string" && typeof p.language === "string" && typeof p.emotion === "string"
      && typeof p.candidate === "string" && typeof p.notes === "string" && typeof p.saved_at === "string"
      && p.production_approval === false) : [];
  } catch { return []; }
}
function savedSample(catalog: Catalog, profile: Profile, candidate: Candidate, language: string) {
  return catalog.samples.find(s => s.language === language && (candidate.id === "espeak-control"
    ? s.provider === "espeak_fixture" && s.owner === profile.id
    : s.provider === candidate.provider && s.voice === candidate.voice));
}

function Take({ side, catalog, profile, candidateId, language, emotion, onCandidate }: {
  side: "A" | "B"; catalog: Catalog; profile: Profile; candidateId: string; language: string;
  emotion: string; onCandidate: (id: string) => void;
}) {
  const candidate = profile.candidates.find(c => c.id === candidateId) || profile.candidates[0];
  const sample = savedSample(catalog, profile, candidate, language);
  const ref = useRef<HTMLAudioElement>(null);
  const [error, setError] = useState("");
  const [playback, setPlayback] = useState("");
  useEffect(() => { setError(""); setPlayback(""); }, [sample?.id, emotion]);
  async function replay() {
    if (!ref.current) return;
    ref.current.currentTime = 0;
    try { await ref.current.play(); } catch { setError("Chưa phát được tệp. Thử phát lại hoặc kiểm tra âm thanh của trình duyệt."); }
  }
  return <section className="vs-take" aria-labelledby={`take-${side}`}>
    <h3 id={`take-${side}`}>Bản {side}</h3>
    <label htmlFor={`candidate-${side}`}>Ứng viên {side}</label>
    <select id={`candidate-${side}`} value={candidate.id} onChange={e => onCandidate(e.target.value)}>
      {profile.candidates.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
    </select>
    {!sample && <dl className="vs-meta"><div><dt>Nhà cung cấp</dt><dd>{candidate.provider}</dd></div>
      <div><dt>Model dự kiến</dt><dd>{candidate.model}</dd></div>
      <div><dt>Voice ID</dt><dd>{candidate.voice || "Chưa tạo / chưa có ID"}</dd></div></dl>}
    {sample ? <>
      <p className="vs-availability"><Volume2 size={17} aria-hidden="true" /> Có bản thu tham chiếu thật · {sample.metrics.duration.toFixed(1)} giây</p>
      <button className="vs-secondary vs-replay" onClick={replay}><RotateCcw size={16} aria-hidden="true" /> Phát lại {side}</button>
      <audio key={`${sample.id}-${emotion}`} ref={ref} controls preload="none" src={sample.file}
        aria-label={`Nghe bản ${side}`} onError={() => setError("Không tải được bản thu. Kiểm tra máy chủ rồi thử lại.")}
        onPlay={e => { setPlayback(`Đang phát bản ${side}.`); setError(""); document.querySelectorAll("audio").forEach(a => { if (a !== e.currentTarget) a.pause(); }); }}
        onPause={e => setPlayback(e.currentTarget.ended ? "Đã phát xong." : "Đã tạm dừng.")}
        onEnded={() => setPlayback("Đã phát xong.")} />
      <p className="vs-playback" aria-live="polite">{playback}</p>
      <p className="vs-scope">{sample.provider === "espeak_fixture"
        ? "Trang truyện eSpeak có cả lời thoại và lời kể; không phải giọng neural riêng."
        : sample.owner !== profile.id ? `Bản thu gốc cho ${catalog.profiles.find(p => p.id === sample.owner)?.label || sample.owner}; chỉ so sánh chất giọng, chưa diễn theo vai ${profile.label}.`
        : sample.owner === "narrator" ? "Lời hướng dẫn đã lưu; khác kịch bản thử giọng R4A." : "Kịch bản chung đã lưu từ trước; chưa thu kịch bản R4A."}</p>
      {error && <p role="alert" className="vs-error">{error} <button onClick={() => { setError(""); ref.current?.load(); }}>Tải lại tệp {side}</button></p>}
      <details><summary>Kịch bản và nguồn bản thu {side}</summary><blockquote lang={language}>{sample.text}</blockquote>
        <dl className="vs-meta"><div><dt>Nhà cung cấp</dt><dd>{sample.provider}</dd></div><div><dt>Voice ID bản thu</dt><dd>{sample.voice}</dd></div><div><dt>Model ghi trong nguồn</dt><dd>{sample.model}</dd></div>
          <div><dt>Tệp</dt><dd>{sample.file}</dd></div><div><dt>Timing</dt><dd>{sample.timing_source}</dd></div>
          <div><dt>SHA-256</dt><dd>{sample.sha256}</dd></div>
          <div><dt>Peak / RMS (dBFS)</dt><dd>{sample.metrics.peak_dbfs} / {sample.metrics.rms_dbfs}</dd></div></dl>
        {sample.transcript_matches_text === false && <p className="vs-error">Transcript nguồn khác dấu trong kịch bản: “Đom Đom” / “Đom Đóm”. Cần người nghe kiểm tra; chưa kết luận lỗi thanh điệu từ transcript.</p>}
      </details>
    </> : <div className="vs-pending"><p>Chưa có bản thu</p><p>{candidate.provider === "elevenlabs" ? "Thiết kế giọng gốc đang là đề xuất, chưa tạo giọng hay chi credits." : "Chưa thu ứng viên này bằng ngôn ngữ đang chọn."}</p><p>Cần bạn duyệt chi phí trước khi tạo audio mới.</p></div>}
    {emotion !== "reference" && <p className="vs-caution">Chưa thu riêng cảm xúc này. Mẫu tham chiếu giữ nguyên; hướng dẫn bên dưới chỉ là đề xuất.</p>}
  </section>;
}

export default function VoiceStudio() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [request, setRequest] = useState(0);
  const [character, setCharacter] = useState("bobo");
  const [language, setLanguage] = useState("vi");
  const [emotion, setEmotion] = useState("reference");
  const [a, setA] = useState("openai-ash");
  const [b, setB] = useState("openai-sage");
  const [preferred, setPreferred] = useState("A");
  const [notes, setNotes] = useState("");
  const [preferences, setPreferences] = useState(readPreferences);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setLoadError(false);
    fetch("/voice-studio/catalog.json", { signal: controller.signal }).then(r => {
      if (!r.ok) throw new Error("Catalog unavailable"); return r.json();
    }).then((data: Catalog) => {
      if (data.version !== 1 || !data.profiles?.length || !Array.isArray(data.samples)) throw new Error("Invalid catalog");
      setCatalog(data);
    }).catch(e => { if (e.name !== "AbortError") setLoadError(true); });
    return () => controller.abort();
  }, [request]);
  useEffect(() => {
    const stop = () => { if (document.hidden) document.querySelectorAll("audio").forEach(a => a.pause()); };
    document.addEventListener("visibilitychange", stop);
    return () => document.removeEventListener("visibilitychange", stop);
  }, []);
  function stop() { document.querySelectorAll("audio").forEach(a => a.pause()); setNotice(""); }
  const profile = catalog?.profiles.find(p => p.id === character);
  function save() {
    const row: Preference = { character, language, emotion, candidate: preferred === "A" ? a : b,
      notes: notes.trim().slice(0, 2000), saved_at: new Date().toISOString(), production_approval: false };
    const next = [...preferences.filter(p => !(p.character === character && p.language === language && p.emotion === emotion)), row];
    try { localStorage.setItem(storageKey, JSON.stringify(next)); setPreferences(next); setNotice("Đã lưu trên máy này. Chưa chốt giọng sản xuất hay cho phép chi phí."); }
    catch { setNotice("Trình duyệt không cho lưu. Bạn vẫn có thể tải lựa chọn trong phiên này."); setPreferences(next); }
  }
  function download() {
    const blob = new Blob([JSON.stringify({ version: 1, production_approval: false, preferences }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a");
    link.href = url; link.download = "firefly-voice-preferences.json"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const selectedEmotion = catalog?.emotions.find(e => e.id === emotion);
  const currentPreference = preferences.find(p => p.character === character && p.language === language && p.emotion === emotion);
  const sampleA = profile && catalog && savedSample(catalog, profile, profile.candidates.find(c => c.id === a)!, language);
  const sampleB = profile && catalog && savedSample(catalog, profile, profile.candidates.find(c => c.id === b)!, language);
  return <div className="voice-studio">
    <a className="vs-skip" href="#studio-main">Đến bàn nghe thử</a>
    <header className="vs-header"><a href="/"><ArrowLeft size={18} aria-hidden="true" /> Về khu vườn</a><span>Firefly Garden · công cụ phát triển</span></header>
    <main id="studio-main" tabIndex={-1}>
      <div className="vs-title"><div><h1>Voice Studio</h1><p>Tìm giọng kể cho từng người bạn.</p></div><p className="vs-disclosure">Mẫu AI/eSpeak đã lưu. Chưa chốt giọng<br />hay tạo audio trả phí.</p></div>
      {loadError ? <div role="alert" className="vs-load"><h2>Chưa mở được bộ nghe thử</h2><p>Kiểm tra máy chủ hoặc chạy lệnh chuẩn bị catalog trong README.</p><button onClick={() => setRequest(r => r + 1)}>Thử tải lại</button></div>
      : !catalog || !profile ? <p role="status" className="vs-load">Đang mở các bản thu đã lưu…</p> : <>
        <nav className="vs-friends" aria-label="Chọn nhân vật thử giọng">{catalog.profiles.map(p => <button key={p.id} aria-label={p.name} aria-pressed={p.id === character}
          onClick={() => { stop(); setCharacter(p.id); setA(p.candidates[0].id); setB(p.candidates[1].id); setNotes(""); setPreferred("A"); }}>
          <img src={p.art} alt="" /><span className={p.id === "narrator" ? "vs-narrator-label" : undefined}>{p.name}</span>{p.id === "narrator" && <span className="vs-narrator-short" aria-hidden="true">Kể</span>}</button>)}</nav>
        <div className="vs-desk">
          <aside className="vs-character"><img src={profile.art} alt={profile.label} /><h2>{profile.label}</h2><details className="vs-identity"><summary>Hướng giọng đề xuất</summary><p lang="en">{profile.identity}</p></details>
            <p className="vs-note">Hướng giọng đề xuất; cần nghe thử và được bạn duyệt.</p></aside>
          <div className="vs-workspace">
            <div className="vs-filters"><div><label htmlFor="studio-language">Ngôn ngữ</label><select id="studio-language" value={language} onChange={e => { stop(); setLanguage(e.target.value); setNotes(""); }}><option value="vi">Tiếng Việt</option><option value="en">English</option></select></div>
              <div><label htmlFor="studio-emotion">Cảm xúc</label><select id="studio-emotion" value={emotion} onChange={e => { stop(); setEmotion(e.target.value); setNotes(""); }}><option value="reference">Mẫu tham chiếu sẵn có</option>{catalog.emotions.map(e => <option key={e.id} value={e.id}>{e.label}</option>)}</select></div></div>
            {sampleA && sampleB && <p className="vs-comparability">{sampleA.text === sampleB.text ? "Cùng kịch bản tham chiếu; chỉ so sánh chất giọng. Hướng diễn gốc khác nhau." : "Hai bản thu khác kịch bản; chưa phải phép so sánh A/B công bằng."}</p>}
            <div className="vs-comparison" key={`${character}-${language}`}>
              <Take side="A" {...{ catalog, profile, language, emotion }} candidateId={a} onCandidate={v => { stop(); setA(v); }} />
              <Take side="B" {...{ catalog, profile, language, emotion }} candidateId={b} onCandidate={v => { stop(); setB(v); }} />
            </div>
            <section className="vs-choice" aria-labelledby="choice-title"><h3 id="choice-title">Lựa chọn để thử tiếp</h3>
              <p>Ghi lại ấn tượng của bạn. Chọn một đề xuất chưa thu không có nghĩa đã nghe hoặc đã duyệt sản xuất.</p>
              <fieldset><legend>Ứng viên ưu tiên</legend><label><input type="radio" name="preferred" value="A" checked={preferred === "A"} onChange={() => setPreferred("A")} /> Bản A</label><label><input type="radio" name="preferred" value="B" checked={preferred === "B"} onChange={() => setPreferred("B")} /> Bản B</label></fieldset>
              <label htmlFor="voice-notes">Nhận xét nghe thử</label><textarea id="voice-notes" value={notes} maxLength={2000} rows={3} onChange={e => setNotes(e.target.value)} placeholder="Phát âm, dấu tiếng Việt, nhịp kể, cảm xúc, nét riêng, độ ổn định, tạp âm…" />
              <div className="vs-actions"><button onClick={save}><Save size={17} aria-hidden="true" /> Lưu lựa chọn trên máy</button><button className="vs-secondary" onClick={download} disabled={!preferences.length}><Download size={17} aria-hidden="true" /> Tải lựa chọn ({preferences.length})</button></div>
              <p role="status">{notice || (currentPreference ? `Đã lưu: ${profile.candidates.find(c => c.id === currentPreference.candidate)?.label || currentPreference.candidate}.` : "Chưa có nhận xét được lưu cho vai, ngôn ngữ và cảm xúc này.")}</p>
            </section>
          </div>
        </div>
        <section className="vs-direction"><h2>Kịch bản cho lượt thử tiếp theo</h2><p>{selectedEmotion ? "Chưa thu · " + selectedEmotion.label : "Kịch bản R4A mới — chưa thu"}</p><blockquote lang={language}>{profile.script[language]}</blockquote>
          {selectedEmotion && <p lang="en">{selectedEmotion.direction}</p>}
          <details><summary>Hướng dẫn diễn và phát âm</summary><p lang="en">{catalog.performance_rules}</p><p lang={language}>Bản gửi TTS sau quy tắc phát âm: {profile.spoken_script[language]}</p><p>Văn bản hiển thị vẫn giữ nguyên. “Lắng nghe” là phản ứng im lặng nếu không có lời thoại.</p></details>
          <details><summary>Lời thoại thật trong truyện Bobo &amp; Pip</summary>{catalog.context[language].map(p => <div key={p.page}><h3>Trang {p.page}</h3>{p.segments.map(s => <p key={s.id} lang={language}><strong>{s.speaker} · {s.id}:</strong> {s.text}</p>)}</div>)}</details>
        </section>
        <footer className="vs-footer"><p>R4A dừng ở chuẩn bị và nghe mẫu sẵn có. Chưa có bản EN neural mới, giọng Pip riêng hay bộ cảm xúc đã thu. Điểm nghe thử chưa được chấm.</p><a href="/voice-studio/catalog.json" download>Tải catalog và dự toán</a><a href="https://www.openai.fm/" target="_blank" rel="noreferrer">Mẫu chính thức OpenAI</a><a href="https://elevenlabs.io/voice-library" target="_blank" rel="noreferrer">Thư viện ElevenLabs</a><a href="https://speech.microsoft.com/portal/voicegallery" target="_blank" rel="noreferrer">Azure Voice Gallery</a></footer>
      </>}
    </main>
  </div>;
}
