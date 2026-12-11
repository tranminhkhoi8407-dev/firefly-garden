import type { Book, LocaleCode, Page } from "./types";
import { presentationFor } from "./presentation";

export type HotspotDef = {
  id: string;
  xPercent: number;
  yPercent: number;
  labels: Record<string, { title: string; detail: string }>;
};

export const BOBO_PAGE_HOTSPOTS: Record<number, HotspotDef[]> = {
  4: [
    {
      id: "ribbon",
      xPercent: 84,
      yPercent: 52,
      labels: {
        vi: {
          title: "Dải ruy băng san hô",
          detail: "Nằm trên phiến đá bên kia dòng suối nông, hơi xa tầm với.",
        },
        en: {
          title: "Coral ribbon",
          detail: "Resting on a smooth stone across the shallow brook, just out of reach.",
        },
        "fr-FR": {
          title: "Ruban corail",
          detail: "Posé sur une pierre de l’autre côté du petit ruisseau.",
        },
        "es-ES": {
          title: "Cinta coral",
          detail: "Sobre una piedra al otro lado del arroyo, un poco lejos.",
        },
      },
    },
    {
      id: "bell",
      xPercent: 68,
      yPercent: 80,
      labels: {
        vi: {
          title: "Chiếc chuông nhỏ",
          detail: "Chiếc chuông vàng Pip mang theo để treo cùng dải ruy băng.",
        },
        en: {
          title: "Tiny golden bell",
          detail: "Squirrel Pip brought this tiny bell to hang from the ribbon.",
        },
        "fr-FR": {
          title: "Petite clochette",
          detail: "Apportée par Écureuil Pip pour être accrochée au ruban.",
        },
        "es-ES": {
          title: "Campanita dorada",
          detail: "Ardilla Pip la trajo para colgarla de la cinta.",
        },
      },
    },
    {
      id: "bobo",
      xPercent: 31,
      yPercent: 58,
      labels: {
        vi: {
          title: "Chó Bobo",
          detail: "Bobo đang lắng nghe và suy nghĩ một kế hoạch nhẹ nhàng cùng Pip.",
        },
        en: {
          title: "Dog Bobo",
          detail: "Bobo listens carefully and thinks of a gentle plan with Pip.",
        },
        "fr-FR": {
          title: "Chien Bobo",
          detail: "Bobo réfléchit calmement à un plan avec Pip.",
        },
        "es-ES": {
          title: "Perrito Bobo",
          detail: "Bobo piensa con calma un plan amable junto a Pip.",
        },
      },
    },
  ],
  6: [
    {
      id: "knot",
      xPercent: 58,
      yPercent: 68,
      labels: {
        vi: {
          title: "Nút thắt dây leo",
          detail: "Sóc Pip khéo léo thắt một vòng dây leo chắc chắn quanh ruy băng và chuông.",
        },
        en: {
          title: "Vine loop knot",
          detail: "Squirrel Pip ties a secure loop with the fallen vine so nothing slips away.",
        },
        "fr-FR": {
          title: "Nœud de liane",
          detail: "Écureuil Pip attache solidement le ruban et la clochette.",
        },
        "es-ES": {
          title: "Nudo de liana",
          detail: "Ardilla Pip ata un lazo seguro alrededor de la cinta y la campanita.",
        },
      },
    },
    {
      id: "bobo-support",
      xPercent: 28,
      yPercent: 52,
      labels: {
        vi: {
          title: "Bobo cổ vũ bạn",
          detail: "Bobo chăm chú dõi theo, sẵn sàng giúp đỡ người bạn nhỏ.",
        },
        en: {
          title: "Bobo cheering on",
          detail: "Bobo watches kindly and stays close to help Squirrel Pip.",
        },
        "fr-FR": {
          title: "Bobo encourage Pip",
          detail: "Bobo regarde attentivement et soutient son ami.",
        },
        "es-ES": {
          title: "Bobo anima a Pip",
          detail: "Bobo observa atento para apoyar a su amigo.",
        },
      },
    },
  ],
};

export function getHotspotsForPage(
  book: Book,
  pageNumber: number,
  mode: SceneMode,
): HotspotDef[] {
  if (mode === "bobo-full" && BOBO_PAGE_HOTSPOTS[pageNumber]) {
    return BOBO_PAGE_HOTSPOTS[pageNumber];
  }
  const mainId = book.result.main_id;
  const partHotspots: Record<number, HotspotDef[]> = {
    1: [
      {
        id: `lantern-${mainId}-1`,
        xPercent: 18,
        yPercent: 25,
        labels: {
          vi: { title: "Ánh đom đóm buổi sớm", detail: "Một đốm sáng nhỏ dẫn lối cho hai người bạn bắt đầu hành trình." },
          en: { title: "Morning firefly glow", detail: "A tiny lantern spark lights the meadow for both friends." },
          "fr-FR": { title: "Lueur du matin", detail: "Une petite luciole éclaire le début du voyage." },
          "es-ES": { title: "Brillo de luciérnaga", detail: "Una pequeña chispa ilumina el inicio de la aventura." },
        },
      },
    ],
    2: [
      {
        id: `leaf-clue-${mainId}-2`,
        xPercent: 84,
        yPercent: 32,
        labels: {
          vi: { title: "Tán lá khu vườn", detail: "Dưới những chiếc lá xanh mát có thể giấu một bí mật nho nhỏ!" },
          en: { title: "Garden fern", detail: "Cool forest leaves sway gently as the friends look around." },
          "fr-FR": { title: "Fougère du jardin", detail: "Sous les feuilles vertes se cache parfois une jolie surprise." },
          "es-ES": { title: "Helecho del jardín", detail: "Las hojas verdes esconden pistas suaves para explorar." },
        },
      },
    ],
    3: [
      {
        id: `brook-stone-${mainId}-3`,
        xPercent: 16,
        yPercent: 78,
        labels: {
          vi: { title: "Phiến đá rêu xanh", detail: "Những hòn đá mát rượi ven lối đi giúp hai bạn đứng vững." },
          en: { title: "Mossy stepping stone", detail: "Smooth woodland stones along the gentle garden trail." },
          "fr-FR": { title: "Pierre moussue", detail: "Des pierres douces le long du sentier du jardin." },
          "es-ES": { title: "Piedra con musgo", detail: "Piedras suaves para caminar junto al arroyo." },
        },
      },
    ],
    4: [
      {
        id: `mystery-spark-${mainId}-4`,
        xPercent: 85,
        yPercent: 28,
        labels: {
          vi: { title: "Dấu hỏi lấp lánh", detail: "Một thử thách nhỏ vừa xuất hiện — hai bạn cùng nghĩ cách nhé!" },
          en: { title: "Curious sparkle", detail: "A small puzzle appears — good thing two friends are better than one!" },
          "fr-FR": { title: "Étincelle curieuse", detail: "Un petit défi apparaît — à deux, c'est toujours plus facile !" },
          "es-ES": { title: "Chispa curiosa", detail: "Aparece un pequeño reto — ¡juntos será más fácil!" },
        },
      },
    ],
    5: [
      {
        id: `heart-bloom-${mainId}-5`,
        xPercent: 50,
        yPercent: 24,
        labels: {
          vi: { title: "Ý tưởng dịu dàng", detail: "Hai người bạn đang lắng nghe nhau để tìm ra cách thật khéo." },
          en: { title: "Shared idea", detail: "Listening to each other sparks a gentle new plan." },
          "fr-FR": { title: "Idée partagée", detail: "S'écouter fait naître une merveilleuse idée." },
          "es-ES": { title: "Idea compartida", detail: "Escucharse con cariño trae una idea brillante." },
        },
      },
    ],
    6: [
      {
        id: `teamwork-glow-${mainId}-6`,
        xPercent: 82,
        yPercent: 72,
        labels: {
          vi: { title: "Sức mạnh đồng đội", detail: "Mỗi bạn góp một tay, việc khó bỗng hóa nhẹ nhàng!" },
          en: { title: "Teamwork charm", detail: "Each friend adds their gift and things click into place!" },
          "fr-FR": { title: "Esprit d'équipe", detail: "Chaque ami apporte son talent et tout devient possible !" },
          "es-ES": { title: "Trabajo en equipo", detail: "Cada amigo aporta su don y todo encaja genial." },
        },
      },
    ],
    7: [
      {
        id: `cheer-spark-${mainId}-7`,
        xPercent: 18,
        yPercent: 28,
        labels: {
          vi: { title: "Ánh sáng niềm vui", detail: "Khu vườn reo vui khi hai bạn nhỏ làm được rồi!" },
          en: { title: "Joyful glow", detail: "Fireflies dance brighter as the friends succeed together!" },
          "fr-FR": { title: "Éclat de joie", detail: "Les lucioles brillent plus fort pour fêter leur réussite !" },
          "es-ES": { title: "Brillo alegre", detail: "¡Las luciérnagas brillan más fuerte para celebrar!" },
        },
      },
    ],
    8: [
      {
        id: `memory-petal-${mainId}-8`,
        xPercent: 50,
        yPercent: 22,
        labels: {
          vi: { title: "Bông hoa kỷ niệm", detail: "Cuốn sách sắp khép lại, một bông hoa mới sắp nở vì bé!" },
          en: { title: "Memory blossom", detail: "Every shared adventure plants a flower in your Memory Garden!" },
          "fr-FR": { title: "Fleur souvenir", detail: "Chaque aventure partagée fait éclore une jolie fleur !" },
          "es-ES": { title: "Flor de recuerdo", detail: "¡Cada aventura compartida planta una flor mágica!" },
        },
      },
    ],
  };
  return partHotspots[pageNumber] || [];
}

export type SceneDialoguePair = {
  mainFirst: { mainLine: string; pipReply: string };
  pipFirst: { pipLine: string; mainReply: string };
};

const INTERACTION_COPY: Record<
  LocaleCode,
  Record<
    string,
    {
      greeting: [string, string];
      problem: [string, string];
      solution: [string, string];
      ending: [string, string];
    }
  >
> = {
  vi: {
    mimi: {
      greeting: [
        "Pip ơi, hôm nay nắng đẹp quá! Mình nhảy qua bụi hoa tìm điều mới nhé?",
        "Đi thôi Mimi! Mình chạy theo ngay bên cạnh bạn đây!",
      ],
      problem: [
        "Ôi, chỗ kia hơi cao quá! Nhưng mình không sợ đâu — mình thử bật nhảy nhé?",
        "Cẩn thận nhé Mimi! Để mình giữ thăng bằng và cổ vũ cho bạn!",
      ],
      solution: [
        "Hô! Mình nhảy tới rồi nè Pip! Giờ mình đưa xuống nhẹ nhàng nha!",
        "Tuyệt quá Mimi ơi! Cú nhảy dũng cảm của bạn đỉnh thật đấy!",
      ],
      ending: [
        "Làm cùng bạn vui gấp đôi luôn ấy Pip!",
        "Chuẩn luôn Mimi! Ngày mai mình lại đi khám phá tiếp nhé!",
      ],
    },
    nori: {
      greeting: [
        "Suỵt Pip ơi, bạn có thấy vệt sáng lấp lánh dưới tán lá kia không?",
        "Đâu đâu Nori? Đôi mắt tinh tường của bạn phát hiện ra gì thế?",
      ],
      problem: [
        "Để mình quan sát thật kỹ từng dấu nhỏ xem món đồ trốn ở đâu nào…",
        "Mình nghiêng tai nghe phụ bạn nhé, hai đứa mình tìm kiểu gì cũng ra!",
      ],
      solution: [
        "A! Tìm thấy rồi Pip ơi! Nó nằm ngay sau phiến đá rêu này nè!",
        "Hay quá Nori ơi! Nhờ bạn nhìn kỹ mà tụi mình thấy ngay!",
      ],
      ending: [
        "Khu vườn có biết bao điều kỳ diệu khi mình chịu khó nhìn kỹ!",
        "Đúng rồi Nori! Cảm ơn nhà thám hiểm mèo dễ thương nhé!",
      ],
    },
    bobo: {
      greeting: [
        "Chào Pip buổi sáng! Tay bạn ôm nhiều đồ thế, để mình phụ một chút nhé?",
        "Ôi cảm ơn Bobo tốt bụng! Có bạn đi cùng thật ấm áp!",
      ],
      problem: [
        "Đừng lo Pip nhé! Hãy hít thở thật chậm, mình cùng nghĩ cách nhẹ nhàng nào.",
        "Nghe Bobo nói mình bình tĩnh hẳn! Tụi mình thử kiểm tra dây leo xem sao.",
      ],
      solution: [
        "Mình giữ chắc đầu dây đây, Pip khéo tay thắt vòng thật êm nhé!",
        "Xong ngay đây Bobo! Nhờ bạn giữ vững mà nút thắt tròn xoe luôn!",
      ],
      ending: [
        "Thấy bạn mỉm cười là mình vui nhất khu vườn rồi, Pip ạ!",
        "Cảm ơn người bạn tử tế nhất quả đất — Bobo muôn năm!",
      ],
    },
    lulu: {
      greeting: [
        "Cạp cạp Pip ơi! Bạn xem mấy chiếc lá vàng rụng này có xếp thành đồ chơi được không?",
        "Ý tưởng lạ quá Lulu! Cho mình góp thêm mấy cọng cỏ mềm nhé!",
      ],
      problem: [
        "Khoan đã! Nếu cách cũ chưa được, mình thử ghép lá theo kiểu mới xem sao!",
        "Mình tin tay nghề sáng tạo của Lulu! Làm thế nào chỉ mình với!",
      ],
      solution: [
        "Ta-da! Ghép thế này là vừa khít luôn nè Pip ơi!",
        "Ôi khéo thật đấy Lulu! Biến lá rụng thành phép màu luôn rồi!",
      ],
      ending: [
        "Sáng tạo cùng bạn làm trái tim mình rộn ràng quá đi!",
        "Học thêm được bao nhiêu trò hay từ Lulu rồi nè!",
      ],
    },
    tilo: {
      greeting: [
        "Chào buổi sáng Pip nhanh nhẹn! Hôm nay mình cứ đi từng bước thật chắc nhé.",
        "Mình đi chậm lại theo nhịp với Tilo cho vui nha!",
      ],
      problem: [
        "Đường hơi trơn một chút, nhưng mình nhớ rõ từng phiến đá khô ráo đấy.",
        "May có trí nhớ siêu đỉnh của Tilo! Bạn dẫn đường cho mình theo với!",
      ],
      solution: [
        "Một bước… hai bước… cứ kiên trì là hai bạn mình qua được ngay!",
        "Tới bờ bên kia an toàn rồi! Tilo kiên trì số một luôn!",
      ],
      ending: [
        "Không cần vội vàng, chỉ cần không bỏ cuộc cùng nhau thôi Pip nhỉ.",
        "Đúng quá Tilo ơi! Từng bước nhỏ đưa tụi mình tới đích rồi!",
      ],
    },
  },
  en: {
    mimi: {
      greeting: [
        "Hi Pip! What a bright morning — shall we hop over the clover to explore?",
        "Let's go, Mimi! I'll scamper right beside you!",
      ],
      problem: [
        "Whoa, that branch is high! Let's be brave — shall I try a soft high hop?",
        "Be steady, Mimi! I'm right here cheering you on!",
      ],
      solution: [
        "Hooray, I reached it, Pip! Catching it gently now!",
        "Amazing jump, Mimi! Your courage saved the day!",
      ],
      ending: [
        "Everything feels twice as fun when we try together, Pip!",
        "You said it, Mimi! Ready for tomorrow's adventure!",
      ],
    },
    nori: {
      greeting: [
        "Psst, Pip! Did you spot that tiny shimmer under the fern leaf?",
        "Where, Nori? What did your sharp kitty eyes find?",
      ],
      problem: [
        "Let's look super closely at every tiny clue along the path…",
        "I'll keep watch with you, Nori — two pairs of eyes never miss!",
      ],
      solution: [
        "Aha! Found it, Pip! Tucked right behind the mossy stone!",
        "Brilliant spotting, Nori! Curiosity pays off!",
      ],
      ending: [
        "The garden hides wonders everywhere when you look closely!",
        "Thanks for sharing your discoveries, Nori!",
      ],
    },
    bobo: {
      greeting: [
        "Morning, Pip! Your paws look full — may I help carry something?",
        "Oh, thank you, kind Bobo! Everything feels easier with you!",
      ],
      problem: [
        "Don't worry, Pip! Let's listen calmly and think of a gentle plan.",
        "You always help me feel steady, Bobo. Let's check this vine!",
      ],
      solution: [
        "I'll hold the ribbon steady while your nimble paws tie the loop!",
        "Got it snug and safe, Bobo! What a great team we make!",
      ],
      ending: [
        "Seeing my friend smile makes the whole garden glow, Pip!",
        "Best helpful buddy ever — thank you, Bobo!",
      ],
    },
    lulu: {
      greeting: [
        "Quack, Pip! Look at these fallen leaves — bet we can craft something neat!",
        "Ooh, clever idea, Lulu! Let me gather soft stems for you!",
      ],
      problem: [
        "Hmm, let's twist and join two golden leaves in a brand-new way!",
        "I love your creative sparks, Lulu! Show me how!",
      ],
      solution: [
        "Ta-da! Folding them like this fits like magic, Pip!",
        "Whoa, Lulu! You turned fallen leaves into pure magic!",
      ],
      ending: [
        "Making new ideas with a friend is the best feeling ever!",
        "Every adventure with Lulu feels like an art studio!",
      ],
    },
    tilo: {
      greeting: [
        "Good morning, nimble Pip! Let's take the cozy, steady path today.",
        "I'll match your calm pace, Tilo — it's nicer together!",
      ],
      problem: [
        "The brook looks tricky, yet I remember every dry stone step by step.",
        "Thank goodness for your steady memory, Tilo! Lead the way!",
      ],
      solution: [
        "One calm step… then another… patience gets us right across!",
        "We made it safely, Tilo! Step by step really works!",
      ],
      ending: [
        "No rush at all when two friends stick together, Pip.",
        "So true, Tilo! Little steps carry us so far!",
      ],
    },
  },
  "fr-FR": {
    mimi: {
      greeting: [
        "Coucou Pip ! Prêt pour sauter parmi les trèfles avec moi ?",
        "Oui Mimi ! Je cours juste à côté de toi !",
      ],
      problem: [
        "C'est haut là-haut… On essaye un petit saut courageux ensemble ?",
        "Je suis juste là pour t'encourager, Mimi !",
      ],
      solution: [
        "Hourra, je l'ai attrapé tout doucement, Pip !",
        "Bravo Mimi ! Quel saut magnifique et courageux !",
      ],
      ending: [
        "Tout est plus joyeux quand on partage l'aventure, Pip !",
        "C'est vrai Mimi ! À demain pour d'autres découvertes !",
      ],
    },
    nori: {
      greeting: [
        "Chut Pip, tu vois cette petite lueur sous la feuille ?",
        "Où ça, Nori ? Qu'as-tu repéré ?",
      ],
      problem: [
        "Observons bien chaque petit indice sur le sentier…",
        "À deux, on va trouver tout de suite, Nori !",
      ],
      solution: [
        "Eurêka Pip ! C'était caché juste derrière la mousse !",
        "Quel œil de lynx, Nori ! Bravo !",
      ],
      ending: [
        "Le jardin regorge de merveilles quand on prend le temps de regarder.",
        "Merci pour cette belle exploration, Nori !",
      ],
    },
    bobo: {
      greeting: [
        "Bonjour Pip ! Veux-tu que je t'aide à porter cette clochette ?",
        "Merci gentil Bobo ! C'est si doux d'être ensemble !",
      ],
      problem: [
        "Ne t'inquiète pas, Pip. Réfléchissons calmement à une idée douce.",
        "Avec toi, Bobo, je retrouve tout de suite le sourire !",
      ],
      solution: [
        "Je tiens bien pendant que tu attaches la jolie liane, Pip !",
        "C'est solidement noué, Bobo ! Quelle belle équipe !",
      ],
      ending: [
        "Voir mon ami heureux illumine tout le jardin !",
        "Merci pour ta gentillesse, cher Bobo !",
      ],
    },
    lulu: {
      greeting: [
        "Coin-coin Pip ! Et si on fabriquait quelque chose avec ces feuilles ?",
        "Super idée Lulu ! Je t'apporte des brins tout souples !",
      ],
      problem: [
        "Essayons d'assembler deux feuilles autrement !",
        "Montre-moi ton secret créatif, Lulu !",
      ],
      solution: [
        "Et voilà Pip ! Ça s'emboîte à merveille !",
        "Tu es une vraie magicienne, Lulu !",
      ],
      ending: [
        "Créer ensemble rend chaque journée magique !",
        "Toujours pleine d'idées brillantes, Lulu !",
      ],
    },
    tilo: {
      greeting: [
        "Bonjour Pip ! Allons-y doucement, un pas après l'autre.",
        "Je marche tranquillement avec toi, Tilo !",
      ],
      problem: [
        "Je me souviens du chemin bien sec pierre par pierre.",
        "Merci pour ta patience, Tilo ! Guide-nous !",
      ],
      solution: [
        "Un pas calme… puis encore un… nous y arrivons ensemble !",
        "Bravo Tilo ! La persévérance réussit toujours !",
      ],
      ending: [
        "Inutile de courir quand on avance ensemble.",
        "Bien dit, Tilo !",
      ],
    },
  },
  "es-ES": {
    mimi: {
      greeting: [
        "¡Hola Pip! ¿Saltamos juntos entre las flores hoy?",
        "¡Vamos, Mimi! ¡Aquí voy corriendo contigo!",
      ],
      problem: [
        "¡Uy, qué alto está! ¿Lo intentamos con un saltito valiente?",
        "¡Yo te animo desde aquí abajo, Mimi!",
      ],
      solution: [
        "¡Sí, lo alcancé suavecito, Pip!",
        "¡Qué salto tan increíble, Mimi!",
      ],
      ending: [
        "¡Todo es el doble de divertido juntos, Pip!",
        "¡Claro que sí, Mimi!",
      ],
    },
    nori: {
      greeting: [
        "¡Mira Pip! ¿Ves ese destello detrás de la hoja verde?",
        "¿Dónde, Nori? ¿Qué encontraste?",
      ],
      problem: [
        "Observemos cada pista pequeña con mucha calma…",
        "¡Dos pares de ojos encuentran todo, Nori!",
      ],
      solution: [
        "¡Aquí está, Pip! Estaba detrás de la piedra con musgo.",
        "¡Qué vista tan lista tienes, Nori!",
      ],
      ending: [
        "¡El jardín guarda maravillas si miramos con cariño!",
        "¡Gracias por compartirlo, Nori!",
      ],
    },
    bobo: {
      greeting: [
        "¡Buenos días, Pip! ¿Te ayudo a llevar esa campanita?",
        "¡Gracias, Bobo amable! Qué alegría andar juntos.",
      ],
      problem: [
        "No te preocupes, Pip. Pensemos juntos un plan tranquilo.",
        "Contigo me siento mucho mejor, Bobo.",
      ],
      solution: [
        "¡Yo sostengo firme mientras atas el lazo, Pip!",
        "¡Listo y seguro, Bobo! ¡Somos un gran equipo!",
      ],
      ending: [
        "¡Ver feliz a mi amigo ilumina todo el jardín!",
        "¡Eres el mejor amigo, Bobo!",
      ],
    },
    lulu: {
      greeting: [
        "¡Cuac, Pip! ¿Creamos algo bonito con estas hojas doradas?",
        "¡Genial, Lulu! Yo busco ramitas suaves.",
      ],
      problem: [
        "¡Probemos unir dos hojas de una forma nueva!",
        "¡Enséñame tu idea creativa, Lulu!",
      ],
      solution: [
        "¡Tachán, Pip! Encaja justo como magia.",
        "¡Qué inventora tan brillante eres, Lulu!",
      ],
      ending: [
        "¡Inventar juntos es lo mejor del día!",
        "¡Siempre tienes ideas mágicas, Lulu!",
      ],
    },
    tilo: {
      greeting: [
        "¡Hola, Pip! Caminemos hoy paso a paso con calma.",
        "¡Voy a tu ritmo tranquilo, Tilo!",
      ],
      problem: [
        "Recuerdo bien cada piedra seca del camino.",
        "¡Confiamos en tu memoria, Tilo! ¡Guíanos!",
      ],
      solution: [
        "Un paso firme… y otro más… ¡ya casi llegamos!",
        "¡Lo logramos, Tilo! Paso a paso se llega lejos.",
      ],
      ending: [
        "Sin prisa y juntos siempre llegamos, Pip.",
        "¡Cuánta razón tienes, Tilo!",
      ],
    },
  },
};

export function getSceneInteraction(
  book: Book,
  page: Page,
  locale: string,
  mainName: string,
  pipName: string,
): SceneDialoguePair {
  const safeLocale = (locale in INTERACTION_COPY ? locale : "vi") as LocaleCode;
  const mainId = book.result.main_id;
  const charLines =
    INTERACTION_COPY[safeLocale][mainId] ||
    INTERACTION_COPY[safeLocale].bobo ||
    INTERACTION_COPY.vi.bobo;

  const bucket =
    page.number <= 2
      ? charLines.greeting
      : page.number <= 4
        ? charLines.problem
        : page.number <= 6
          ? charLines.solution
          : charLines.ending;

  // Prefer actual dialogue segments from the story page if present!
  const mainSeg = page.segments.find((s) => s.speaker === mainId)?.text;
  const pipSeg = page.segments.find((s) => s.speaker === "pip")?.text;

  const mainLine = mainSeg || bucket[0].replace(/\{main\}/g, mainName);
  const pipReply = pipSeg || bucket[1].replace(/\{pip\}/g, pipName);

  const reversePip =
    safeLocale === "vi"
      ? `${mainName} ơi! ${bucket[1]}`
      : safeLocale === "fr-FR"
        ? `Hé ${mainName} ! ${bucket[1]}`
        : safeLocale === "es-ES"
          ? `¡Oye ${mainName}! ${bucket[1]}`
          : `Hey ${mainName}! ${bucket[1]}`;

  return {
    mainFirst: {
      mainLine,
      pipReply,
    },
    pipFirst: {
      pipLine: pipSeg || reversePip,
      mainReply: mainLine,
    },
  };
}

export type SceneMode = "bobo-full" | "bobo-portrait" | "demo-r3-portrait" | "runtime-artifact";

const DEMO_SPECIES_COLOR: Record<string, [string, string]> = {
  mimi: ["rabbit", "white"],
  nori: ["cat", "orange"],
  bobo: ["dog", "brown"],
  lulu: ["duck", "yellow"],
  tilo: ["turtle", "brown"],
};

export function isVerifiedDemoBookIdentity(
  mainId: string,
  mode: string,
  bookId: string,
  species?: string,
  color?: string,
): boolean {
  const expected = DEMO_SPECIES_COLOR[mainId];
  if (!expected) return false;
  return (
    mode === "demo" &&
    bookId.startsWith("sample-") &&
    species === expected[0] &&
    color === expected[1]
  );
}

export function resolveSceneMode(book: Book, pageNumber: number): SceneMode {
  if (book.id.includes("festival-all-stars-demo")) {
    return "demo-r3-portrait";
  }
  const registered = presentationFor(book);
  if (registered) {
    return [4, 6].includes(pageNumber) ? "bobo-full" : "bobo-portrait";
  }
  if (
    isVerifiedDemoBookIdentity(
      book.result.main_id,
      book.result.mode,
      book.id,
      book.result.scan?.species,
      book.result.scan?.color,
    ) &&
    ["mimi", "nori", "lulu", "tilo"].includes(book.result.main_id)
  ) {
    return "demo-r3-portrait";
  }
  return "runtime-artifact";
}
