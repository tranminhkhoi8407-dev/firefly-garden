import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Camera,
  Check,
  Compass,
  LoaderCircle,
  Palette,
  RefreshCw,
  ScanSearch,
  Sparkles,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { getUi } from "./i18n";
import { api, friendMeta, FRIENDS } from "./shared";
import { soundscape } from "./soundscape";
import { CharacterSprite } from "./StoryScene";
import type { ChildProfile, Photo, ScanResult } from "./types";

const CURATED_SAMPLE_IDS = [
  "rabbit-white",
  "cat-orange",
  "dog-brown",
  "duck-yellow",
  "turtle-brown",
  "unknown-horse",
];

type Props = {
  mode: "welcome" | "scan";
  locale: string;
  profile: ChildProfile;
  photos: Photo[];
  token?: string;
  bedtime?: boolean;
  onSaveProfile: (next: ChildProfile, goTo: "scan" | "home") => void;
  onChangeMode: (m: "welcome" | "scan") => void;
  onOpenBook: (bookId: string) => void;
  onChooseFriend: (friendId: string) => void;
  onGoGarden: () => void;
  onRefreshPhotos: () => Promise<void>;
  onAwardSpark?: (id: string) => void;
};

export default function WelcomeScan(p: Props) {
  const ui = getUi(p.locale);
  const [nameInput, setNameInput] = useState(p.profile.name || "");
  const [ageInput, setAgeInput] = useState<5 | 6 | 7>(p.profile.age || 6);

  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string | null>(null);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [scanError, setScanError] = useState<string>("");

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previewBlobUrl = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setNameInput(p.profile.name || "");
    setAgeInput(p.profile.age || 6);
  }, [p.profile.name, p.profile.age]);

  function stopCamera() {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
  }

  useEffect(() => {
    if (p.mode !== "scan") {
      stopCamera();
    }
    return () => {
      stopCamera();
      if (previewBlobUrl.current) {
        URL.revokeObjectURL(previewBlobUrl.current);
        previewBlobUrl.current = null;
      }
    };
  }, [p.mode]);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen]);

  const samplePhotos = useMemo(() => {
    const uploads = p.photos.filter((item) => item.id.startsWith("upload-"));
    const curated = CURATED_SAMPLE_IDS.map((id) =>
      p.photos.find((item) => item.id === id),
    ).filter((x): x is Photo => Boolean(x));
    const seen = new Set<string>();
    const combined: Photo[] = [];
    for (const item of [...uploads, ...curated]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    }
    return combined;
  }, [p.photos]);

  async function openCamera() {
    setCameraError("");
    setScanError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(ui.scanNoCameraError);
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setCameraError(ui.scanNoCameraError);
    }
  }

  async function runScan(photoId: string, previewUrl: string) {
    setSelectedPhotoId(photoId);
    setSelectedPhotoUrl(previewUrl);
    setScanResult(null);
    setScanError("");
    setScanning(true);

    try {
      const result = await api<ScanResult>(
        "/api/scan",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(p.token ? { "X-Admin-Token": p.token } : {}),
          },
          body: JSON.stringify({ photo_id: photoId }),
        },
        p.locale,
      );
      setScanResult(result);
      if (result.main_id) {
        soundscape.playFriendMotif(result.main_id);
        p.onAwardSpark?.(`scan:${result.main_id}`);
      }
    } catch (err) {
      setScanError((err as Error).message);
    } finally {
      setScanning(false);
    }
  }

  async function uploadAndScanFile(file: File) {
    setUploading(true);
    setScanError("");
    setCameraError("");
    if (previewBlobUrl.current) {
      URL.revokeObjectURL(previewBlobUrl.current);
      previewBlobUrl.current = null;
    }
    const localUrl = URL.createObjectURL(file);
    previewBlobUrl.current = localUrl;
    setSelectedPhotoUrl(localUrl);
    setScanResult(null);

    try {
      const form = new FormData();
      form.append("file", file);
      const uploaded = await api<Photo>(
        "/api/uploads",
        {
          method: "POST",
          headers: p.token ? { "X-Admin-Token": p.token } : {},
          body: form,
        },
        p.locale,
      );
      await p.onRefreshPhotos();
      await runScan(uploaded.id, uploaded.url || localUrl);
    } catch (err) {
      setScanError((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function captureFromCamera() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const scale = Math.min(1, 1280 / video.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    stopCamera();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.9),
    );
    if (!blob) return;
    const file = new File([blob], `camera-pet-${Date.now()}.jpg`, {
      type: "image/jpeg",
    });
    await uploadAndScanFile(file);
  }

  function submitWelcome(goTo: "scan" | "home") {
    const trimmed = nameInput.trim();
    soundscape.playSparkChime();
    p.onSaveProfile(
      {
        name: trimmed,
        age: ageInput,
        completedWelcome: true,
      },
      goTo,
    );
  }

  const matchedFriend =
    scanResult?.main_id
      ? FRIENDS.find((f) => f.id === scanResult.main_id) || null
      : null;
  const matchedMeta = matchedFriend
    ? friendMeta(matchedFriend.id, p.locale)
    : null;
  const bbox =
    scanResult?.bbox && scanResult.bbox.length === 4 ? scanResult.bbox : null;

  if (p.mode === "welcome") {
    return (
      <main className="welcome-stage">
        <div className="welcome-backdrop" aria-hidden="true">
          {!p.bedtime && (
            <div className="garden-fireflies">
              <span className="firefly-orb f1" />
              <span className="firefly-orb f2" />
              <span className="firefly-orb f3" />
              <span className="firefly-orb f4" />
            </div>
          )}
        </div>

        <section className="welcome-card" aria-labelledby="welcome-heading">
          <div className="welcome-friends-arch" aria-hidden="true">
            {FRIENDS.map((f) => (
              <div className="welcome-arch-friend" key={f.id}>
                <CharacterSprite eager name={`${f.id}-1`} />
              </div>
            ))}
          </div>

          <p className="welcome-eyebrow">
            <Sparkles size={15} aria-hidden="true" />
            <span>{ui.welcomeBadge}</span>
          </p>
          <h1 id="welcome-heading">{ui.welcomeTitle}</h1>
          <p className="welcome-subtitle">{ui.welcomeSubtitle}</p>

          <form
            className="welcome-form"
            onSubmit={(e) => {
              e.preventDefault();
              submitWelcome("scan");
            }}
          >
            <label className="welcome-field">
              <span>{ui.welcomeNameLabel}</span>
              <input
                type="text"
                maxLength={28}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={ui.welcomeNamePlaceholder}
                autoComplete="given-name"
              />
            </label>

            <div className="welcome-field">
              <span>{ui.welcomeAgeLabel}</span>
              <div className="age-pills" role="group" aria-label={ui.welcomeAgeLabel}>
                {([5, 6, 7] as const).map((ageVal) => (
                  <button
                    key={ageVal}
                    type="button"
                    className={"age-pill " + (ageInput === ageVal ? "active" : "")}
                    aria-pressed={ageInput === ageVal}
                    onClick={() => {
                      setAgeInput(ageVal);
                      soundscape.playSparkChime();
                    }}
                  >
                    <strong>{ageVal}</strong>
                    <small>{ui.welcomeAgeUnit}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="welcome-actions">
              <button type="submit" className="button primary welcome-cta-primary">
                <Camera size={20} />
                <span>{ui.welcomeContinueScan}</span>
                <ArrowRight size={19} />
              </button>
              <button
                type="button"
                className="button light welcome-cta-secondary"
                onClick={() => submitWelcome("home")}
              >
                <Compass size={19} />
                <span>{ui.welcomeSkipGarden}</span>
              </button>
            </div>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="scan-studio">
      <div className="scan-top-bar">
        <button
          type="button"
          className="child-pill-btn"
          onClick={() => p.onChangeMode("welcome")}
        >
          <UserRound size={16} />
          <span>
            {p.profile.name
              ? ui.childProfileBadge(p.profile.name, p.profile.age)
              : `${ui.scanEditProfileBtn} (${p.profile.age} ${ui.welcomeAgeUnit})`}
          </span>
        </button>
        <button type="button" className="text-button" onClick={p.onGoGarden}>
          <Compass size={17} />
          <span>{ui.scanGoGardenBtn}</span>
        </button>
      </div>

      <header className="scan-header">
        <p className="welcome-eyebrow">
          <ScanSearch size={15} aria-hidden="true" />
          <span>{ui.scanStepEyebrow}</span>
        </p>
        <h1>{ui.scanTitle}</h1>
        <p>{ui.scanSubtitle}</p>
      </header>

      <div className="scan-workbench">
        <section className="scan-lens-card" aria-label={ui.scanTitle}>
          <div className="scan-viewport">
            {cameraOpen ? (
              <div className="scan-camera-wrap">
                <video ref={videoRef} autoPlay playsInline muted />
                <div className="scan-reticle" aria-hidden="true" />
              </div>
            ) : selectedPhotoUrl ? (
              <div className="scan-image-frame">
                <img
                  src={selectedPhotoUrl}
                  alt={selectedPhotoId || ui.scanTitle}
                />
                {(scanning || uploading) && (
                  <div className="scan-laser-sweep" aria-hidden="true" />
                )}
                {bbox && !scanning && (
                  <div
                    className={
                      "scan-bbox " +
                      (scanResult?.species === "unknown" ? "unknown" : "matched")
                    }
                    style={{
                      left: `${bbox[0] * 100}%`,
                      top: `${bbox[1] * 100}%`,
                      width: `${Math.max(4, (bbox[2] - bbox[0]) * 100)}%`,
                      height: `${Math.max(4, (bbox[3] - bbox[1]) * 100)}%`,
                    }}
                  >
                    <span className="scan-bbox-tag">
                      {ui.speciesLabels[scanResult?.species || "unknown"] ||
                        scanResult?.species}
                      {scanResult?.color
                        ? ` · ${ui.colorLabels[scanResult.color] || scanResult.color}`
                        : ""}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="scan-empty-lens">
                <div className="scan-lens-circle" aria-hidden="true">
                  <ScanSearch size={42} />
                </div>
                <p>{ui.scanSubtitle}</p>
              </div>
            )}

            {(scanning || uploading) && (
              <div className="scan-busy-pill" role="status" aria-live="polite">
                <LoaderCircle size={18} className="spin" />
                <span>{ui.scanScanning}</span>
              </div>
            )}
          </div>

          <div className="scan-controls-row">
            {cameraOpen ? (
              <>
                <button
                  type="button"
                  className="button primary"
                  onClick={() => void captureFromCamera()}
                >
                  <Camera size={19} />
                  <span>{ui.scanCaptureBtn}</span>
                </button>
                <button
                  type="button"
                  className="button light"
                  onClick={stopCamera}
                >
                  <X size={18} />
                  <span>{ui.scanCancelCameraBtn}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="button primary"
                  disabled={scanning || uploading}
                  onClick={() => void openCamera()}
                >
                  <Camera size={19} />
                  <span>{ui.scanCameraBtn}</span>
                </button>
                <button
                  type="button"
                  className="button secondary"
                  disabled={scanning || uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={19} />
                  <span>{ui.scanUploadBtn}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="sr-only"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadAndScanFile(f);
                    e.target.value = "";
                  }}
                />
              </>
            )}
          </div>

          {cameraError && (
            <p className="scan-inline-note" role="status">
              {cameraError}
            </p>
          )}
        </section>

        <section className="scan-side-panel">
          {scanError && (
            <div className="scan-result-card unknown" role="alert">
              <p>{scanError}</p>
              <button
                type="button"
                className="button light"
                onClick={() => {
                  setScanError("");
                  setSelectedPhotoUrl(null);
                  setSelectedPhotoId(null);
                }}
              >
                <RefreshCw size={17} />
                <span>{ui.scanRetryBtn}</span>
              </button>
            </div>
          )}

          {scanResult && !scanning && (
            <div
              className={
                "scan-result-card " +
                (matchedFriend ? `matched tone-${matchedFriend.tone}` : "unknown")
              }
              aria-live="polite"
            >
              {matchedFriend && matchedMeta ? (
                <>
                  <div className="scan-match-hero">
                    <div className="scan-match-portrait">
                      <CharacterSprite eager name={`${matchedFriend.id}-2`} />
                    </div>
                    <div>
                      <span className="scan-source-tag">
                        <Check size={13} />
                        {scanResult.scan_source === "live_gemini_vision"
                          ? ui.scanLiveTag
                          : ui.scanFixtureTag}
                      </span>
                      <h2>
                        {matchedMeta.species} {matchedMeta.name}
                      </h2>
                      <p className="scan-match-slogan">
                        “{matchedMeta.slogan}” · {matchedMeta.value}
                      </p>
                    </div>
                  </div>

                  <dl className="scan-attributes">
                    <div>
                      <dt>{ui.scanResultSpecies}</dt>
                      <dd>
                        {ui.speciesLabels[scanResult.species] ||
                          scanResult.species}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        <Palette size={13} aria-hidden="true" />{" "}
                        {ui.scanResultColor}
                      </dt>
                      <dd>
                        {scanResult.color
                          ? ui.colorLabels[scanResult.color] || scanResult.color
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt>{ui.scanResultConfidence}</dt>
                      <dd>{Math.round((scanResult.confidence || 0) * 100)}%</dd>
                    </div>
                  </dl>

                  {scanResult.reason && (
                    <p className="scan-reason-copy">{scanResult.reason}</p>
                  )}

                  <div className="scan-result-actions">
                    <button
                      type="button"
                      className="button primary"
                      onClick={() => {
                        if (scanResult.book_id) {
                          p.onOpenBook(scanResult.book_id);
                        } else {
                          p.onChooseFriend(matchedFriend.id);
                        }
                      }}
                    >
                      <Sparkles size={19} />
                      <span>{ui.scanMatchCta(matchedMeta.name)}</span>
                      <ArrowRight size={18} />
                    </button>
                    <button
                      type="button"
                      className="button light"
                      onClick={p.onGoGarden}
                    >
                      <Compass size={18} />
                      <span>{ui.scanOpenGardenFriendBtn(matchedMeta.name)}</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="scan-unknown-head">
                    <span className="scan-source-tag">
                      {scanResult.scan_source === "live_gemini_vision"
                        ? ui.scanLiveTag
                        : ui.scanFixtureTag}
                    </span>
                    <h2>{ui.scanUnknownTitle}</h2>
                  </div>
                  <p className="scan-unknown-body">{ui.scanUnknownBody}</p>
                  {scanResult.reason && (
                    <p className="scan-reason-copy">{scanResult.reason}</p>
                  )}
                  <div className="scan-result-actions">
                    <button
                      type="button"
                      className="button primary"
                      onClick={p.onGoGarden}
                    >
                      <Compass size={19} />
                      <span>{ui.scanGoGardenBtn}</span>
                    </button>
                    <button
                      type="button"
                      className="button light"
                      onClick={() => {
                        setScanResult(null);
                        setSelectedPhotoUrl(null);
                        setSelectedPhotoId(null);
                      }}
                    >
                      <RefreshCw size={18} />
                      <span>{ui.scanRetryBtn}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          <div className="scan-samples-box">
            <h3>{ui.scanQuickTitle}</h3>
            <div className="scan-sample-grid">
              {samplePhotos.map((photo) => {
                const isSelected = selectedPhotoId === photo.id;
                const isUnknown = photo.id.startsWith("unknown");
                const speciesKey = photo.species || "";
                const label = isUnknown
                  ? ui.scanUnknownSampleTag
                  : ui.speciesLabels[speciesKey] || photo.id;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    className={
                      "scan-sample-tile " + (isSelected ? "selected" : "")
                    }
                    disabled={scanning || uploading}
                    onClick={() => {
                      stopCamera();
                      void runScan(photo.id, photo.url);
                    }}
                  >
                    <img src={photo.url} alt={photo.id} loading="lazy" />
                    <span>
                      <strong>{label}</strong>
                      {photo.color && (
                        <small>
                          {ui.colorLabels[photo.color] || photo.color}
                        </small>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
