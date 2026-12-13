export type LocaleCode = "vi" | "en" | "fr-FR" | "es-ES";

export type CharacterLocale = {
  name: string;
  species_noun?: string;
  slogan: string;
  pronoun?: string;
  respelling?: string;
};

export type Character = {
  id: string;
  given_name: string;
  species: string;
  gender?: string;
  role: string;
  value: string;
  skill?: string;
  visual?: string;
  locales: Record<string, CharacterLocale>;
};

export type World = {
  location?: Record<string, string>;
  characters: Character[];
  areas: {
    id: string;
    description?: string;
    locales: Record<string, { name: string }>;
  }[];
};

export type Photo = {
  id: string;
  main_id?: string | null;
  species: string | null;
  color?: string | null;
  source?: string;
  url: string;
  show_in_picker?: boolean;
};

export type Health = {
  ok?: boolean;
  mode: "demo" | "live";
  openai_configured: boolean;
  gemini_configured?: boolean;
  azure_configured?: boolean;
  admin_token_required: boolean;
  capabilities?: {
    demo_reader: boolean;
    voice_studio: boolean;
    gemini_tts_adapter: boolean;
    live_batch_worker: boolean;
    gemini_vision_scan?: boolean;
  };
};

export type ChildProfile = {
  name: string;
  age: 5 | 6 | 7;
  completedWelcome: boolean;
};

export type ScanResult = {
  photo_id: string;
  file: string;
  sha256?: string;
  species: string;
  color: string | null;
  main_id: string | null;
  book_id: string | null;
  confidence: number;
  ambiguous_color: boolean;
  reason: string;
  bbox: number[];
  scan_source: string;
  model: string;
  scanned_at: string;
};

export type DemoReadiness = {
  mode: "demo" | "live";
  source: "prepared_authored_demo";
  photos: {
    photo_id: string;
    main_id?: string | null;
    status: "ready" | "unavailable";
    book_id: string | null;
    reason: string | null;
  }[];
};

export type LibraryBook = {
  topic?: { id: string; labels: Record<string, string> } | null;
  character_name?: string | null;
  collection?: "personal" | "prepared";
  friend_key?: string | null;
  id: string;
  main_id: string;
  supporting_id?: string;
  title: string;
  titles?: Record<string, string>;
  languages?: string[];
  has_character_audio?: boolean;
  mode: string;
  image: string;
  species?: string;
  color?: string;
  created_at?: string;
  pages_count?: number;
};

export type StorySegment = {
  id: string;
  speaker: string;
  text: string;
};

export type Page = {
  number: number;
  part: "beginning" | "problem" | "solution" | "happy_ending" | string;
  area_id: string;
  move_reason?: string;
  skill_used_by?: string[];
  segments: StorySegment[];
  illustration_prompt: string;
  pose: string;
  expression: string;
};

export type Story = {
  title: string;
  language?: string;
  main_id: string;
  supporting_id: string;
  species?: string;
  color?: string;
  pages: Page[];
};

export type WordTiming = {
  word: string;
  index: number;
  start: number;
  end: number;
};

export type Clip = {
  page: number;
  language: string;
  file: string;
  duration: number;
  words: WordTiming[];
  timing_source: string;
  alignment_coverage?: number;
  text?: string;
  spoken_text?: string;
};

export type PerformanceSegment = {
  segment_id: string;
  speaker: string;
  voice_id: string | null;
  provider: string;
  model: string | null;
  start: number | null;
  end: number | null;
  timing_source:
    "unmeasured" | "validated_pcm_concatenation" | "provider_segment_events";
  emotion: string;
  emotion_source: "editorial";
  action: string | null;
  listening_speakers: string[];
};

export type PerformanceManifest = {
  version: 1;
  book_id: string;
  language: string;
  page: number;
  audio_file: string;
  audio_sha256: string;
  story_sha256: string;
  duration: number;
  segments: PerformanceSegment[];
  visemes: unknown[];
};

export type Book = {
  world?: World;
  id: string;
  files_url: string;
  result: {
    mode: string;
    /** "partial": the child's language is readable, other languages are still being made. */
    status?: string;
    personalization?: { character_name?: string };
    main_id: string;
    supporting_id: string;
    character_file: string;
    /** Transparent figure framed like the friends' 3D art, made locally from the portrait. */
    character_cutout_file?: string | null;
    /** Page number -> transparent pose frame cut from the checked four-pose sheet (pages without one keep the portrait). */
    pose_frames?: Record<string, string> | null;
    /** First portrait step: the 2.5D painting the 3D figure was drawn from (photo -> painting -> 3D). */
    character_painted_file?: string | null;
    scene_plan_file?: string;
    supporting_character_file?: string | null;
    topic?: {
      id: string;
      labels: Record<string, string>;
      situation_id: string;
    } | null;
    animation_file: string | null;
    timing_file?: string | null;
    bonus_failures?: Record<string, string>;
    illustrations: Record<string, string>;
    provenance: string;
    scan: {
      species: string;
      color: string;
      confidence: number;
      reason?: string;
    };
    budget: { estimated_committed_usd: number; limit_usd?: number };
  };
  stories: Record<string, Story>;
  audio: { provider: string; model?: string; pages: Clip[] };
  character_audio?: { provider: string; model?: string; pages: Clip[] } | null;
  performance?: PerformanceManifest | PerformanceManifest[] | null;
  quality: Record<string, { passed: boolean; repairs: number; review: string }>;
  back_translations: Record<string, { differences: unknown[] }>;
};

export type InspectorData = {
  id: string;
  result: Book["result"];
  scan: {
    species: string;
    color: string;
    confidence: number;
    reason?: string;
    ambiguous_color?: boolean;
  };
  status: Record<string, unknown> | null;
  character_meta: Record<string, unknown> | null;
  config_used: Record<string, unknown> | null;
  prompts: Record<string, string> | null;
  audio_provenance: Record<string, unknown> | null;
  performance: unknown;
  events: {
    at?: string;
    photo?: string;
    step?: string;
    event?: string;
    duration_seconds?: number;
    [k: string]: unknown;
  }[];
  quality: Record<string, { passed: boolean; repairs: number; review: string }>;
  back_translations: Record<
    string,
    {
      source?: string;
      back_translation?: string;
      differences: unknown[];
    }
  >;
  timing_summary: Record<
    string,
    { pages: number; mean_coverage: number; total_duration_s: number }
  >;
  artifacts: { file: string; bytes: number; ext: string }[];
};

export type PhotoState = {
  id: string;
  status: string;
  step: string;
  error?: string;
  reason?: string;
};

export type Job = {
  id: string;
  status: string;
  photo_ids: string[];
  photos: PhotoState[];
  error?: string;
  summary?: {
    photos: PhotoState[];
    completed: number;
    unknown: number;
    failed: number;
  };
};

export type VoiceProviderInfo = {
  id: string;
  label: string;
  configured: boolean;
  paid: boolean;
  models: string[];
  voices: string[];
  note: string;
};
