import type { LocaleCode } from "./types";

const vi = {
  shelf: "Tủ sách",
  mine: "Truyện của bé",
  prepared: "Thư viện",
  xpLevel: (level: number) => `Cấp ${level}`,
  xpProgress: "Tiến độ đến cấp tiếp theo",
  firstBook: "Tạo cuốn truyện đầu tiên",
  firstBookNote: "Chọn ảnh để bạn thú của bé có một chuyến phiêu lưu riêng.",
  choosePhoto: "Chọn ảnh bạn thú",
  hearGuide: "Nghe Đom Đóm",
  stopGuide: "Dừng lời chào",
  replayGuide: "Nghe lại",
  guideLine: "Chạm vào một bạn thú để làm quen nhé!",
  guidancePreference: "Phát lời hướng dẫn tự động",
  listenHint: "Bấm vào đây để nghe bạn kể.",
  settings: "Cài đặt",
  sound: "Âm thanh",
  profile: "Hồ sơ của bé",
  adults: "Khám phá & thiết lập",
  readNow: "Đọc ngay",
  readOn: "Đọc tiếp",
  toShelf: "Về tủ sách",
  cover: "Bìa truyện",
  allLanguages: "Xem các ngôn ngữ",
  compare: "Xem thêm bằng",
  sameLanguage: "Chỉ một ngôn ngữ",
  hearInStory: "Nghe trong truyện",
  hearPage: "Nghe trang có từ này",
  stopAudio: "Dừng nghe",
  meetAgain: "Gặp lại hai bạn",
  noWords: "Bé có thể gặp lại hai bạn và xem câu nói của các bạn ở bên dưới.",
  audioUnavailable: "Đoạn âm thanh chưa phát được. Bé thử lại nhé.",
  posesTitle: "Dáng của nhân vật trong cuốn này",
  posesNote: "Máy tự cắt các dáng này từ một tấm ảnh AI vẽ, nên đôi khi bị thiếu chân, thủng hoặc dính vệt lạ. Dáng nào lỗi thì tắt đi, trang đó sẽ dùng ảnh nhân vật thường.",
  posesNoBook: "Mở một cuốn truyện rồi vào đây để xem các dáng của nhân vật.",
  posesNone: "Cuốn này không có dáng riêng; các trang dùng ảnh nhân vật thường.",
  posePage: (page: number) => `Trang ${page}`,
  poseOn: "Đang dùng",
  poseOff: "Đã tắt",
  poseUseAria: (page: number) => `Dùng dáng này ở trang ${page}`,
  poseSkipped: "Máy đã bỏ qua",
  poseReason: (reason: string) =>
    reason === "more than one separate shape"
      ? "có thêm một hình khác"
      : reason === "figure touches the panel border"
        ? "chạm mép ảnh"
        : reason.startsWith("figure area")
          ? "kích thước không hợp"
          : reason,
};

type Copy = typeof vi;
const en: Copy = {
  shelf: "Bookshelf",
  mine: "My stories",
  prepared: "Library",
  xpLevel: (level) => `Level ${level}`,
  xpProgress: "Progress to the next level",
  firstBook: "Make your first story",
  firstBookNote:
    "Choose a photo to send your animal friend on a new adventure.",
  choosePhoto: "Choose an animal photo",
  hearGuide: "Hear Firefly",
  stopGuide: "Stop greeting",
  replayGuide: "Hear again",
  guideLine: "Tap an animal friend to meet them!",
  guidancePreference: "Play spoken tips automatically",
  listenHint: "Tap here to hear the story.",
  settings: "Settings",
  sound: "Sound",
  profile: "Child profile",
  adults: "Explore & setup",
  readNow: "Read now",
  readOn: "Keep reading",
  toShelf: "Go to my shelf",
  cover: "Book cover",
  allLanguages: "See the languages",
  compare: "Also show in",
  sameLanguage: "One language",
  hearInStory: "Hear it in the story",
  hearPage: "Listen to this page",
  stopAudio: "Stop listening",
  meetAgain: "Meet the two friends again",
  noWords: "See what the two friends say below.",
  audioUnavailable: "The audio could not play. Try again.",
  posesTitle: "Character poses in this book",
  posesNote: "These poses are cut automatically from one AI-drawn sheet, so one may miss a leg, have a hole or carry a stray mark. Turn off a bad one; that page then shows the usual character picture.",
  posesNoBook: "Open a book, then come here to see its character poses.",
  posesNone: "This book has no poses of its own; its pages show the usual character picture.",
  posePage: (page: number) => `Page ${page}`,
  poseOn: "In use",
  poseOff: "Turned off",
  poseUseAria: (page: number) => `Use this pose on page ${page}`,
  poseSkipped: "Skipped by the cutter",
  poseReason: (reason: string) =>
    reason === "more than one separate shape"
      ? "a second shape in the picture"
      : reason === "figure touches the panel border"
        ? "touches the picture edge"
        : reason.startsWith("figure area")
          ? "unsuitable size"
          : reason,
};
const fr: Copy = {
  shelf: "Bibliothèque",
  mine: "Mes histoires",
  prepared: "Bibliothèque",
  xpLevel: (level) => `Niveau ${level}`,
  xpProgress: "Progression vers le niveau suivant",
  firstBook: "Crée ta première histoire",
  firstBookNote:
    "Choisis une photo pour faire vivre une aventure à ton ami animal.",
  choosePhoto: "Choisir une photo d’animal",
  hearGuide: "Écouter Luciole",
  stopGuide: "Arrêter l’accueil",
  replayGuide: "Réécouter",
  guideLine: "Touche un ami animal pour faire sa connaissance !",
  guidancePreference: "Lire les conseils automatiquement",
  listenHint: "Appuie ici pour écouter l’histoire.",
  settings: "Paramètres",
  sound: "Son",
  profile: "Profil de l’enfant",
  adults: "Découvrir & régler",
  readNow: "Lire maintenant",
  readOn: "Continuer l’histoire",
  toShelf: "Voir ma bibliothèque",
  cover: "Couverture",
  allLanguages: "Voir les langues",
  compare: "Afficher aussi en",
  sameLanguage: "Une seule langue",
  hearInStory: "Écouter dans l’histoire",
  hearPage: "Écouter cette page",
  stopAudio: "Arrêter l’écoute",
  meetAgain: "Retrouver les deux amis",
  noWords: "Retrouve les phrases des deux amis ci-dessous.",
  audioUnavailable: "L’audio ne s’est pas lancé. Réessaie.",
  posesTitle: "Poses du personnage dans ce livre",
  posesNote: "Ces poses sont découpées automatiquement dans une planche dessinée par l’IA : il peut manquer une patte, rester un trou ou une tache. Désactivez une pose ratée ; la page montrera l’image habituelle du personnage.",
  posesNoBook: "Ouvrez un livre, puis revenez ici pour voir les poses du personnage.",
  posesNone: "Ce livre n’a pas de poses propres ; ses pages montrent l’image habituelle du personnage.",
  posePage: (page: number) => `Page ${page}`,
  poseOn: "Utilisée",
  poseOff: "Désactivée",
  poseUseAria: (page: number) => `Utiliser cette pose à la page ${page}`,
  poseSkipped: "Écartée au découpage",
  poseReason: (reason: string) =>
    reason === "more than one separate shape"
      ? "une deuxième forme dans l’image"
      : reason === "figure touches the panel border"
        ? "touche le bord de l’image"
        : reason.startsWith("figure area")
          ? "taille inadaptée"
          : reason,
};
const es: Copy = {
  shelf: "Estantería",
  mine: "Mis cuentos",
  prepared: "Biblioteca",
  xpLevel: (level) => `Nivel ${level}`,
  xpProgress: "Progreso al siguiente nivel",
  firstBook: "Crea tu primer cuento",
  firstBookNote: "Elige una foto para que tu amigo animal viva una aventura.",
  choosePhoto: "Elegir una foto de un animal",
  hearGuide: "Escuchar a Luciérnaga",
  stopGuide: "Parar el saludo",
  replayGuide: "Escuchar de nuevo",
  guideLine: "¡Toca un amigo animal para conocerlo!",
  guidancePreference: "Reproducir consejos de voz automáticamente",
  listenHint: "Toca aquí para escuchar el cuento.",
  settings: "Ajustes",
  sound: "Sonido",
  profile: "Perfil del peque",
  adults: "Explorar y ajustar",
  readNow: "Leer ahora",
  readOn: "Seguir leyendo",
  toShelf: "Ir a mi estantería",
  cover: "Portada",
  allLanguages: "Ver los idiomas",
  compare: "Mostrar también en",
  sameLanguage: "Un solo idioma",
  hearInStory: "Oírlo en el cuento",
  hearPage: "Escuchar esta página",
  stopAudio: "Parar",
  meetAgain: "Vuelve a ver a los dos amigos",
  noWords: "Puedes ver lo que dicen los dos amigos abajo.",
  audioUnavailable: "El audio no se ha podido reproducir. Inténtalo de nuevo.",
  posesTitle: "Poses del personaje en este libro",
  posesNote: "Estas poses se recortan automáticamente de una lámina dibujada por la IA, así que a alguna le puede faltar una pata o quedarle un hueco o una mancha. Apaga la que esté mal; esa página mostrará la imagen habitual del personaje.",
  posesNoBook: "Abre un libro y vuelve aquí para ver las poses del personaje.",
  posesNone: "Este libro no tiene poses propias; sus páginas muestran la imagen habitual del personaje.",
  posePage: (page: number) => `Página ${page}`,
  poseOn: "En uso",
  poseOff: "Apagada",
  poseUseAria: (page: number) => `Usar esta pose en la página ${page}`,
  poseSkipped: "Descartada al recortar",
  poseReason: (reason: string) =>
    reason === "more than one separate shape"
      ? "una segunda figura en la imagen"
      : reason === "figure touches the panel border"
        ? "toca el borde de la imagen"
        : reason.startsWith("figure area")
          ? "tamaño inadecuado"
          : reason,
};

const translations: Record<LocaleCode, Copy> = {
  vi,
  en,
  "fr-FR": fr,
  "es-ES": es,
};
export function storybookCopy(locale: string): Copy {
  return translations[locale as LocaleCode] || vi;
}
