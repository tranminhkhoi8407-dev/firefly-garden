export type Character = {
  id: string;
  given_name: string;
  species: string;
  role: string;
  value: string;
  locales: Record<string, { name: string; slogan: string }>;
};
export type World = {
  characters: Character[];
  areas: { id: string; locales: Record<string, { name: string }> }[];
};
export type Photo = {
  id: string;
  main_id?: string;
  species: string;
  url: string;
  show_in_picker?: boolean;
};
export type Health = {
  mode: "demo" | "live";
  openai_configured: boolean;
  admin_token_required: boolean;
};
export type DemoReadiness = {
  mode: "demo" | "live";
  source: "prepared_authored_demo";
  photos: {
    photo_id: string;
    main_id?: string;
    status: "ready" | "unavailable";
    book_id: string | null;
    reason: string | null;
  }[];
};
export type LibraryBook = {
  id: string;
  main_id: string;
  title: string;
  mode: string;
  image: string;
  species?: string;
  color?: string;
};
export type Page = {
  number: number;
  part: string;
  area_id: string;
  segments: { id: string; speaker: string; text: string }[];
  illustration_prompt: string;
  pose: string;
  expression: string;
};
export type Story = {
  title: string;
  main_id: string;
  supporting_id: string;
  pages: Page[];
};
export type Clip = {
  page: number;
  language: string;
  file: string;
  duration: number;
  words: { word: string; index: number; start: number; end: number }[];
  timing_source: string;
  alignment_coverage: number;
};
export type Book = {
  id: string;
  files_url: string;
  result: {
    mode: string;
    main_id: string;
    supporting_id: string;
    character_file: string;
    animation_file: string | null;
    timing_file?: string | null;
    bonus_failures?: Record<string, string>;
    illustrations: Record<string, string>;
    provenance: string;
    scan: { species: string; color: string; confidence: number };
    budget: { estimated_committed_usd: number };
  };
  stories: Record<string, Story>;
  audio: { provider: string; pages: Clip[] };
  character_audio?: { provider: string; pages: Clip[] } | null;
  quality: Record<string, { passed: boolean; repairs: number; review: string }>;
  back_translations: Record<string, { differences: unknown[] }>;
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
