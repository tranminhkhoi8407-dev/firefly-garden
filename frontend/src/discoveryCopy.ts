import type { FeatureId } from "./discovery";
import type { LocaleCode } from "./types";

type Item = { title: string; how: string };
type DiscoveryCopy = {
  title: string;
  note: string;
  progress: (done: number, total: number) => string;
  forChild: string;
  forAdult: string;
  tryNow: string;
  done: string;
  reset: string;
  items: Record<FeatureId, Item>;
};

const vi: DiscoveryCopy = {
  title: "Khám phá Firefly Garden",
  note: "Các tính năng bé có thể thử. Mục nào đã dùng thật sẽ tự được đánh dấu; bấm “Thử ngay” để tới đúng chỗ.",
  progress: (done, total) => `Đã thử ${done}/${total}`,
  forChild: "Cùng bé",
  forAdult: "Dành cho người lớn",
  tryNow: "Thử ngay",
  done: "Đã thử",
  reset: "Bỏ các dấu đã thử",
  items: {
    create: { title: "Tạo truyện từ ảnh bạn thú", how: "Chọn ảnh chó, mèo, thỏ, vịt hoặc rùa: app vẽ tranh 2.5D, làm bạn 3D rồi viết truyện có tên bé đặt." },
    friends: { title: "Làm quen năm bạn trong vườn", how: "Chạm một bạn ở khu vườn để nghe lời chào và mở truyện của bạn ấy." },
    listen: { title: "Nghe truyện, chữ sáng theo lời kể", how: "Trong trang đọc, bấm nút nghe; từng chữ sáng lên đúng lúc được đọc." },
    talk: { title: "Hai bạn trò chuyện", how: "Chạm vào một trong hai bạn trên sân khấu; bạn phụ có giọng riêng." },
    explore: { title: "Chạm điểm lấp lánh trong cảnh", how: "Chạm các điểm sáng trên tranh để biết thêm về cảnh và nhận tia sáng." },
    theater: { title: "Phóng to rạp phim", how: "Bấm “Phóng to rạp phim” trên khung cảnh để xem cảnh lớn hơn." },
    vocab: { title: "Vườn từ vựng", how: "Mở “Vườn từ vựng” dưới trang đọc hoặc ở cuối truyện; nghe từ và so với ngôn ngữ khác." },
    reflect: { title: "Nghĩ cùng bạn", how: "Bấm “Nghĩ cùng bạn” dưới trang đọc để trả lời một câu hỏi nhỏ về truyện." },
    language: { title: "Đọc bằng tiếng Anh, Pháp hoặc Tây Ban Nha", how: "Đổi ngôn ngữ ở góc trên; chữ và giọng kể đổi theo." },
    bedtime: { title: "Chế độ đọc trước giờ ngủ", how: "Bấm hình mặt trăng: màu dịu, giọng chậm và tự dừng nhẹ khi hết truyện." },
    finish: { title: "Đọc hết truyện, gieo hoa kỷ niệm", how: "Đọc tới trang cuối; một bông hoa nở trong khu vườn kỷ niệm ở tủ sách." },
    shelf: { title: "Tủ sách và sách yêu thích", how: "Mở tủ sách, lọc theo bạn thú và bấm trái tim để giữ sách yêu thích." },
    poses: { title: "Duyệt dáng của nhân vật", how: "Ngay bên dưới: xem các dáng máy đã cắt và tắt dáng nào bị lỗi." },
    voiceStudio: { title: "Phòng thu giọng", how: "Nghe thử và so sánh các giọng kể cho từng ngôn ngữ." },
  },
};

const en: DiscoveryCopy = {
  title: "Explore Firefly Garden",
  note: "What a child can try here. Each item ticks itself once it has really been used; “Try it” takes you to the right place.",
  progress: (done, total) => `Tried ${done}/${total}`,
  forChild: "With your child",
  forAdult: "For grown-ups",
  tryNow: "Try it",
  done: "Tried",
  reset: "Clear the ticks",
  items: {
    create: { title: "Make a story from a pet photo", how: "Pick a photo of a dog, cat, rabbit, duck or turtle: the app paints it in 2.5D, makes a 3D friend and writes a story with the name your child gives." },
    friends: { title: "Meet the five garden friends", how: "Tap a friend in the garden to hear a hello and open that friend’s story." },
    listen: { title: "Listen while the words light up", how: "In the reader, press listen; each word lights up as it is read." },
    talk: { title: "The two friends talk", how: "Tap either friend on the stage; the supporting friend has a voice of its own." },
    explore: { title: "Tap the sparkles in a scene", how: "Tap the bright spots in the picture to learn about the scene and collect a spark." },
    theater: { title: "Theater view", how: "Press “Theater view” on the scene to see it bigger." },
    vocab: { title: "Word Garden", how: "Open “Word Garden” under the page or at the end of the story; hear words and compare them with another language." },
    reflect: { title: "Think & Discover", how: "Press “Think & Discover” under the page to answer a small question about the story." },
    language: { title: "Read in English, French or Spanish", how: "Change the language at the top; text and narration follow." },
    bedtime: { title: "Bedtime reading", how: "Press the moon: soft colours, a slower voice and a gentle stop at the end." },
    finish: { title: "Finish a story, grow a memory flower", how: "Read to the last page; a flower blooms in the memory garden on the bookshelf." },
    shelf: { title: "Bookshelf and favourites", how: "Open the bookshelf, filter by animal and press the heart to keep a favourite." },
    poses: { title: "Check the character poses", how: "Just below: look at the cut-out poses and turn off a bad one." },
    voiceStudio: { title: "Voice studio", how: "Listen to and compare the narrator voices for each language." },
  },
};

const fr: DiscoveryCopy = {
  title: "Découvrir Firefly Garden",
  note: "Ce que l’enfant peut essayer. Chaque ligne se coche dès qu’elle a vraiment servi ; « Essayer » mène au bon endroit.",
  progress: (done, total) => `Essayé ${done}/${total}`,
  forChild: "Avec l’enfant",
  forAdult: "Pour les adultes",
  tryNow: "Essayer",
  done: "Essayé",
  reset: "Effacer les coches",
  items: {
    create: { title: "Créer une histoire à partir d’une photo", how: "Choisissez la photo d’un chien, chat, lapin, canard ou tortue : l’app la peint en 2.5D, crée un ami 3D et écrit une histoire avec le nom choisi par l’enfant." },
    friends: { title: "Rencontrer les cinq amis du jardin", how: "Touchez un ami dans le jardin pour entendre son bonjour et ouvrir son histoire." },
    listen: { title: "Écouter, les mots s’allument", how: "Dans le lecteur, appuyez sur écouter ; chaque mot s’allume quand il est lu." },
    talk: { title: "Les deux amis discutent", how: "Touchez l’un des amis sur la scène ; l’ami secondaire a sa propre voix." },
    explore: { title: "Toucher les étincelles de la scène", how: "Touchez les points brillants de l’image pour en savoir plus et gagner une étincelle." },
    theater: { title: "Mode cinéma", how: "Appuyez sur le bouton cinéma de la scène pour l’agrandir." },
    vocab: { title: "Jardin des mots", how: "Ouvrez le jardin des mots sous la page ou à la fin ; écoutez les mots et comparez avec une autre langue." },
    reflect: { title: "Réfléchir ensemble", how: "Sous la page, répondez à une petite question sur l’histoire." },
    language: { title: "Lire en anglais, espagnol ou vietnamien", how: "Changez la langue en haut ; le texte et la voix suivent." },
    bedtime: { title: "Lecture du coucher", how: "Appuyez sur la lune : couleurs douces, voix plus lente et arrêt en douceur à la fin." },
    finish: { title: "Finir une histoire, faire pousser une fleur", how: "Lisez jusqu’à la dernière page ; une fleur s’ouvre dans le jardin des souvenirs." },
    shelf: { title: "Bibliothèque et favoris", how: "Ouvrez la bibliothèque, filtrez par animal et touchez le cœur pour garder un favori." },
    poses: { title: "Vérifier les poses du personnage", how: "Juste en dessous : regardez les poses découpées et désactivez une pose ratée." },
    voiceStudio: { title: "Studio des voix", how: "Écoutez et comparez les voix de narration de chaque langue." },
  },
};

const es: DiscoveryCopy = {
  title: "Descubre Firefly Garden",
  note: "Lo que el niño puede probar. Cada línea se marca sola cuando se ha usado de verdad; «Probar» lleva al sitio correcto.",
  progress: (done, total) => `Probado ${done}/${total}`,
  forChild: "Con el niño",
  forAdult: "Para mayores",
  tryNow: "Probar",
  done: "Probado",
  reset: "Borrar las marcas",
  items: {
    create: { title: "Crear un cuento con la foto de una mascota", how: "Elige la foto de un perro, gato, conejo, pato o tortuga: la app la pinta en 2.5D, crea un amigo 3D y escribe un cuento con el nombre que elija el niño." },
    friends: { title: "Conocer a los cinco amigos del jardín", how: "Toca un amigo en el jardín para oír su saludo y abrir su cuento." },
    listen: { title: "Escuchar mientras se iluminan las palabras", how: "En el lector, pulsa escuchar; cada palabra se ilumina al leerse." },
    talk: { title: "Los dos amigos conversan", how: "Toca a uno de los amigos en el escenario; el amigo secundario tiene su propia voz." },
    explore: { title: "Tocar los destellos de la escena", how: "Toca los puntos brillantes del dibujo para saber más y ganar un destello." },
    theater: { title: "Modo cine", how: "Pulsa el botón de cine en la escena para verla más grande." },
    vocab: { title: "Jardín de palabras", how: "Abre el jardín de palabras bajo la página o al final; escucha las palabras y compáralas con otro idioma." },
    reflect: { title: "Pensar juntos", how: "Bajo la página, responde una pequeña pregunta sobre el cuento." },
    language: { title: "Leer en inglés, francés o vietnamita", how: "Cambia el idioma arriba; el texto y la voz cambian también." },
    bedtime: { title: "Lectura para dormir", how: "Pulsa la luna: colores suaves, voz más lenta y una pausa suave al final." },
    finish: { title: "Terminar un cuento y plantar una flor", how: "Lee hasta la última página; se abre una flor en el jardín de recuerdos." },
    shelf: { title: "Estantería y favoritos", how: "Abre la estantería, filtra por animal y pulsa el corazón para guardar un favorito." },
    poses: { title: "Revisar las poses del personaje", how: "Justo debajo: mira las poses recortadas y apaga la que esté mal." },
    voiceStudio: { title: "Estudio de voces", how: "Escucha y compara las voces de narración de cada idioma." },
  },
};

const translations: Record<LocaleCode, DiscoveryCopy> = { vi, en, "fr-FR": fr, "es-ES": es };

export function discoveryCopy(locale: string): DiscoveryCopy {
  return translations[locale as LocaleCode] || vi;
}
