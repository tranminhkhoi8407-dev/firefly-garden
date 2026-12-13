/**
 * Words the reason a book stopped (from the worker's structured `problem`) for the family, in the
 * screen's language: what went wrong, concretely, and whether "continue" can fix it.
 */

export type JourneyProblem = {
  code: string;
  step?: string;
  retry_helps?: boolean;
  limit_usd?: number | null;
  committed_usd?: number | null;
  language?: string;
  issues?: { code: string; page?: number; words?: number; max?: number }[];
  failed_checks?: string[];
};

type Words = {
  why: string;
  steps: Record<string, string>;
  languages: Record<string, string>;
  issue: (code: string, page: number, words?: number, max?: number) => string;
  checks: Record<string, string>;
  budget: (limit: string, used: string) => string;
  budgetHint: string;
  paused: string;
  pausedHint: string;
  story: (part: string) => string;
  storyPart: string;
  translationPart: (language: string) => string;
  storyHint: string;
  portrait: (checks: string) => string;
  portraitHint: string;
  voice: string;
  voiceHint: string;
  busy: string;
  translation: (language: string) => string;
  retryHint: string;
  other: (step: string) => string;
  readSoFar: string;
};

const vi: Words = {
  why: "Vì sao cuốn sách dừng lại",
  steps: {
    scan: "quét ảnh", appearance: "xem kỹ ảnh", character: "vẽ chân dung", outline: "lên dàn ý",
    story: "viết truyện", animation: "vẽ dãy 4 động tác", audio: "chuẩn bị giọng đọc",
    personalize: "đặt tên", illustration: "vẽ cảnh", translate: "dịch truyện",
  },
  languages: { en: "tiếng Anh", vi: "tiếng Việt", "fr-FR": "tiếng Pháp", "es-ES": "tiếng Tây Ban Nha" },
  issue: (code, page, words, max) =>
    ({
      word_limit: `Trang ${page} có ${words} từ, quá giới hạn ${max} từ mỗi trang.`,
      slogan: `Trang ${page} thiếu câu khẩu hiệu của nhân vật.`,
      slogan_repeated: `Trang ${page} lặp lại câu khẩu hiệu.`,
      banned_word: `Trang ${page} có từ không phù hợp với bé.`,
      characters: "Truyện có nhân vật không thuộc hai bạn đã chọn.",
      extra_character: `Trang ${page} có thêm nhân vật lạ.`,
      identity: "Truyện ghi sai loài hoặc màu của bạn thú.",
      skill: `Trang ${page} chưa cho thấy kỹ năng của nhân vật giúp được gì.`,
      skill_owner: `Trang ${page} để nhầm người dùng kỹ năng.`,
      move_reason: `Trang ${page} thiếu lý do vì sao hai bạn đi sang nơi mới.`,
      language: "Đoạn văn bị viết sai ngôn ngữ.",
      punctuation: `Trang ${page} có dấu câu chưa đúng.`,
      critic_rejected: "Bước duyệt nội dung chưa đồng ý với câu chuyện.",
    })[code] || (page ? `Trang ${page} chưa đạt luật “${code}”.` : `Truyện chưa đạt luật “${code}”.`),
  checks: {
    species_matches: "loài", color_matches: "màu lông", consistent_features: "đặc điểm trên mặt",
    accessories_match: "phụ kiện", style_matches: "phong cách 3D",
  },
  budget: (limit, used) =>
    `Đã chạm mức giới hạn chi phí đặt cho máy này (${limit}; sổ chi phí đã ghi ${used}).`,
  budgetHint:
    "Bấm tiếp tục lúc này sẽ không giúp được. Người lớn cần tăng FIREFLY_MAX_COST_USD khi chạy server rồi bấm tiếp tục.",
  paused: "Khóa an toàn của API trả phí đang bật.",
  pausedHint: "Người lớn chạy “python -m firefly paid on” rồi bấm tiếp tục.",
  storyPart: "phần truyện",
  translationPart: (l) => `bản dịch ${l}`,
  story: (part) => `App đã tự sửa ${part} nhiều lần nhưng vẫn chưa đạt luật viết truyện cho bé:`,
  storyHint: "Bấm tiếp tục để viết lại phần này. Chân dung đã vẽ được giữ nguyên.",
  portrait: (checks) => `Chân dung chưa giống ảnh ở: ${checks}.`,
  portraitHint: "Bấm tiếp tục để vẽ lại chân dung.",
  voice: "Dịch vụ giọng đọc miễn phí đang tạm thời từ chối.",
  voiceHint: "Chờ vài phút rồi bấm tiếp tục. Các phần đã xong được giữ lại.",
  busy: "Máy chủ AI đang bận hoặc mất kết nối.",
  translation: (language) => `Bản dịch ${language} chưa vượt qua bước kiểm tra.`,
  retryHint: "Chờ một chút rồi bấm tiếp tục. Các phần đã xong được giữ lại.",
  other: (step) => `Có lỗi ở bước ${step}.`,
  readSoFar: "Đọc phần đã xong",
};

const en: Words = {
  why: "Why the book stopped",
  steps: {
    scan: "scanning the photo", appearance: "looking at the photo", character: "drawing the portrait",
    outline: "planning the story", story: "writing the story", animation: "drawing the four poses",
    audio: "preparing the voice", personalize: "naming", illustration: "drawing a scene", translate: "translating",
  },
  languages: { en: "English", vi: "Vietnamese", "fr-FR": "French", "es-ES": "Spanish" },
  issue: (code, page, words, max) =>
    ({
      word_limit: `Page ${page} has ${words} words; the limit is ${max} per page.`,
      slogan: `Page ${page} is missing a character's slogan.`,
      slogan_repeated: `Page ${page} repeats a slogan.`,
      banned_word: `Page ${page} has a word that is not right for young children.`,
      characters: "The story uses a character other than the two friends.",
      extra_character: `Page ${page} brings in an extra character.`,
      identity: "The story gets the animal's species or colour wrong.",
      skill: `Page ${page} does not show what the friend's skill changes.`,
      skill_owner: `Page ${page} gives a skill to the wrong friend.`,
      move_reason: `Page ${page} gives no reason for moving to a new place.`,
      language: "Part of the text is in the wrong language.",
      punctuation: `Page ${page} has wrong punctuation.`,
      critic_rejected: "The content review did not accept the story.",
    })[code] || (page ? `Page ${page} breaks the “${code}” rule.` : `The story breaks the “${code}” rule.`),
  checks: {
    species_matches: "species", color_matches: "coat colour", consistent_features: "face markings",
    accessories_match: "accessories", style_matches: "3D style",
  },
  budget: (limit, used) => `The spending ceiling set on this computer was reached (${limit}; ledger at ${used}).`,
  budgetHint:
    "Continuing now will not help. An adult needs to raise FIREFLY_MAX_COST_USD when starting the server, then continue.",
  paused: "The paid-API safety lock is on.",
  pausedHint: "An adult runs “python -m firefly paid on”, then continues.",
  storyPart: "the story",
  translationPart: (l) => `the ${l} translation`,
  story: (part) => `The app repaired ${part} several times but it still breaks a children's-story rule:`,
  storyHint: "Continue to write this part again. The portrait is kept.",
  portrait: (checks) => `The portrait does not match the photo in: ${checks}.`,
  portraitHint: "Continue to draw the portrait again.",
  voice: "The free voice service is refusing requests for the moment.",
  voiceHint: "Wait a few minutes, then continue. Finished parts are kept.",
  busy: "The AI server is busy or the connection dropped.",
  translation: (language) => `The ${language} translation did not pass its checks.`,
  retryHint: "Wait a moment, then continue. Finished parts are kept.",
  other: (step) => `Something went wrong while ${step}.`,
  readSoFar: "Read what is ready",
};

const fr: Words = {
  ...en,
  why: "Pourquoi le livre s’est arrêté",
  steps: {
    scan: "l’analyse de la photo", appearance: "l’examen de la photo", character: "le portrait",
    outline: "le plan", story: "l’écriture", animation: "les quatre poses", audio: "la voix",
    personalize: "le prénom", illustration: "une scène", translate: "la traduction",
  },
  languages: { en: "anglaise", vi: "vietnamienne", "fr-FR": "française", "es-ES": "espagnole" },
  issue: (code, page, words, max) =>
    code === "word_limit"
      ? `La page ${page} a ${words} mots ; la limite est de ${max} par page.`
      : page
        ? `La page ${page} ne respecte pas la règle « ${code} ».`
        : `L’histoire ne respecte pas la règle « ${code} ».`,
  checks: {
    species_matches: "l’espèce", color_matches: "la couleur", consistent_features: "les marques du visage",
    accessories_match: "les accessoires", style_matches: "le style 3D",
  },
  budget: (limit, used) => `Le plafond de dépenses de cet ordinateur est atteint (${limit} ; registre à ${used}).`,
  budgetHint: "Continuer ne suffit pas : un adulte doit augmenter FIREFLY_MAX_COST_USD au démarrage du serveur.",
  paused: "Le verrou de sécurité de l’API payante est activé.",
  pausedHint: "Un adulte lance « python -m firefly paid on », puis continue.",
  storyPart: "l’histoire",
  translationPart: (l) => `la traduction ${l}`,
  story: (part) => `L’application a corrigé ${part} plusieurs fois, mais une règle n’est toujours pas respectée :`,
  storyHint: "Continue pour réécrire cette partie. Le portrait est conservé.",
  portrait: (checks) => `Le portrait ne ressemble pas à la photo pour : ${checks}.`,
  portraitHint: "Continue pour redessiner le portrait.",
  voice: "Le service de voix gratuit refuse les demandes pour le moment.",
  voiceHint: "Attends quelques minutes, puis continue. Les parties finies sont gardées.",
  busy: "Le serveur d’IA est occupé ou la connexion a été coupée.",
  translation: (language) => `La traduction ${language} n’a pas passé les vérifications.`,
  retryHint: "Attends un peu, puis continue. Les parties finies sont gardées.",
  other: (step) => `Un problème est survenu pendant ${step}.`,
  readSoFar: "Lire ce qui est prêt",
};

const es: Words = {
  ...en,
  why: "Por qué se detuvo el libro",
  steps: {
    scan: "el análisis de la foto", appearance: "la revisión de la foto", character: "el retrato",
    outline: "el plan", story: "la escritura", animation: "las cuatro poses", audio: "la voz",
    personalize: "el nombre", illustration: "una escena", translate: "la traducción",
  },
  languages: { en: "inglés", vi: "vietnamita", "fr-FR": "francés", "es-ES": "español" },
  issue: (code, page, words, max) =>
    code === "word_limit"
      ? `La página ${page} tiene ${words} palabras; el límite es ${max} por página.`
      : page
        ? `La página ${page} no cumple la regla «${code}».`
        : `La historia no cumple la regla «${code}».`,
  checks: {
    species_matches: "la especie", color_matches: "el color", consistent_features: "las marcas de la cara",
    accessories_match: "los accesorios", style_matches: "el estilo 3D",
  },
  budget: (limit, used) => `Se alcanzó el límite de gasto de este ordenador (${limit}; registro en ${used}).`,
  budgetHint: "Continuar ahora no ayuda: un adulto debe subir FIREFLY_MAX_COST_USD al iniciar el servidor.",
  paused: "El bloqueo de seguridad de la API de pago está activado.",
  pausedHint: "Un adulto ejecuta «python -m firefly paid on» y luego continúa.",
  storyPart: "la historia",
  translationPart: (l) => `la traducción al ${l}`,
  story: (part) => `La app corrigió ${part} varias veces, pero aún no cumple una regla del cuento:`,
  storyHint: "Continúa para escribir de nuevo esta parte. El retrato se conserva.",
  portrait: (checks) => `El retrato no se parece a la foto en: ${checks}.`,
  portraitHint: "Continúa para dibujar de nuevo el retrato.",
  voice: "El servicio de voz gratuito está rechazando peticiones por ahora.",
  voiceHint: "Espera unos minutos y continúa. Lo terminado se conserva.",
  busy: "El servidor de IA está ocupado o se cortó la conexión.",
  translation: (language) => `La traducción al ${language} no pasó las comprobaciones.`,
  retryHint: "Espera un momento y continúa. Lo terminado se conserva.",
  other: (step) => `Hubo un problema durante ${step}.`,
  readSoFar: "Leer lo que ya está listo",
};

export function problemWords(locale: string): Words {
  return locale === "en" ? en : locale === "fr-FR" ? fr : locale === "es-ES" ? es : vi;
}

/** The reason (one or more lines) and what the family can do about it. */
export function explainProblem(problem: JourneyProblem | null | undefined, locale: string) {
  const w = problemWords(locale);
  const p = problem || { code: "other" };
  const stepKey = (p.step || "").replace(/_.*$/, "");
  const step = w.steps[stepKey] || w.steps[p.step || ""] || p.step || "";
  const dollars = (value?: number | null) => (value == null ? "?" : `$${value.toFixed(2)}`);
  switch (p.code) {
    case "budget":
      return { lines: [w.budget(dollars(p.limit_usd), dollars(p.committed_usd))], hint: w.budgetHint, retry: false };
    case "paid_paused":
      return { lines: [w.paused], hint: w.pausedHint, retry: false };
    case "story_rules": {
      const part =
        p.language && p.step !== "story"
          ? w.translationPart(w.languages[p.language] || p.language)
          : w.storyPart;
      const issues = (p.issues || []).map((i) => w.issue(i.code, i.page || 0, i.words, i.max));
      return { lines: [w.story(part), ...issues], hint: w.storyHint, retry: true };
    }
    case "portrait_check":
      return {
        lines: [w.portrait((p.failed_checks || []).map((c) => w.checks[c] || c).join(", ") || "?")],
        hint: w.portraitHint,
        retry: true,
      };
    case "voice_service":
      return { lines: [w.voice], hint: w.voiceHint, retry: true };
    case "ai_busy":
      return { lines: [w.busy], hint: w.retryHint, retry: true };
    case "translation":
      return { lines: [w.translation(w.languages[p.language || ""] || p.language || "")], hint: w.retryHint, retry: true };
    default:
      return { lines: [w.other(step)], hint: w.retryHint, retry: p.retry_helps !== false };
  }
}
