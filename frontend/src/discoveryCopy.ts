import type { FeatureId } from "./discovery";
import type { LocaleCode } from "./types";

type Item = { short: string; title: string; how: string };
type DiscoveryCopy = {
  title: string;
  note: string;
  progress: (done: number, total: number) => string;
  nav: string;
  pageTitle: string;
  pageNote: string;
  openPage: string;
  navAria: (done: number, total: number) => string;
  tryNow: string;
  done: string;
  reset: string;
  items: Record<FeatureId, Item>;
};

const vi: DiscoveryCopy = {
  title: "Khám phá Firefly Garden",
  note: "Trang Khám phá trên thanh trên cùng cho bé thấy tính năng nào đã thử, tính năng nào chưa; dòng chữ nhỏ trên thẻ để người lớn đọc cùng.",
  progress: (done, total) => `Đã thử ${done}/${total}`,
  nav: "Khám phá",
  pageTitle: "Bé đã thử những gì?",
  pageNote: "Chạm vào một thẻ để thử nhé! Thẻ có ngôi sao là bé đã thử rồi.",
  openPage: "Mở trang Khám phá",
  navAria: (done, total) => `Khám phá, đã thử ${done}/${total}`,
  tryNow: "Thử ngay",
  done: "Đã thử",
  reset: "Bỏ các dấu đã thử",
  items: {
    create: { short: "Tạo truyện từ ảnh", title: "Tạo truyện từ ảnh bạn thú", how: "Chọn ảnh chó, mèo, thỏ, vịt hoặc rùa: app vẽ tranh 2.5D, làm bạn 3D rồi viết truyện có tên bé đặt." },
    friends: { short: "Làm quen bạn mới", title: "Làm quen năm bạn trong vườn", how: "Chạm một bạn ở khu vườn để nghe lời chào và mở truyện của bạn ấy." },
    listen: { short: "Nghe kể chuyện", title: "Nghe truyện, chữ sáng theo lời kể", how: "Trong trang đọc, bấm nút nghe; từng chữ sáng lên đúng lúc được đọc." },
    talk: { short: "Hai bạn trò chuyện", title: "Hai bạn trò chuyện", how: "Chạm vào một trong hai bạn trên sân khấu; bạn phụ có giọng riêng." },
    explore: { short: "Tìm điểm lấp lánh", title: "Chạm điểm lấp lánh trong cảnh", how: "Chạm các điểm sáng trên tranh để biết thêm về cảnh và nhận tia sáng." },
    theater: { short: "Rạp phim lớn", title: "Phóng to rạp phim", how: "Bấm “Phóng to rạp phim” trên khung cảnh để xem cảnh lớn hơn." },
    vocab: { short: "Vườn từ vựng", title: "Vườn từ vựng", how: "Mở “Vườn từ vựng” dưới trang đọc hoặc ở cuối truyện; nghe từ và so với ngôn ngữ khác." },
    reflect: { short: "Nghĩ cùng bạn", title: "Nghĩ cùng bạn", how: "Bấm “Nghĩ cùng bạn” dưới trang đọc để trả lời một câu hỏi nhỏ về truyện." },
    language: { short: "Đọc tiếng khác", title: "Đọc bằng tiếng Anh, Pháp hoặc Tây Ban Nha", how: "Đổi ngôn ngữ ở góc trên; chữ và giọng kể đổi theo." },
    bedtime: { short: "Đọc giờ đi ngủ", title: "Chế độ đọc trước giờ ngủ", how: "Bấm hình mặt trăng: màu dịu, giọng chậm và tự dừng nhẹ khi hết truyện." },
    finish: { short: "Gieo hoa kỷ niệm", title: "Đọc hết truyện, gieo hoa kỷ niệm", how: "Đọc tới trang cuối; một bông hoa nở trong khu vườn kỷ niệm ở tủ sách." },
    shelf: { short: "Sách yêu thích", title: "Tủ sách và sách yêu thích", how: "Mở tủ sách, lọc theo bạn thú và bấm trái tim để giữ sách yêu thích." },
  },
};

const en: DiscoveryCopy = {
  title: "Explore Firefly Garden",
  note: "The Explore page in the top bar shows the child which features they have tried and which are left; the small text on each card is for a grown-up reading along.",
  progress: (done, total) => `Tried ${done}/${total}`,
  nav: "Explore",
  pageTitle: "What have you tried?",
  pageNote: "Tap a card to try it! A card with a star is one you have tried.",
  openPage: "Open the Explore page",
  navAria: (done, total) => `Explore, tried ${done}/${total}`,
  tryNow: "Try it",
  done: "Tried",
  reset: "Clear the ticks",
  items: {
    create: { short: "Story from a photo", title: "Make a story from a pet photo", how: "Pick a photo of a dog, cat, rabbit, duck or turtle: the app paints it in 2.5D, makes a 3D friend and writes a story with the name your child gives." },
    friends: { short: "Meet a friend", title: "Meet the five garden friends", how: "Tap a friend in the garden to hear a hello and open that friend’s story." },
    listen: { short: "Listen to the story", title: "Listen while the words light up", how: "In the reader, press listen; each word lights up as it is read." },
    talk: { short: "Friends talk", title: "The two friends talk", how: "Tap either friend on the stage; the supporting friend has a voice of its own." },
    explore: { short: "Find the sparkles", title: "Tap the sparkles in a scene", how: "Tap the bright spots in the picture to learn about the scene and collect a spark." },
    theater: { short: "Big theater", title: "Theater view", how: "Press “Theater view” on the scene to see it bigger." },
    vocab: { short: "Word Garden", title: "Word Garden", how: "Open “Word Garden” under the page or at the end of the story; hear words and compare them with another language." },
    reflect: { short: "Think together", title: "Think & Discover", how: "Press “Think & Discover” under the page to answer a small question about the story." },
    language: { short: "Another language", title: "Read in English, French or Spanish", how: "Change the language at the top; text and narration follow." },
    bedtime: { short: "Bedtime story", title: "Bedtime reading", how: "Press the moon: soft colours, a slower voice and a gentle stop at the end." },
    finish: { short: "Grow a flower", title: "Finish a story, grow a memory flower", how: "Read to the last page; a flower blooms in the memory garden on the bookshelf." },
    shelf: { short: "Favourite books", title: "Bookshelf and favourites", how: "Open the bookshelf, filter by animal and press the heart to keep a favourite." },
  },
};

const fr: DiscoveryCopy = {
  title: "Découvrir Firefly Garden",
  note: "La page Découvrir, en haut, montre à l’enfant ce qu’il a déjà essayé et ce qui reste ; le petit texte de chaque carte est pour l’adulte qui lit avec lui.",
  progress: (done, total) => `Essayé ${done}/${total}`,
  nav: "Découvrir",
  pageTitle: "Qu’as-tu déjà essayé ?",
  pageNote: "Touche une carte pour essayer ! Une carte avec une étoile, tu l’as déjà essayée.",
  openPage: "Ouvrir la page Découvrir",
  navAria: (done, total) => `Découvrir, essayé ${done}/${total}`,
  tryNow: "Essayer",
  done: "Essayé",
  reset: "Effacer les coches",
  items: {
    create: { short: "Histoire d’une photo", title: "Créer une histoire à partir d’une photo", how: "Choisissez la photo d’un chien, chat, lapin, canard ou tortue : l’app la peint en 2.5D, crée un ami 3D et écrit une histoire avec le nom choisi par l’enfant." },
    friends: { short: "Rencontrer un ami", title: "Rencontrer les cinq amis du jardin", how: "Touchez un ami dans le jardin pour entendre son bonjour et ouvrir son histoire." },
    listen: { short: "Écouter l’histoire", title: "Écouter, les mots s’allument", how: "Dans le lecteur, appuyez sur écouter ; chaque mot s’allume quand il est lu." },
    talk: { short: "Les amis discutent", title: "Les deux amis discutent", how: "Touchez l’un des amis sur la scène ; l’ami secondaire a sa propre voix." },
    explore: { short: "Trouver les étincelles", title: "Toucher les étincelles de la scène", how: "Touchez les points brillants de l’image pour en savoir plus et gagner une étincelle." },
    theater: { short: "Grand cinéma", title: "Mode cinéma", how: "Appuyez sur le bouton cinéma de la scène pour l’agrandir." },
    vocab: { short: "Jardin des mots", title: "Jardin des mots", how: "Ouvrez le jardin des mots sous la page ou à la fin ; écoutez les mots et comparez avec une autre langue." },
    reflect: { short: "Réfléchir ensemble", title: "Réfléchir ensemble", how: "Sous la page, répondez à une petite question sur l’histoire." },
    language: { short: "Une autre langue", title: "Lire en anglais, espagnol ou vietnamien", how: "Changez la langue en haut ; le texte et la voix suivent." },
    bedtime: { short: "Histoire du soir", title: "Lecture du coucher", how: "Appuyez sur la lune : couleurs douces, voix plus lente et arrêt en douceur à la fin." },
    finish: { short: "Faire pousser une fleur", title: "Finir une histoire, faire pousser une fleur", how: "Lisez jusqu’à la dernière page ; une fleur s’ouvre dans le jardin des souvenirs." },
    shelf: { short: "Livres préférés", title: "Bibliothèque et favoris", how: "Ouvrez la bibliothèque, filtrez par animal et touchez le cœur pour garder un favori." },
  },
};

const es: DiscoveryCopy = {
  title: "Descubre Firefly Garden",
  note: "La página Descubrir, arriba, muestra al niño lo que ya probó y lo que falta; el texto pequeño de cada tarjeta es para el adulto que lee con él.",
  progress: (done, total) => `Probado ${done}/${total}`,
  nav: "Descubrir",
  pageTitle: "¿Qué has probado ya?",
  pageNote: "¡Toca una tarjeta para probar! Una tarjeta con estrella ya la probaste.",
  openPage: "Abrir la página Descubrir",
  navAria: (done, total) => `Descubrir, probado ${done}/${total}`,
  tryNow: "Probar",
  done: "Probado",
  reset: "Borrar las marcas",
  items: {
    create: { short: "Cuento de una foto", title: "Crear un cuento con la foto de una mascota", how: "Elige la foto de un perro, gato, conejo, pato o tortuga: la app la pinta en 2.5D, crea un amigo 3D y escribe un cuento con el nombre que elija el niño." },
    friends: { short: "Conocer a un amigo", title: "Conocer a los cinco amigos del jardín", how: "Toca un amigo en el jardín para oír su saludo y abrir su cuento." },
    listen: { short: "Escuchar el cuento", title: "Escuchar mientras se iluminan las palabras", how: "En el lector, pulsa escuchar; cada palabra se ilumina al leerse." },
    talk: { short: "Los amigos hablan", title: "Los dos amigos conversan", how: "Toca a uno de los amigos en el escenario; el amigo secundario tiene su propia voz." },
    explore: { short: "Buscar destellos", title: "Tocar los destellos de la escena", how: "Toca los puntos brillantes del dibujo para saber más y ganar un destello." },
    theater: { short: "Gran cine", title: "Modo cine", how: "Pulsa el botón de cine en la escena para verla más grande." },
    vocab: { short: "Jardín de palabras", title: "Jardín de palabras", how: "Abre el jardín de palabras bajo la página o al final; escucha las palabras y compáralas con otro idioma." },
    reflect: { short: "Pensar juntos", title: "Pensar juntos", how: "Bajo la página, responde una pequeña pregunta sobre el cuento." },
    language: { short: "Otro idioma", title: "Leer en inglés, francés o vietnamita", how: "Cambia el idioma arriba; el texto y la voz cambian también." },
    bedtime: { short: "Cuento para dormir", title: "Lectura para dormir", how: "Pulsa la luna: colores suaves, voz más lenta y una pausa suave al final." },
    finish: { short: "Plantar una flor", title: "Terminar un cuento y plantar una flor", how: "Lee hasta la última página; se abre una flor en el jardín de recuerdos." },
    shelf: { short: "Libros favoritos", title: "Estantería y favoritos", how: "Abre la estantería, filtra por animal y pulsa el corazón para guardar un favorito." },
  },
};

const translations: Record<LocaleCode, DiscoveryCopy> = { vi, en, "fr-FR": fr, "es-ES": es };

export function discoveryCopy(locale: string): DiscoveryCopy {
  return translations[locale as LocaleCode] || vi;
}
