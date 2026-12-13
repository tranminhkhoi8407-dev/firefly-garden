import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  Globe2,
  Leaf,
  LoaderCircle,
  RefreshCw,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { journeyCopy } from "./journeyCopy";
import { storybookCopy } from "./storybookCopy";
import { capitalizeName } from "./names";
import { explainProblem, problemWords, type JourneyProblem } from "./journeyProblems";
import { LANGUAGES, Modal, save, stored } from "./shared";
import type { ChildProfile, Photo } from "./types";
import "./entry.css";

type Journey = {
  id: string;
  status: string;
  step: string;
  mode: string;
  character_name: string;
  topic_id?: string;
  child: { name: string; age: number };
  photo_url: string;
  photo_id: string;
  character_url: string | null;
  painted_url?: string | null;
  book_id: string | null;
  problem?: JourneyProblem | null;
  readable?: boolean;
  error?: string;
  scan?: { species: string; color: string };
};
/** Clear sample photos, one per species; focus/zoom keep the animal centred in a square card. */
const SAMPLE_PHOTOS: {
  id: string;
  species: "rabbit" | "cat" | "dog" | "duck" | "turtle";
  focus: string;
  zoom?: number;
}[] = [
  { id: "rabbit-brown", species: "rabbit", focus: "50% 50%" },
  { id: "cat-black", species: "cat", focus: "50% 40%" },
  { id: "dog-brown", species: "dog", focus: "50% 40%" },
  { id: "duck-yellow", species: "duck", focus: "40% 60%" },
  { id: "turtle-brown", species: "turtle", focus: "30% 67%", zoom: 2.2 },
];
/** An animal outside the five species, to try the "unknown" answer. */
const OTHER_SAMPLE = "unknown-horse";
type Props = {
  opening?: boolean;
  openError?: string;
  onRetryOpen?: () => void;
  onClearOpenError?: () => void;
  locale: string;
  onLocale: (locale: string) => void;
  profile: ChildProfile;
  onProfile: (profile: ChildProfile) => void;
  photos: Photo[];
  onOpenBook: (id: string) => Promise<void>;
  onBookReady: (id: string) => void;
  onShelf: () => void;
  onDemo: () => void;
};
class RequestFailure extends Error {
  constructor(public status: number) {
    super("Journey request failed");
  }
}
const savedJourneyKey = "firefly-journey-v1";

export default function PhotoJourney(p: Props) {
  const c = journeyCopy(p.locale);
  const copy = storybookCopy(p.locale);
  const [cover, setCover] = useState<{ id: string; locale: string; title: string } | null>(null);
  const [name, setName] = useState(p.profile.name);
  const [age, setAge] = useState<5 | 6 | 7>(p.profile.age);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedSample, setSelectedSample] = useState<Photo | null>(null);
  const [preview, setPreview] = useState("");
  const [journey, setJourney] = useState<Journey | null>(null);
  const [animalName, setAnimalName] = useState("");
  const [topicId, setTopicId] = useState("kindness");
  const [topics, setTopics] = useState<
    { id: string; labels: Record<string, string> }[]
  >([]);
  const [topicFailed, setTopicFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [networkError, setNetworkError] = useState(false);
  // Only for servers that set FIREFLY_ADMIN_TOKEN; stored by an adult, never shown to the child.
  const token = stored<string>("firefly-admin-token", "");
  const [resumeId, setResumeId] = useState(() =>
    stored<string>(savedJourneyKey, ""),
  );
  const [lastBook, setLastBook] = useState(() =>
    stored<string>("firefly-last-book-v1", ""),
  );
  const [resumeAvailable, setResumeAvailable] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const creating = useRef(false);
  const requestId = useRef("");
  const adventureId = useRef("");
  useEffect(() => {
    adventureId.current = "";
  }, [journey?.id]);

  useEffect(() => {
    requestId.current = "";
  }, [name, age, selectedFile, selectedSample]);

  async function request<T>(
    route: string,
    body?: unknown,
    signal?: AbortSignal,
  ): Promise<T> {
    const response = await fetch(route, {
      ...(body !== undefined
        ? {
            method: "POST",
            body: JSON.stringify(body),
            headers: {
              "Content-Type": "application/json",
              ...(token ? { "X-Admin-Token": token } : {}),
            },
          }
        : {}),
      signal,
    });
    if (!response.ok) throw new RequestFailure(response.status);
    return response.json() as Promise<T>;
  }

  async function loadTopics(signal?: AbortSignal) {
    setTopicFailed(false);
    try {
      const value = await request<typeof topics>(
        "/api/story-topics",
        undefined,
        signal,
      );
      if (!value.length) throw new Error("Empty topic catalog");
      if (!signal?.aborted) setTopics(value);
    } catch {
      if (!signal?.aborted) setTopicFailed(true);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    void loadTopics(controller.signal);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!resumeId) {
      setResumeAvailable(false);
      return;
    }
    const controller = new AbortController();
    void request<Journey>(
      `/api/journeys/${resumeId}`,
      undefined,
      controller.signal,
    )
      .then((current) => {
        if (controller.signal.aborted) return;
        if (
          current.status === "complete" ||
          current.status === "skipped_unknown"
        ) {
          if (current.book_id) {
            p.onBookReady(current.book_id);
            setLastBook(current.book_id);
            save("firefly-last-book-v1", current.book_id);
          }
          setResumeId("");
          save(savedJourneyKey, "");
        } else {
          setResumeAvailable(true);
        }
      })
      .catch((failure) => {
        if (
          !controller.signal.aborted &&
          failure instanceof RequestFailure &&
          failure.status === 404
        ) {
          setResumeId("");
          save(savedJourneyKey, "");
        } else if (!controller.signal.aborted) {
          setResumeAvailable(true);
        }
      });
    return () => controller.abort();
  }, [resumeId, p.onBookReady]);

  useEffect(() => {
    if (journey?.book_id) p.onBookReady(journey.book_id);
    if (
      journey?.status === "complete" ||
      journey?.status === "skipped_unknown"
    ) {
      setResumeId("");
      save(savedJourneyKey, "");
      if (journey.book_id) {
        setLastBook(journey.book_id);
        save("firefly-last-book-v1", journey.book_id);
      }
    }
  }, [journey?.status, journey?.book_id, p.onBookReady]);

  useEffect(() => {
    if (journey?.status !== "complete" || !journey.book_id) return;
    const id = journey.book_id;
    const locale = p.locale;
    const controller = new AbortController();
    void request<{ stories: Record<string, { title: string }> }>(
      "/api/books/" + id, undefined, controller.signal,
    ).then((book) => {
      const title = (book.stories[locale] || book.stories.vi || Object.values(book.stories)[0])?.title;
      if (title && !controller.signal.aborted) setCover({ id, locale, title });
    }).catch(() => {});
    return () => controller.abort();
  }, [journey?.status, journey?.book_id, p.locale]);

  useEffect(() => {
    if (!selectedFile) return;
    const url = URL.createObjectURL(selectedFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  useEffect(() => {
    const id = journey?.id;
    if (!id || !["queued", "running"].includes(journey.status)) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const current = await request<Journey>(
          `/api/journeys/${id}`,
          undefined,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setJourney(current);
        setNetworkError(false);
        if (["queued", "running"].includes(current.status))
          timer = setTimeout(poll, 1500);
      } catch {
        if (!controller.signal.aborted) {
          setNetworkError(true);
          timer = setTimeout(poll, 4000);
        }
      }
    }
    timer = setTimeout(poll, 800);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
    // A job is a server-owned resource; profile and input changes must not restart polling.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey?.id, journey?.status]);

  useEffect(() => {
    if (journey) heading.current?.focus({ preventScroll: true });
  }, [journey?.status]);

  useEffect(() => {
    if (cameraOpen && video.current && stream.current) {
      video.current.srcObject = stream.current;
      void video.current.play().catch(() => setError(c.cameraError));
    }
  }, [cameraOpen, c.cameraError]);
  useEffect(
    () => () => stream.current?.getTracks().forEach((track) => track.stop()),
    [],
  );

  function pickSample(photo: Photo) {
    setSelectedFile(null);
    setPreview("");
    setSelectedSample(photo);
    setError("");
  }

  function chooseFile(file?: File) {
    if (!file) return;
    if (
      file.size > 10 * 1024 * 1024 ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    ) {
      setError(c.imageError);
      return;
    }
    setSelectedSample(null);
    setSelectedFile(file);
    setError("");
  }
  function stopCamera() {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    setCameraOpen(false);
  }
  async function openCamera() {
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error();
      stream.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      setCameraOpen(true);
    } catch {
      setError(c.cameraError);
    }
  }
  function capture() {
    const element = video.current;
    if (!element?.videoWidth || !element.videoHeight) return;
    const canvas = document.createElement("canvas");
    const scale = Math.min(
      1,
      1600 / Math.max(element.videoWidth, element.videoHeight),
    );
    canvas.width = Math.round(element.videoWidth * scale);
    canvas.height = Math.round(element.videoHeight * scale);
    canvas
      .getContext("2d")
      ?.drawImage(element, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob)
          chooseFile(new File([blob], "camera.jpg", { type: "image/jpeg" }));
        stopCamera();
      },
      "image/jpeg",
      0.9,
    );
  }

  async function create() {
    if (creating.current) return;
    if (!name.trim() || (!selectedFile && !selectedSample)) {
      setError(c.invalid);
      form.current?.reportValidity();
      return;
    }
    creating.current = true;
    setBusy(true);
    setError("");
    const profile: ChildProfile = {
      name: capitalizeName(name),
      age,
      completedWelcome: true,
    };
    p.onProfile(profile);
    try {
      let photoId = selectedSample?.id;
      if (selectedFile) {
        const body = new FormData();
        body.append("file", selectedFile);
        const response = await fetch("/api/uploads", {
          method: "POST",
          body,
          headers: token ? { "X-Admin-Token": token } : {},
        });
        if (!response.ok) throw new RequestFailure(response.status);
        photoId = ((await response.json()) as Photo).id;
      }
      const current = await request<Journey>("/api/journeys", {
        request_id:
          requestId.current ||
          (requestId.current = Array.from(
            crypto.getRandomValues(new Uint8Array(12)),
            (byte) => byte.toString(16).padStart(2, "0"),
          ).join("")),
        photo_id: photoId,
        child: profile,
      });
      setJourney(current);
      setResumeId(current.id);
      save(savedJourneyKey, current.id);
      setAnimalName("");
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch (failure) {
      setError(
        failure instanceof RequestFailure && failure.status === 503
          ? c.setup
          : c.requestFailed,
      );
    } finally {
      creating.current = false;
      setBusy(false);
    }
  }

  async function continueStory() {
    if (!journey || creating.current) return;
    if (
      journey.status === "awaiting_name" &&
      !/^[\p{L}][\p{L}\p{M} '\-’]{0,27}$/u.test(animalName.trim())
    ) {
      setError(c.nameError);
      return;
    }
    creating.current = true;
    setBusy(true);
    setError("");
    try {
      setJourney(
        await request<Journey>(`/api/journeys/${journey.id}/continue`, {
          // Capitalize only a new name: a retry keeps the book's name, so its story checkpoint stays valid.
          character_name:
            journey.status === "awaiting_name"
              ? capitalizeName(animalName)
              : animalName.trim() || journey.character_name,
          reader_language: p.locale,
          topic_id:
            journey.topic_id && journey.character_name
              ? journey.topic_id
              : topicId,
        }),
      );
    } catch (failure) {
      setError(
        failure instanceof RequestFailure && failure.status === 422
          ? c.nameError
          : c.requestFailed,
      );
    } finally {
      creating.current = false;
      setBusy(false);
    }
  }
  async function resume() {
    setBusy(true);
    setError("");
    try {
      const current = await request<Journey>(`/api/journeys/${resumeId}`);
      setJourney(current);
      setAnimalName(current.character_name || "");
      setTopicId(current.topic_id || "kindness");
    } catch {
      setError(c.requestFailed);
    } finally {
      setBusy(false);
    }
  }

  async function anotherAdventure() {
    if (!journey || creating.current) return;
    creating.current = true;
    setBusy(true);
    setError("");
    const previousName = journey.character_name;
    try {
      adventureId.current ||= crypto
        .randomUUID()
        .replaceAll("-", "")
        .slice(0, 24);
      const current = await request<Journey>("/api/journeys", {
        request_id: adventureId.current,
        photo_id: journey.photo_id,
        child: journey.child,
      });
      setJourney(current);
      setAnimalName(previousName);
      const index = topics.findIndex((t) => t.id === topicId);
      setTopicId(topics[(index + 1) % topics.length]?.id || "kindness");
      setResumeId(current.id);
      save(savedJourneyKey, current.id);
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch {
      setError(c.requestFailed);
    } finally {
      creating.current = false;
      setBusy(false);
    }
  }

  const isNaming = journey?.status === "awaiting_name";
  const isReady = journey?.status === "complete";
  const coverTitle = cover?.id === journey?.book_id && cover?.locale === p.locale ? cover.title : "";
  // The child's language is ready while the other languages are still being made.
  const canReadNow =
    !isReady &&
    Boolean(journey?.readable && journey.book_id) &&
    ["queued", "running"].includes(journey?.status || "");
  const isUnknown = journey?.status === "skipped_unknown";
  // Live portraits are drawn in two steps (photo -> 2.5D painting -> 3D); demo art has one.
  const showPainted =
    Boolean(journey?.painted_url) ||
    (journey?.mode === "live" &&
      !journey.character_url &&
      ["queued", "running"].includes(journey.status));
  const isFailed =
    journey && ["failed", "interrupted"].includes(journey.status);
  // A stopped book says what went wrong (e.g. page 5 has 41 words, the limit is 40).
  const failure =
    journey?.status === "failed" ? explainProblem(journey.problem, p.locale) : null;
  const phases = [
    c.scan,
    c.drawing,
    c.naming,
    c.story,
    c.translation,
    c.scenes,
    c.audio,
  ];
  const phase = !journey
    ? 0
    : journey.step === "scan" || journey.step === "appearance"
      ? 0
      : journey.step === "character"
        ? 1
        : isNaming
          ? 2
          : journey.step === "story"
            ? 3
            : journey.step.startsWith("translate")
              ? 4
              : journey.step.startsWith("illustration_") ||
                  ["animation", "supporting_character"].includes(journey.step)
                ? 5
                : isReady
                  ? 7
                  : 6;
  const illustration = (
    <picture>
      <source
        srcSet="/art/entry/garden-480.webp 480w, /art/entry/garden-960.webp 960w, /art/entry/garden-1280.webp 1086w"
        sizes="(max-width: 800px) 100vw, 50vw"
      />
      <img
        className="entry-garden"
        src="/art/entry/garden-960.webp"
        alt=""
        fetchPriority="high"
      />
    </picture>
  );

  return (
    <main
      className={`entry-page ${journey ? "entry-active" : ""}`}
      lang={p.locale}
    >
      <a href="#entry-task" className="skip-link">
        {c.create}
      </a>
      <div className="entry-brand">
        <Sparkles size={25} aria-hidden="true" />
        <span>{c.brand}</span>
      </div>
      <div className="entry-locale">
        <Globe2 size={18} aria-hidden="true" />
        <select
          aria-label="Language"
          value={p.locale}
          onChange={(e) => p.onLocale(e.target.value)}
        >
          {LANGUAGES.map(([value, label]) => (
            <option value={value} key={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <aside className="entry-illustration" aria-label={c.art}>
        {illustration}
        <p>{c.art}</p>
      </aside>
      <section className="entry-task" id="entry-task">
        {journey ? (
          <>
            <button
              className="entry-back"
              onClick={() => {
                setJourney(null);
                setError("");
                setNetworkError(false);
              }}
            >
              <ArrowLeft size={18} />
              {c.back}
            </button>
            {journey.mode === "demo" && (
              <p className="entry-demo-note">{c.demoMode}</p>
            )}
            <h1 tabIndex={-1} ref={heading}>
              {isNaming
                ? c.nameTitle
                : canReadNow
                  ? c.readNowTitle
                  : isReady
                  ? c.readyTitle
                  : isUnknown
                    ? c.unknown
                    : isFailed
                      ? c.problem
                      : phase >= 3
                        ? c.creatingStory
                        : c.waiting}
            </h1>
            <p className="entry-lead">
              {isNaming
                ? c.nameLead
                : canReadNow
                  ? c.readNowLead
                  : isReady
                  ? c.readyLead
                  : isUnknown
                    ? c.unknownLead
                    : isFailed
                      ? c.problemLead
                      : journey.status === "queued"
                        ? c.queued
                        : phases[Math.min(phase, 6)]}
            </p>
            {!isUnknown && (
              <div
                className={`entry-transformation ${journey.character_url ? "has-character" : ""} ${(isReady ? coverTitle : showPainted) ? "three-steps" : ""}`}
              >
                <figure>
                  <img src={journey.photo_url} alt={c.original} />
                  <figcaption>{c.original}</figcaption>
                </figure>
                <ArrowRight
                  className="entry-transform-arrow"
                  size={24}
                  aria-hidden="true"
                />
                {!isReady && showPainted && (
                  <>
                    <figure className="entry-painted">
                      {journey.painted_url ? (
                        <img src={journey.painted_url} alt={c.painted} />
                      ) : (
                        <div className="entry-drawing-placeholder">
                          <Leaf size={48} aria-hidden="true" />
                        </div>
                      )}
                      <figcaption>{c.painted}</figcaption>
                    </figure>
                    <ArrowRight
                      className="entry-transform-arrow"
                      size={24}
                      aria-hidden="true"
                    />
                  </>
                )}
                <figure className="entry-character">
                  {journey.character_url ? (
                    <img src={journey.character_url} alt={c.character} />
                  ) : (
                    <div className="entry-drawing-placeholder">
                      <Leaf size={48} aria-hidden="true" />
                    </div>
                  )}
                  <figcaption>
                    {showPainted
                      ? `${journey.character_name || c.character} · ${c.figure3d}`
                      : journey.character_name || c.character}
                  </figcaption>
                </figure>
                {isReady && coverTitle && (
                  <>
                    <ArrowRight className="entry-transform-arrow" size={24} aria-hidden="true" />
                    <figure className="entry-cover">
                      <div className="entry-cover-art">
                        {journey.character_url && <img src={journey.character_url} alt="" />}
                        <strong>{coverTitle}</strong>
                      </div>
                      <figcaption>{copy.cover}</figcaption>
                    </figure>
                  </>
                )}
              </div>
            )}
            {isNaming ? (
              <form
                className="entry-naming"
                onSubmit={(e) => {
                  e.preventDefault();
                  void continueStory();
                }}
              >
                <label htmlFor="animal-name">{c.animalName}</label>
                <input
                  id="animal-name"
                  maxLength={28}
                  required
                  value={animalName}
                  onChange={(e) => setAnimalName(e.target.value)}
                  placeholder={c.animalHint}
                  autoComplete="off"
                />
                <label htmlFor="story-topic">{c.topic}</label>
                <select
                  id="story-topic"
                  value={topicId}
                  onChange={(e) => setTopicId(e.target.value)}
                  disabled={!topics.length}
                  aria-describedby="topic-help"
                >
                  {topics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.labels[p.locale] || topic.labels.en}
                    </option>
                  ))}
                </select>
                <div
                  id="topic-help"
                  className="entry-topic-help"
                  role={topicFailed ? "alert" : undefined}
                >
                  {topicFailed ? (
                    <>
                      {c.network}{" "}
                      <button
                        type="button"
                        className="entry-camera-link"
                        onClick={() => void loadTopics()}
                      >
                        {c.check}
                      </button>
                    </>
                  ) : topics.length ? (
                    c.topicHelp
                  ) : (
                    c.loading
                  )}
                </div>
                <button
                  className="entry-primary"
                  disabled={busy || !topics.length}
                  type="submit"
                >
                  {busy ? (
                    <LoaderCircle className="entry-spin" size={20} />
                  ) : (
                    <BookOpen size={20} />
                  )}
                  {c.continue}
                  <ArrowRight size={20} />
                </button>
              </form>
            ) : isReady ? (
              <>
                <button
                  className="entry-primary"
                  disabled={p.opening}
                  aria-busy={p.opening}
                  onClick={() => {
                    if (journey.book_id) void p.onOpenBook(journey.book_id);
                  }}
                >
                  <BookOpen size={21} />
                  {copy.readNow}
                  <ArrowRight size={20} />
                </button>
                <p className="entry-read-note">{c.readNote}</p>
                <div className="entry-secondary">
                  <button type="button" onClick={p.onShelf}>
                    {copy.toShelf}
                  </button>
                  <button
                    type="button"
                    disabled={busy || p.opening}
                    onClick={() => void anotherAdventure()}
                  >
                    {c.anotherAdventure}
                  </button>
                </div>
              </>
            ) : isUnknown ? (
              <button
                className="entry-primary"
                onClick={() => {
                  setJourney(null);
                  setSelectedFile(null);
                  setSelectedSample(null);
                  setPreview("");
                }}
              >
                <Upload size={20} />
                {c.change}
              </button>
            ) : isFailed ? (
              <>
                {failure && (
                  <section className="entry-problem" role="status" aria-live="polite">
                    <h2>{problemWords(p.locale).why}</h2>
                    {failure.lines.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                    <p className="entry-problem-hint">{failure.hint}</p>
                  </section>
                )}
                {journey.readable && journey.book_id && (
                  <button
                    className="entry-primary entry-read-now"
                    disabled={p.opening}
                    onClick={() => {
                      if (journey.book_id) void p.onOpenBook(journey.book_id);
                    }}
                  >
                    <BookOpen size={21} />
                    {problemWords(p.locale).readSoFar}
                  </button>
                )}
                <button
                  className={
                    journey.readable && journey.book_id
                      ? "entry-primary entry-retry-quiet"
                      : "entry-primary"
                  }
                  disabled={busy}
                  onClick={() => void continueStory()}
                >
                  <RefreshCw size={20} />
                  {c.retry}
                </button>
              </>
            ) : canReadNow ? (
              <>
                <button
                  className="entry-primary entry-read-now"
                  disabled={p.opening}
                  aria-busy={p.opening}
                  onClick={() => {
                    if (journey.book_id) void p.onOpenBook(journey.book_id);
                  }}
                >
                  <BookOpen size={21} />
                  {c.readNow}
                  <ArrowRight size={20} />
                </button>
                <p className="entry-read-note" role="status">
                  <LoaderCircle className="entry-spin" size={15} aria-hidden="true" />{" "}
                  {c.morePreparing}
                </p>
              </>
            ) : (
              <>
                <ol className="entry-progress" aria-label={c.loading}>
                  {phases.map((label, index) => (
                    <li
                      key={label}
                      aria-current={index === phase ? "step" : undefined}
                      className={
                        index < phase
                          ? "done"
                          : index === phase
                            ? "current"
                            : ""
                      }
                    >
                      {index < phase ? (
                        <Check size={17} />
                      ) : index === phase ? (
                        <LoaderCircle className="entry-spin" size={17} />
                      ) : (
                        <span className="entry-step-dot" />
                      )}
                      <span>{label}</span>
                    </li>
                  ))}
                </ol>
                <p className="entry-finish-hint">{c.finishHint}</p>
              </>
            )}
            {networkError && (
              <p role="status" className="entry-error">
                {c.network}
              </p>
            )}
          </>
        ) : (
          <>
            <h1>
              {c.title}
              <br />
              <span>{c.titleEnd}</span>
            </h1>
            <p className="entry-lead">{c.lead}</p>
            <form
              ref={form}
              className="entry-form"
              onSubmit={(e) => {
                e.preventDefault();
                void create();
              }}
            >
              <div className="entry-identity">
                <div className="entry-name">
                  <label htmlFor="child-name">{c.childName}</label>
                  <input
                    id="child-name"
                    required
                    maxLength={28}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={c.nameHint}
                    autoComplete="given-name"
                  />
                </div>
                <fieldset className="entry-age">
                <legend>{c.age}</legend>
                <div>
                  {([5, 6, 7] as const).map((value) => (
                    <button
                      type="button"
                      key={value}
                      aria-pressed={age === value}
                      onClick={() => setAge(value)}
                    >
                      {value} {c.ageUnit}
                    </button>
                  ))}
                </div>
                </fieldset>
              </div>
              <div
                className={`entry-upload ${preview || selectedSample ? "selected" : ""}`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  chooseFile(e.dataTransfer.files[0]);
                }}
              >
                <button
                  type="button"
                  className="entry-photo-button"
                  onClick={() => fileInput.current?.click()}
                >
                  {preview || selectedSample ? (
                    <img
                      src={selectedSample?.url || preview}
                      alt={c.original}
                    />
                  ) : (
                    <Camera size={35} aria-hidden="true" />
                  )}
                  <strong>
                    {preview || selectedSample ? c.change : c.choose}
                  </strong>
                  <span>{c.species}</span>
                </button>
                <button
                  type="button"
                  className="entry-camera-link"
                  onClick={() => void openCamera()}
                >
                  <Camera size={16} />
                  {c.camera}
                </button>
                <div className="entry-samples">
                  <p>{c.samples}</p>
                  <div className="entry-sample-grid">
                    {SAMPLE_PHOTOS.map((sample) => {
                      const photo = p.photos.find((x) => x.id === sample.id);
                      if (!photo) return null;
                      const pressed = selectedSample?.id === photo.id;
                      return (
                        <button
                          type="button"
                          key={photo.id}
                          aria-pressed={pressed}
                          aria-label={c.sampleLabels[sample.species]}
                          onClick={() => pickSample(photo)}
                        >
                          <span className="entry-sample-frame">
                            <img
                              src={photo.url}
                              alt=""
                              loading="lazy"
                              style={{
                                objectPosition: sample.focus,
                                transformOrigin: sample.focus,
                                transform: sample.zoom
                                  ? `scale(${sample.zoom})`
                                  : undefined,
                              }}
                            />
                            {pressed && (
                              <span className="entry-sample-check">
                                <Check size={14} strokeWidth={3} />
                              </span>
                            )}
                          </span>
                          <span>{c.sampleLabels[sample.species]}</span>
                        </button>
                      );
                    })}
                  </div>
                  {p.photos.some((x) => x.id === OTHER_SAMPLE) && (
                    <button
                      type="button"
                      className="entry-sample-other"
                      aria-pressed={selectedSample?.id === OTHER_SAMPLE}
                      onClick={() => {
                        const other = p.photos.find((x) => x.id === OTHER_SAMPLE);
                        if (other) pickSample(other);
                      }}
                    >
                      {c.sampleNote}
                    </button>
                  )}
                </div>
              </div>
              <input
                ref={fileInput}
                className="entry-file-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label={c.choose}
                onChange={(e) => {
                  chooseFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <button className="entry-primary" disabled={busy} type="submit">
                {busy ? (
                  <LoaderCircle className="entry-spin" size={21} />
                ) : null}
                {busy ? c.loading : c.create}
                <ArrowRight size={21} />
              </button>
            </form>
            <div className="entry-secondary">
              <button onClick={p.onDemo} disabled={p.opening}>
                {c.demo}
              </button>
              {lastBook && (
                <button
                  onClick={() => void p.onOpenBook(lastBook)}
                  disabled={p.opening}
                  aria-busy={p.opening}
                >
                  {c.readAgain}
                </button>
              )}
              {resumeId && resumeAvailable && (
                <button
                  className="entry-resume"
                  disabled={busy}
                  onClick={() => void resume()}
                >
                  <BookOpen size={17} />
                  {c.resume}
                </button>
              )}
            </div>
          </>
        )}
        {p.opening && (
          <p role="status" className="entry-finish-hint">
            {c.loading}
          </p>
        )}
        {(error || p.openError) && (
          <div className="entry-error" role="alert">
            <span>{error || p.openError}</span>
            <button
              type="button"
              onClick={() => {
                setError("");
                p.onClearOpenError?.();
              }}
              aria-label={c.close}
            >
              <X size={18} />
            </button>
            {error === c.setup && (
              <button type="button" onClick={p.onDemo}>
                {c.demo}
              </button>
            )}
            {p.openError && p.onRetryOpen && (
              <button type="button" onClick={p.onRetryOpen}>
                {c.open}
              </button>
            )}
          </div>
        )}
      </section>
      {cameraOpen && (
        <Modal title={c.camera} closeLabel={c.close} onClose={stopCamera}>
          <div className="entry-camera">
            <video ref={video} autoPlay muted playsInline />
            <button className="entry-primary" onClick={capture}>
              <Camera size={20} />
              {c.capture}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
