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

const AREA_HOTSPOTS: Record<string, HotspotDef[]> = {
  flower_meadow: [
    {
      id: "meadow-daisies",
      xPercent: 16,
      yPercent: 74,
      labels: {
        vi: { title: "Khóm hoa cúc sớm", detail: "Hoa cúc trắng và cỏ ba lá rung rinh trong nắng ấm Bãi Hoa." },
        en: { title: "Morning daisies", detail: "White daisies and sunny clover line the gentle garden path." },
        "fr-FR": { title: "Pâquerettes du matin", detail: "Les pâquerettes blanches bordent le petit chemin de pierre." },
        "es-ES": { title: "Margaritas de la mañana", detail: "Margaritas blancas y tréboles brillan bajo el sol suave." },
      },
    },
    {
      id: "meadow-fence",
      xPercent: 76,
      yPercent: 45,
      labels: {
        vi: { title: "Hàng rào gỗ thơm nắng", detail: "Cánh cổng gỗ nhỏ mở ra những cuộc phiêu lưu mới trong vườn." },
        en: { title: "Sunlit wooden fence", detail: "A cozy timber garden fence wrapped in blooming climbing vines." },
        "fr-FR": { title: "Clôture fleurie", detail: "Une douce barrière en bois couverte de fleurs grimpantes." },
        "es-ES": { title: "Cerca florida", detail: "Una cálida cerca de madera rodeada de flores silvestres." },
      },
    },
  ],
  brook_bridge: [
    {
      id: "brook-planks",
      xPercent: 24,
      yPercent: 76,
      labels: {
        vi: { title: "Phiến đá & Cầu Suối", detail: "Tiếng nước chảy róc rách quanh những viên cuội mát rượi dưới chân cầu." },
        en: { title: "Brook stepping stones", detail: "Cool water ripples softly around smooth woodland stones." },
        "fr-FR": { title: "Pierres du ruisseau", detail: "L’eau claire chante doucement autour des galets polis." },
        "es-ES": { title: "Piedras del arroyo", detail: "El agua fresca corre suave entre piedras lisas." },
      },
    },
    {
      id: "brook-ferns",
      xPercent: 83,
      yPercent: 32,
      labels: {
        vi: { title: "Tán dương xỉ ven bờ", detail: "Những tán lá xanh che mát cả dòng suối nhỏ quanh năm." },
        en: { title: "Streamside ferns", detail: "Cool green forest ferns arch over the sparkling stream." },
        "fr-FR": { title: "Fougères du bord", detail: "De belles fougères vertes abritent la rive du ruisseau." },
        "es-ES": { title: "Helechos del arroyo", detail: "Helechos verdes dan sombra al pequeño arroyo cristalino." },
      },
    },
  ],
  windy_hill: [
    {
      id: "bamboo-chime",
      xPercent: 28,
      yPercent: 33,
      labels: {
        vi: { title: "Chuông gió ống trúc", detail: "Mỗi khi gió lướt qua, những ống trúc ngân lên giai điệu dịu êm." },
        en: { title: "Bamboo wind chimes", detail: "Hollow golden bamboo chimes sing softly whenever the hill breeze blows." },
        "fr-FR": { title: "Carillon en bambou", detail: "Les tubes de bambou chantent doucement dans la brise." },
        "es-ES": { title: "Campanas de bambú", detail: "Los tubos de bambú cantan suave cuando sopla la brisa." },
      },
    },
    {
      id: "golden-reeds",
      xPercent: 82,
      yPercent: 56,
      labels: {
        vi: { title: "Cỏ lau đung đưa", detail: "Những ngọn cỏ lau vàng óng nghiêng mình kể hướng gió thổi." },
        en: { title: "Swaying golden reeds", detail: "Tall hillside reeds sway like golden waves in the afternoon breeze." },
        "fr-FR": { title: "Roseaux dorés", detail: "Les grands roseaux ondulent comme des vagues dorées." },
        "es-ES": { title: "Cañas doradas", detail: "Las cañas altas se mecen como olas doradas en la colina." },
      },
    },
  ],
  leaf_gate: [
    {
      id: "vine-arch",
      xPercent: 50,
      yPercent: 22,
      labels: {
        vi: { title: "Vòm Cổng Lá cổ tích", detail: "Những nhánh dây leo và nụ hoa phát sáng kết thành cổng chào rừng xanh." },
        en: { title: "Glowing vine arch", detail: "Braided leaves and warm flower-bud lanterns crown the woodland gate." },
        "fr-FR": { title: "Arche de feuillage", detail: "Des lianes fleuries et lanternes forment la porte du bois." },
        "es-ES": { title: "Arco de hojas", detail: "Enredaderas y farolitos de flor coronan la entrada al bosque." },
      },
    },
    {
      id: "moss-trail",
      xPercent: 18,
      yPercent: 72,
      labels: {
        vi: { title: "Thảm rêu & nắng xiên", detail: "Ánh nắng lọc qua tán rừng tạo nên những đốm sáng ấm áp trên lối đi." },
        en: { title: "Dappled moss trail", detail: "Golden sunbeams dot the soft mossy path deep inside the woods." },
        "fr-FR": { title: "Sentier moussu", detail: "Des taches de soleil éclairent le doux chemin de mousse." },
        "es-ES": { title: "Sendero de musgo", detail: "Rayos dorados salpican el camino suave de musgo." },
      },
    },
  ],
  lotus_pond: [
    {
      id: "pink-lotus",
      xPercent: 26,
      yPercent: 56,
      labels: {
        vi: { title: "Đóa sen hồng tỏa hương", detail: "Cánh sen hồng hé nở bên lá xanh tròn in bóng trăng non." },
        en: { title: "Blooming pink lotus", detail: "Velvet pink lotus petals float softly beside round emerald lily pads." },
        "fr-FR": { title: "Lotus rose épanoui", detail: "Des pétales de lotus rose flottent doucement sur les nénuphars." },
        "es-ES": { title: "Loto rosado", detail: "Pétalos rosados flotan suavemente junto a las hojas verdes." },
      },
    },
    {
      id: "crescent-moon",
      xPercent: 50,
      yPercent: 18,
      labels: {
        vi: { title: "Trăng lưỡi liềm soi nước", detail: "Ánh trăng vàng dịu dàng phản chiếu lấp lánh trên mặt đầm tĩnh lặng." },
        en: { title: "Crescent moon reflection", detail: "A glowing crescent moon shimmers quietly across the twilight water." },
        "fr-FR": { title: "Reflet du croissant de lune", detail: "La lune dorée scintille doucement sur l'eau du soir." },
        "es-ES": { title: "Reflejo de luna creciente", detail: "La luna dorada brilla tranquila sobre el agua al anochecer." },
      },
    },
  ],
  lantern_tree: [
    {
      id: "amber-lantern",
      xPercent: 22,
      yPercent: 34,
      labels: {
        vi: { title: "Đèn lồng giấy ấm áp", detail: "Ánh đèn vàng treo dọc cành sồi dẫn lối cho các bạn nhỏ về đêm." },
        en: { title: "Glowing paper lanterns", detail: "Warm amber paper lanterns sway softly along the oak branches." },
        "fr-FR": { title: "Lanternes ambrées", detail: "De douces lanternes dorées éclairent les branches du grand chêne." },
        "es-ES": { title: "Farolillos dorados", detail: "Cálidos farolillos de papel alumbran las ramas del roble." },
      },
    },
    {
      id: "root-steps",
      xPercent: 80,
      yPercent: 68,
      labels: {
        vi: { title: "Bậc thang rễ cây rêu xanh", detail: "Những chiếc rễ cổ thụ uốn lượn thành từng bậc thang vững chãi." },
        en: { title: "Mossy root stairs", detail: "Ancient curving oak roots form cozy natural steps up the tree." },
        "fr-FR": { title: "Escaliers de racines", detail: "Les vieilles racines moussues forment un joli escalier naturel." },
        "es-ES": { title: "Escalones de raíces", detail: "Raíces antiguas con musgo forman cómodos escalones naturales." },
      },
    },
  ],
  old_oak: [
    {
      id: "oak-fireflies",
      xPercent: 20,
      yPercent: 28,
      labels: {
        vi: { title: "Đàn đom đóm sao đêm", detail: "Hàng ngàn đom đóm lấp lánh hòa cùng bầu trời đầy sao trên Cây Cổ Thụ." },
        en: { title: "Firefly star chorus", detail: "Hundreds of warm golden fireflies dance beneath the starry canopy." },
        "fr-FR": { title: "Chœur des lucioles", detail: "Des centaines de lucioles dorées dansent sous le ciel étoilé." },
        "es-ES": { title: "Coro de luciérnagas", detail: "Cientos de luciérnagas doradas bailan bajo el cielo estrellado." },
      },
    },
    {
      id: "oak-root-steps",
      xPercent: 78,
      yPercent: 66,
      labels: {
        vi: { title: "Con đường rễ cổ thụ", detail: "Từng bậc rễ cây nâng bước năm người bạn lên đỉnh cây ngắm sao." },
        en: { title: "Great oak root path", detail: "Steady mossy root ledges lead all five friends step by step to the summit." },
        "fr-FR": { title: "Sentier des racines", detail: "Les marches de racines guident les cinq amis jusqu'au sommet." },
        "es-ES": { title: "Camino del gran roble", detail: "Los peldaños de raíces llevan a los cinco amigos paso a paso a la cima." },
      },
    },
  ],
};

export function getHotspotsForPage(
  book: Book,
  pageNumber: number,
  mode: SceneMode,
  page?: Page,
): HotspotDef[] {
  if (mode === "bobo-full" && BOBO_PAGE_HOTSPOTS[pageNumber]) {
    return BOBO_PAGE_HOTSPOTS[pageNumber];
  }
  if (page?.area_id && AREA_HOTSPOTS[page.area_id]) {
    return AREA_HOTSPOTS[page.area_id];
  }
  const mainId = book.result.main_id;
  if (pageNumber <= 8) {
    return AREA_HOTSPOTS.flower_meadow.map((s) => ({ ...s, id: `${s.id}-${mainId}-${pageNumber}` }));
  }
  return AREA_HOTSPOTS.lantern_tree;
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
  activeFriendId?: string,
): SceneDialoguePair {
  const safeLocale = (locale in INTERACTION_COPY ? locale : "vi") as LocaleCode;
  const charId =
    activeFriendId && activeFriendId in INTERACTION_COPY[safeLocale]
      ? activeFriendId
      : book.result.main_id;
  const charLines =
    INTERACTION_COPY[safeLocale][charId] ||
    INTERACTION_COPY[safeLocale].bobo ||
    INTERACTION_COPY.vi.bobo;

  const chapterOffset = page.part.startsWith("chapter_")
    ? ((page.number - 1) % 6) + 1
    : null;

  const bucket =
    page.part === "beginning" || (chapterOffset !== null && chapterOffset <= 1)
      ? charLines.greeting
      : page.part === "problem" || (chapterOffset !== null && chapterOffset <= 3)
        ? charLines.problem
        : page.part === "solution" || (chapterOffset !== null && chapterOffset <= 5)
          ? charLines.solution
          : charLines.ending;

  // Prefer actual dialogue segments from the story page if present
  const mainSeg = page.segments.find((s) => s.speaker === charId || s.speaker === book.result.main_id)?.text;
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
  if (book.result.mode === "demo" && book.id.startsWith("sample-") && book.id.includes("festival-all-stars-demo")) {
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
    ["mimi", "nori", "bobo", "lulu", "tilo"].includes(book.result.main_id)
  ) {
    return "demo-r3-portrait";
  }
  return "runtime-artifact";
}

// Generated books have any supporting friend (Pip, Teo, Uma...), so their chat uses the page's own
// dialogue first and otherwise short, name-safe lines for the page's story phase.
const RUNTIME_CHAT: Record<
  LocaleCode,
  Record<"greeting" | "problem" | "solution" | "ending", [string, string]>
> = {
  vi: {
    greeting: ["{support} ơi, mình cùng đi khám phá nhé!", "Đi thôi {main}! Mình ở ngay bên cạnh bạn!"],
    problem: ["Ôi, có chuyện rồi! {support} giúp mình nghĩ cách nhé?", "Đừng lo {main}, mình cùng thử từng bước một!"],
    solution: ["Mình làm được rồi nè {support}!", "Giỏi quá {main}! Hai đứa mình phối hợp thật ăn ý!"],
    ending: ["Đi cùng bạn vui ghê {support} ạ!", "Mai mình lại chơi tiếp nha {main}!"],
  },
  en: {
    greeting: ["{support}, let's go and explore together!", "Let's go, {main}! I'm right beside you!"],
    problem: ["Oh no, a problem! {support}, can you help me think?", "Don't worry, {main}. Let's try one small step at a time!"],
    solution: ["We did it, {support}!", "Great job, {main}! We make a wonderful team!"],
    ending: ["Exploring with you is so much fun, {support}!", "Let's play again tomorrow, {main}!"],
  },
  "fr-FR": {
    greeting: ["{support}, on part explorer ensemble ?", "Allons-y, {main} ! Je suis juste à côté de toi !"],
    problem: ["Oh, un souci ! {support}, tu m'aides à trouver une idée ?", "Pas de panique, {main}. Essayons petit à petit !"],
    solution: ["On a réussi, {support} !", "Bravo, {main} ! Quelle belle équipe !"],
    ending: ["C'est si amusant avec toi, {support} !", "On rejoue demain, {main} ?"],
  },
  "es-ES": {
    greeting: ["{support}, ¿vamos a explorar juntos?", "¡Vamos, {main}! ¡Estoy a tu lado!"],
    problem: ["¡Oh, un problema! {support}, ¿me ayudas a pensar?", "Tranquilo, {main}. ¡Probemos paso a paso!"],
    solution: ["¡Lo logramos, {support}!", "¡Muy bien, {main}! ¡Somos un gran equipo!"],
    ending: ["¡Qué divertido explorar contigo, {support}!", "¡Mañana jugamos otra vez, {main}!"],
  },
};

export function getRuntimeInteraction(
  book: Book,
  page: Page,
  locale: string,
  mainName: string,
  supportName: string,
): SceneDialoguePair {
  const safeLocale = (locale in RUNTIME_CHAT ? locale : "en") as LocaleCode;
  const phase =
    page.part === "beginning" || page.part === "problem" || page.part === "solution"
      ? page.part === "beginning"
        ? "greeting"
        : page.part
      : "ending";
  const fill = (line: string) =>
    line.replace(/\{main\}/g, mainName).replace(/\{support\}/g, supportName);
  const [mainFallback, supportFallback] = RUNTIME_CHAT[safeLocale][phase];
  const mainId = book.result.main_id;
  const supportId = book.result.supporting_id;
  const mainSeg = page.segments.find((s) => s.speaker === mainId)?.text;
  const supportSeg = page.segments.find((s) => s.speaker === supportId)?.text;
  const mainLine = mainSeg || fill(mainFallback);
  const supportLine = supportSeg || fill(supportFallback);
  return {
    mainFirst: { mainLine, pipReply: supportLine },
    pipFirst: { pipLine: supportLine, mainReply: mainLine },
  };
}
