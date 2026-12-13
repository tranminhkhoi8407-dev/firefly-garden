import type { Clip, LocaleCode, Story } from "./types";

type Entry = [word: string, meaning: string, variants?: string[]];
type Concept = [id: string, vi: Entry, en: Entry, fr: Entry, es: Entry];
const concepts: Concept[] = [
  [
    "firefly",
    ["đom đóm", "Một con côn trùng nhỏ có thể phát sáng."],
    ["firefly", "A small insect that can glow.", ["fireflies"]],
    ["luciole", "Un petit insecte qui peut briller.", ["lucioles"]],
    ["luciérnaga", "Un insecto pequeño que puede brillar.", ["luciérnagas"]],
  ],
  [
    "lantern",
    ["đèn lồng", "Chiếc đèn có thể xách đi hoặc treo lên.", ["đèn đom đóm"]],
    ["lantern", "A light you can carry or hang up.", ["lanterns"]],
    ["lanterne", "Une lampe qu’on peut porter ou suspendre.", ["lanternes"]],
    [
      "farol",
      "Una luz que puedes llevar o colgar.",
      ["faroles", "farolillos", "linterna"],
    ],
  ],
  [
    "pebble",
    ["viên sỏi", "Một hòn đá nhỏ, thường nhẵn và tròn.", ["sỏi"]],
    ["pebble", "A small stone that is often smooth and round.", ["pebbles"]],
    ["galet", "Une petite pierre souvent ronde et lisse.", ["galets"]],
    [
      "guijarro",
      "Una piedra pequeña, a menudo lisa y redonda.",
      ["guijarros", "piedrecitas"],
    ],
  ],
  [
    "footprint",
    ["dấu chân", "Vết bàn chân để lại trên đất hoặc cát."],
    [
      "footprint",
      "A mark a foot leaves on the ground.",
      ["footprints", "pawprint", "pawprints"],
    ],
    [
      "empreinte",
      "La trace qu’un pied ou une patte laisse au sol.",
      ["empreintes"],
    ],
    ["huella", "La marca que deja un pie o una pata.", ["huellas"]],
  ],
  [
    "rustle",
    ["xào xạc", "Tiếng lá hay giấy cọ vào nhau.", ["loạt xoạt", "sột soạt"]],
    [
      "rustle",
      "A soft sound made by moving leaves or paper.",
      ["rustling", "rustles", "crinkling"],
    ],
    [
      "froissement",
      "Le bruit léger du papier ou des feuilles qui bougent.",
      ["froufrou"],
    ],
    [
      "susurro",
      "El sonido suave del papel o las hojas al moverse.",
      ["crujido", "murmullo"],
    ],
  ],
  [
    "bridge",
    [
      "cây cầu",
      "Lối đi bắc qua nước để sang bờ bên kia.",
      ["chiếc cầu", "cầu"],
    ],
    ["bridge", "A path over water that joins two sides.", ["bridges"]],
    ["pont", "Un passage au-dessus de l’eau.", ["ponts"]],
    ["puente", "Un paso para cruzar por encima del agua.", ["puentes"]],
  ],
  [
    "brook",
    [
      "dòng suối",
      "Dòng nước nhỏ chảy qua đá và đất.",
      ["con suối", "bờ suối", "suối"],
    ],
    ["brook", "A small stream of flowing water.", ["stream", "creek"]],
    ["ruisseau", "Un petit cours d’eau.", ["ruisseaux"]],
    ["arroyo", "Un río pequeño.", ["arroyos"]],
  ],
  [
    "meadow",
    ["bãi hoa", "Khoảng đất rộng có nhiều hoa và cỏ.", ["đồng cỏ"]],
    ["meadow", "An open place with grass and flowers.", ["meadows"]],
    ["prairie", "Un grand espace avec de l’herbe et des fleurs.", ["prairies"]],
    ["pradera", "Un lugar abierto con hierba y flores.", ["praderas"]],
  ],
  [
    "pouch",
    [
      "cái túi",
      "Vật nhỏ dùng để đựng và mang đồ theo.",
      ["túi lá", "chiếc túi"],
    ],
    ["pouch", "A small soft bag for carrying things.", ["pouches"]],
    ["pochette", "Un petit sac pour emporter des choses.", ["pochettes"]],
    [
      "bolsita",
      "Una bolsa pequeña para llevar cosas.",
      ["bolsitas", "saquito"],
    ],
  ],
  [
    "badge",
    ["huy hiệu", "Một hình nhỏ cài hoặc dán lên áo."],
    ["badge", "A small sign you can wear on your clothes.", ["badges"]],
    ["badge", "Un petit signe qu’on porte sur un vêtement.", ["badges"]],
    ["insignia", "Una figura pequeña que se lleva en la ropa.", ["insignias"]],
  ],
  [
    "twig",
    [
      "cành cây nhỏ",
      "Một nhánh cây rất nhỏ.",
      ["cành nhỏ", "cành khô", "cái que"],
    ],
    ["twig", "A very small branch from a tree.", ["twigs"]],
    [
      "brindille",
      "Une toute petite branche.",
      ["brindilles", "petite branche"],
    ],
    ["ramita", "Una rama muy pequeña.", ["ramitas"]],
  ],
  [
    "ribbon",
    [
      "dải ruy băng",
      "Một dải vải hẹp, mềm để buộc hoặc trang trí.",
      ["ruy băng", "dải băng"],
    ],
    ["ribbon", "A narrow strip for tying or decorating.", ["ribbons"]],
    ["ruban", "Une bande fine pour nouer ou décorer.", ["rubans"]],
    ["cinta", "Una tira fina para atar o adornar.", ["cintas"]],
  ],
  [
    "breeze",
    ["gió nhẹ", "Làn gió êm khiến lá rung khe khẽ.", ["gió chiều", "làn gió"]],
    ["breeze", "A light wind.", ["breezes"]],
    ["brise", "Un vent léger.", ["brises", "vent doux"]],
    ["brisa", "Un viento suave.", ["brisas"]],
  ],
  [
    "star",
    [
      "ngôi sao",
      "Chấm sáng trên trời đêm, hoặc hình vẽ giống một ngôi sao.",
      ["hình sao"],
    ],
    [
      "star",
      "A light in the night sky, or a shape that looks like one.",
      ["stars"],
    ],
    [
      "étoile",
      "Une lumière dans le ciel de nuit, ou un dessin de cette forme.",
      ["étoiles"],
    ],
    [
      "estrella",
      "Una luz en el cielo de noche o un dibujo con esa forma.",
      ["estrellas"],
    ],
  ],
  [
    "petal",
    ["cánh hoa", "Một mảnh mềm tạo thành bông hoa."],
    ["petal", "One soft part of a flower.", ["petals"]],
    ["pétale", "Une partie douce d’une fleur.", ["pétales"]],
    ["pétalo", "Una parte suave de una flor.", ["pétalos"]],
  ],
];

const localeColumn = { vi: 1, en: 2, "fr-FR": 3, "es-ES": 4 } as const;

function expression(entry: Entry) {
  const words = [entry[0], ...(entry[2] || [])].map((word) =>
    word.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&"),
  );
  return new RegExp(
    "(?<![\\p{L}\\p{N}])(?:" + words.join("|") + ")(?![\\p{L}\\p{N}])",
    "iu",
  );
}

export function vocabulary(story: Story, locale: LocaleCode) {
  const pages = story.pages.map((page) => ({
    ...page,
    text: page.segments.map((segment) => segment.text.trim()).join(" "),
  }));
  const hits = concepts.flatMap((concept) => {
    const [, vi, en, fr, es] = concept;
    const words = { vi, en, "fr-FR": fr, "es-ES": es };
    const matchWord = expression(concept[localeColumn[locale]]);
    for (const page of pages) {
      const hit = matchWord.exec(page.text);
      if (!hit) continue;
      let start = 0;
      let end = page.text.length;
      for (const boundary of page.text.matchAll(/[.!?…]+[”»"]*(?:\s+|$)/gu)) {
        const limit = boundary.index + boundary[0].length;
        if (limit <= hit.index) start = limit;
        else {
          end = limit;
          break;
        }
      }
      const sentence = page.text.slice(start, end).trim();
      const indices = [...page.text.matchAll(/\S+/gu)].flatMap((word, i) =>
        word.index >= start && word.index < end && /[\p{L}\p{N}]/u.test(word[0])
          ? [i]
          : [],
      );
      return [
        {
          id: concept[0],
          words,
          spokenWord: hit[0],
          page: page.number,
          area: page.area_id,
          sentence,
          indices,
        },
      ];
    }
    return [];
  });
  const seen = new Set<number>();
  const varied = hits.filter((item) => {
    if (seen.has(item.page)) return false;
    seen.add(item.page);
    return true;
  });
  return [...varied, ...hits.filter((item) => !varied.includes(item))].slice(
    0,
    3,
  );
}

export function excerpt(clip: Clip, indices: number[]) {
  if (!indices.length || !clip.words?.length) return null;
  const first = clip.words.find((word) => word.index === indices[0]);
  const last = clip.words.find(
    (word) => word.index === indices[indices.length - 1],
  );
  return first &&
    last &&
    first.start >= 0 &&
    last.end > first.start &&
    last.end <= clip.duration
    ? { start: first.start, end: last.end }
    : null;
}
