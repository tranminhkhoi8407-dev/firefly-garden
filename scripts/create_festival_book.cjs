const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, '../samples/demo/festival-all-stars-demo');

// Define the 30 pages with rich content for all 4 languages
const pagesData = [
  // Chapter 1: Mimi (Courage) - Pages 1-6
  {
    number: 1,
    part: "chapter_1",
    area_id: "flower_meadow",
    active_friend: "mimi",
    speakers: {
      vi: [
        { id: "p1s1", speaker: "narrator", text: "Ở Bãi Hoa lung linh ánh hoàng hôn, Sóc Pip và Thỏ Mimi tìm thấy Chiếc Đèn Lồng Sao Băng chuẩn bị cho Lễ hội Đom Đóm hằng năm." }
      ],
      en: [
        { id: "p1s1", speaker: "narrator", text: "At Flower Meadow shimmering under the sunset, Squirrel Pip and Rabbit Mimi found the Star Lantern for tonight's Great Firefly Festival." }
      ],
      "fr-FR": [
        { id: "p1s1", speaker: "narrator", text: "À Prairie des Fleurs dorée par le couchant, Écureuil Pip et Lapine Mimi trouvèrent la Lanterne Étoile pour la grande Fête des Lucioles." }
      ],
      "es-ES": [
        { id: "p1s1", speaker: "narrator", text: "En Prado de las Flores bajo el atardecer, Ardilla Pip y Conejita Mimi encontraron la Linterna Estrella para el gran Festival de Luciérnagas." }
      ]
    },
    pose: "greeting",
    expression: "curious"
  },
  {
    number: 2,
    part: "chapter_1",
    area_id: "flower_meadow",
    active_friend: "mimi",
    speakers: {
      vi: [
        { id: "p2s1", speaker: "pip", text: "Ôi không, tấm bản đồ bị gió cuốn bay rồi!" },
        { id: "p2s2", speaker: "narrator", text: "Một cơn gió mạnh thổi bay tấm bản đồ hội sang phiến đá trơn bên kia Cầu Suối róc rách. Dòng nước chảy xiết khiến Pip lo lắng." }
      ],
      en: [
        { id: "p2s1", speaker: "pip", text: "Oh no, the festival map flew away!" },
        { id: "p2s2", speaker: "narrator", text: "A sudden breeze carried the festival map across Brook Bridge onto a slippery mossy rock. The rushing water made Pip nervous." }
      ],
      "fr-FR": [
        { id: "p2s1", speaker: "pip", text: "Oh non, la carte s'est envolée !" },
        { id: "p2s2", speaker: "narrator", text: "Un coup de vent emporta la carte vers un rocher glissant de l'autre côté du ruisseau. Le courant rapide inquiétait Pip." }
      ],
      "es-ES": [
        { id: "p2s1", speaker: "pip", text: "¡Oh no, el mapa salió volando!" },
        { id: "p2s2", speaker: "narrator", text: "Una ráfaga llevó el mapa hacia una roca resbaladiza al otro lado del arroyo. La corriente rápida asustaba a Pip." }
      ]
    },
    pose: "looking",
    expression: "worried"
  },
  {
    number: 3,
    part: "chapter_1",
    area_id: "brook_bridge",
    active_friend: "mimi",
    speakers: {
      vi: [
        { id: "p3s1", speaker: "mimi", text: "Mình thử nhé!" },
        { id: "p3s2", speaker: "narrator", text: "Thỏ Mimi nghiêng đôi tai dài, hít một hơi thật sâu rồi mỉm cười. Mimi biết dũng cảm là dám bước tới dù tim hơi đập thình thịch." }
      ],
      en: [
        { id: "p3s1", speaker: "mimi", text: "Let's try!" },
        { id: "p3s2", speaker: "narrator", text: "Rabbit Mimi twitched her long ears, took a deep breath and smiled. Mimi knew courage means taking a step even when your heart flutters." }
      ],
      "fr-FR": [
        { id: "p3s1", speaker: "mimi", text: "On essaye !" },
        { id: "p3s2", speaker: "narrator", text: "Lapine Mimi dressa ses longues oreilles, respira profondément et sourit. Être courageux, c'est oser avancer même avec le cœur battant." }
      ],
      "es-ES": [
        { id: "p3s1", speaker: "mimi", text: "¡Vamos a intentarlo!" },
        { id: "p3s2", speaker: "narrator", text: "Conejita Mimi movió sus largas orejas, respiró hondo y sonrió. Ser valiente es dar un paso adelante aunque el corazón lata deprisa." }
      ]
    },
    pose: "smiling",
    expression: "hopeful"
  },
  {
    number: 4,
    part: "chapter_1",
    area_id: "brook_bridge",
    active_friend: "mimi",
    speakers: {
      vi: [
        { id: "p4s1", speaker: "narrator", text: "Thỏ Mimi nhún chân lấy đà. Bằng một cú bật nhảy nhẹ tênh và chuẩn xác, Mimi vượt qua mép nước và đáp êm xuống phiến đá rêu." }
      ],
      en: [
        { id: "p4s1", speaker: "narrator", text: "Rabbit Mimi gathered her bounce. With a light and graceful leap, Mimi cleared the rushing stream and landed softly on the mossy stone." }
      ],
      "fr-FR": [
        { id: "p4s1", speaker: "narrator", text: "Lapine Mimi prit son élan. D'un bond agile et précis, elle franchit le ruisseau et se posa délicatement sur la mousse." }
      ],
      "es-ES": [
        { id: "p4s1", speaker: "narrator", text: "Conejita Mimi tomó impulso. Con un salto ágil y certero, cruzó el agua y aterrizó suavemente sobre la roca verde." }
      ]
    },
    pose: "using skill",
    expression: "focused"
  },
  {
    number: 5,
    part: "chapter_1",
    area_id: "brook_bridge",
    active_friend: "mimi",
    speakers: {
      vi: [
        { id: "p5s1", speaker: "mimi", text: "Tớ lấy được bản đồ rồi nè Pip ơi!" },
        { id: "p5s2", speaker: "narrator", text: "Mimi cẩn thận cuộn tấm bản đồ lại an toàn. Pip reo lên vỗ tay tán thưởng cú nhảy dũng cảm của người bạn thỏ trắng." }
      ],
      en: [
        { id: "p5s1", speaker: "mimi", text: "I got the map, Pip!" },
        { id: "p5s2", speaker: "narrator", text: "Mimi rolled the map to safety. Pip clapped his paws in delight, celebrating the white rabbit's brave leap." }
      ],
      "fr-FR": [
        { id: "p5s1", speaker: "mimi", text: "J'ai la carte, Pip !" },
        { id: "p5s2", speaker: "narrator", text: "Mimi roula la carte en lieu sûr. Pip applaudit avec enthousiasme le saut courageux de son amie lapine blanche." }
      ],
      "es-ES": [
        { id: "p5s1", speaker: "mimi", text: "¡Tengo el mapa, Pip!" },
        { id: "p5s2", speaker: "narrator", text: "Mimi enrolló el mapa con cuidado. Pip aplaudió encantado el salto valiente de su amiga conejita blanca." }
      ]
    },
    pose: "helping",
    expression: "pleased"
  },
  {
    number: 6,
    part: "chapter_1",
    area_id: "brook_bridge",
    active_friend: "mimi",
    speakers: {
      vi: [
        { id: "p6s1", speaker: "narrator", text: "Hai bạn cùng mỉm cười rạng rỡ. Lòng dũng cảm của Mimi đã thắp lên ngọn lửa tự tin đầu tiên cho hành trình lớn của khu vườn." }
      ],
      en: [
        { id: "p6s1", speaker: "narrator", text: "Both friends beamed with joy. Mimi's courage had lit the first spark of confidence for the garden's great adventure." }
      ],
      "fr-FR": [
        { id: "p6s1", speaker: "narrator", text: "Les deux amis rayonnaient de joie. Le courage de Mimi avait allumé la première étincelle d'espoir pour la grande aventure." }
      ],
      "es-ES": [
        { id: "p6s1", speaker: "narrator", text: "Los dos amigos sonrieron felices. El valor de Mimi había encendido la primera chispa de alegría para la gran aventura." }
      ]
    },
    pose: "celebrating",
    expression: "happy"
  },

  // Chapter 2: Nori (Curiosity) - Pages 7-12
  {
    number: 7,
    part: "chapter_2",
    area_id: "windy_hill",
    active_friend: "nori",
    speakers: {
      vi: [
        { id: "p7s1", speaker: "narrator", text: "Mimi và Pip tiến lên Đồi Gió. Những ngọn cỏ lau dập dờn như sóng, mang theo một âm thanh vi vu ngắt quãng như tiếng sáo trúc vỡ." }
      ],
      en: [
        { id: "p7s1", speaker: "narrator", text: "Mimi and Pip climbed up Windy Hill. Golden reeds swayed like waves, carrying a strange whistling tune like a broken flute." }
      ],
      "fr-FR": [
        { id: "p7s1", speaker: "narrator", text: "Mimi et Pip grimpèrent sur Colline du Vent. Les roseaux dansaient, portant un sifflement mystérieux semblable à une flûte brisée." }
      ],
      "es-ES": [
        { id: "p7s1", speaker: "narrator", text: "Mimi y Pip subieron a Colina del Viento. Las cañas doradas se mecían, trayendo un silbido misterioso como de flauta partida." }
      ]
    },
    pose: "walking",
    expression: "curious"
  },
  {
    number: 8,
    part: "chapter_2",
    area_id: "windy_hill",
    active_friend: "nori",
    speakers: {
      vi: [
        { id: "p8s1", speaker: "narrator", text: "Mèo Nori xuất hiện cùng chiếc kính lúp lá cây xinh xắn. Đôi mắt vàng tinh anh của Nori chăm chú nhìn từng gợn cỏ nghiêng và dấu vết nhỏ." }
      ],
      en: [
        { id: "p8s1", speaker: "narrator", text: "Cat Nori appeared with a leaf magnifying glass. Nori's bright amber eyes studied every tilted blade of grass and tiny trail." }
      ],
      "fr-FR": [
        { id: "p8s1", speaker: "narrator", text: "Chat Nori arriva avec une loupe en feuille. Ses yeux vifs observaient chaque brin d'herbe penché et chaque trace sur le chemin." }
      ],
      "es-ES": [
        { id: "p8s1", speaker: "narrator", text: "Gato Nori apareció con una lupa de hoja. Sus ojos ámbar examinaban cada brizna inclinada y cada huella en el camino." }
      ]
    },
    pose: "looking",
    expression: "thoughtful"
  },
  {
    number: 9,
    part: "chapter_2",
    area_id: "windy_hill",
    active_friend: "nori",
    speakers: {
      vi: [
        { id: "p9s1", speaker: "nori", text: "Để mình xem nào!" },
        { id: "p9s2", speaker: "narrator", text: "Nori vẫy chiếc đuôi cam mềm mại: Mỗi tiếng động trong vườn đều kể một câu chuyện bí mật nếu ta quan sát kỹ!" }
      ],
      en: [
        { id: "p9s1", speaker: "nori", text: "Let me see!" },
        { id: "p9s2", speaker: "narrator", text: "Nori swished an orange tail: Every sound in our garden tells a secret story if we look and listen closely!" }
      ],
      "fr-FR": [
        { id: "p9s1", speaker: "nori", text: "Laisse-moi voir !" },
        { id: "p9s2", speaker: "narrator", text: "Nori remua sa queue rousse : Chaque murmure du jardin raconte un secret quand on ouvre grand les yeux !" }
      ],
      "es-ES": [
        { id: "p9s1", speaker: "nori", text: "¡A ver, a ver!" },
        { id: "p9s2", speaker: "narrator", text: "Nori movió su colita naranja: ¡Cada murmullo del jardín guarda un secreto si miramos con atención!" }
      ]
    },
    pose: "greeting",
    expression: "curious"
  },
  {
    number: 10,
    part: "chapter_2",
    area_id: "windy_hill",
    active_friend: "nori",
    speakers: {
      vi: [
        { id: "p10s1", speaker: "narrator", text: "Nhờ quan sát tinh tế, Nori nhận ra những hạt phấn hoa phát quang bị cuốn vào một ống trúc rỗng kẹt giữa hốc đá hình xoắn ốc." }
      ],
      en: [
        { id: "p10s1", speaker: "narrator", text: "Through patient observation, Nori spotted glowing pollen grains swirling into a hollow bamboo tube wedged inside a stone crevice." }
      ],
      "fr-FR": [
        { id: "p10s1", speaker: "narrator", text: "Avec patience, Nori remarqua des grains de pollen brillants aspirés dans un bambou creux coincé entre deux roches." }
      ],
      "es-ES": [
        { id: "p10s1", speaker: "narrator", text: "Con paciencia, Nori descubrió granos de polen brillante que giraban hacia una caña de bambú hueca entre las rocas." }
      ]
    },
    pose: "using skill",
    expression: "focused"
  },
  {
    number: 11,
    part: "chapter_2",
    area_id: "windy_hill",
    active_friend: "nori",
    speakers: {
      vi: [
        { id: "p11s1", speaker: "narrator", text: "Đó chính là Kèn Gió Thần Kỳ – nhạc cụ tạo nên khúc nhạc mở màn đêm hội, nhưng đang bị nghẽn bởi một chiếc lá phong khô." }
      ],
      en: [
        { id: "p11s1", speaker: "narrator", text: "It was the Magical Wind Horn – the overture instrument for the festival, clogged by a single dried maple leaf." }
      ],
      "fr-FR": [
        { id: "p11s1", speaker: "narrator", text: "C'était la Flûte du Vent Céleste – l'instrument ouvrant la fête, simplement bouchée par une feuille d'érable sèche." }
      ],
      "es-ES": [
        { id: "p11s1", speaker: "narrator", text: "Era la Flauta Mágica del Viento – el instrumento de apertura de la fiesta, tapada por una hojita de arce seca." }
      ]
    },
    pose: "looking",
    expression: "hopeful"
  },
  {
    number: 12,
    part: "chapter_2",
    area_id: "windy_hill",
    active_friend: "nori",
    speakers: {
      vi: [
        { id: "p12s1", speaker: "narrator", text: "Nori khéo léo dùng vuốt nhỏ gỡ chiếc lá ra. Gió lùa qua ống trúc, âm vang trong trẻo ngân nga khắp đồi. Sự tò mò đã tìm ra điều kỳ diệu!" }
      ],
      en: [
        { id: "p12s1", speaker: "narrator", text: "Nori gently flicked the dry leaf away. Wind poured through the bamboo, singing a sweet crystal melody across the hill. Curiosity unlocked the wonder!" }
      ],
      "fr-FR": [
        { id: "p12s1", speaker: "narrator", text: "D'un coup de patte précis, Nori retira la feuille. Le vent traversa le bambou en une douce mélodie cristalline. La curiosité avait accompli des merveilles !" }
      ],
      "es-ES": [
        { id: "p12s1", speaker: "narrator", text: "Con su patita suave, Nori quitó la hoja. El viento sopló por el bambú en una melodía cristalina. ¡La curiosidad abrió las puertas del asombro!" }
      ]
    },
    pose: "celebrating",
    expression: "happy"
  },

  // Chapter 3: Bobo (Kindness) - Pages 13-18
  {
    number: 13,
    part: "chapter_3",
    area_id: "leaf_gate",
    active_friend: "bobo",
    speakers: {
      vi: [
        { id: "p13s1", speaker: "narrator", text: "Nhóm bạn tiến qua Cổng Lá vào Rừng Già. Dưới mép một con hào sâu ngập cành gai, có tiếng sột soạt gấp gáp của ai đó đang lo âu." }
      ],
      en: [
        { id: "p13s1", speaker: "narrator", text: "The friends passed through Leaf Gate into Ancient Woods. Down inside a deep thorny ditch, anxious rustling sounds called out." }
      ],
      "fr-FR": [
        { id: "p13s1", speaker: "narrator", text: "Les amis franchirent la Porte des Feuilles. Au fond d'un fossé d'épines sombres, des bruissements inquiets se faisaient entendre." }
      ],
      "es-ES": [
        { id: "p13s1", speaker: "narrator", text: "Los amigos cruzaron la Puerta de las Hojas hacia el Bosque Antiguo. En una zanja profunda con espinas, alguien susurraba con angustia." }
      ]
    },
    pose: "walking",
    expression: "curious"
  },
  {
    number: 14,
    part: "chapter_3",
    area_id: "leaf_gate",
    active_friend: "bobo",
    speakers: {
      vi: [
        { id: "p14s1", speaker: "narrator", text: "Gia đình Kiến nhỏ đang loay hoay vì mưa làm sạt lối đi. Họ không thể mang túi Hạt Mầm Phát Sáng của đêm hội vượt qua hào gai." }
      ],
      en: [
        { id: "p14s1", speaker: "narrator", text: "A tiny ant family was trapped because rainwater had washed away their trail. They couldn't carry the festival's Glowing Seed Pouch past the briars." }
      ],
      "fr-FR": [
        { id: "p14s1", speaker: "narrator", text: "Une famille de fourmis était bloquée par l'éboulement de leur sentier. Elles ne pouvaient plus porter le sac de Graines Lumineuses." }
      ],
      "es-ES": [
        { id: "p14s1", speaker: "narrator", text: "Una familia de hormigas estaba atrapada por un derrumbe en su caminito. No podían cruzar las espinas con su bolsa de Semillas Brillantes." }
      ]
    },
    pose: "looking",
    expression: "worried"
  },
  {
    number: 15,
    part: "chapter_3",
    area_id: "leaf_gate",
    active_friend: "bobo",
    speakers: {
      vi: [
        { id: "p15s1", speaker: "bobo", text: "Có mình giúp đây!" },
        { id: "p15s2", speaker: "narrator", text: "Chó Bobo bước tới với ánh mắt dịu dàng và chiếc khăn tim xanh: Việc của các bạn cũng là việc của tụi mình!" }
      ],
      en: [
        { id: "p15s1", speaker: "bobo", text: "I am here to help!" },
        { id: "p15s2", speaker: "narrator", text: "Dog Bobo stepped forward with gentle eyes and a green heart kerchief: Your difficulty is our difficulty too!" }
      ],
      "fr-FR": [
        { id: "p15s1", speaker: "bobo", text: "Je suis là pour aider !" },
        { id: "p15s2", speaker: "narrator", text: "Chien Bobo s'avança d'un pas réconfortant avec son foulard cœur : Votre peine est aussi la nôtre !" }
      ],
      "es-ES": [
        { id: "p15s1", speaker: "bobo", text: "¡Aquí estoy para ayudar!" },
        { id: "p15s2", speaker: "narrator", text: "Perrito Bobo se acercó con ternura y su pañuelo verde: ¡Su problema también es el nuestro!" }
      ]
    },
    pose: "smiling",
    expression: "hopeful"
  },
  {
    number: 16,
    part: "chapter_3",
    area_id: "leaf_gate",
    active_friend: "bobo",
    speakers: {
      vi: [
        { id: "p16s1", speaker: "narrator", text: "Bobo nhẹ nhàng nằm dài làm điểm tựa êm ái. Pip và Mimi nhanh nhẹn sắp xếp những cọng rơm vàng và thanh vỏ cây tạo thành chiếc cầu vững chắc." }
      ],
      en: [
        { id: "p16s1", speaker: "narrator", text: "Bobo gently lay down to form a sturdy, soft bridgehead. Pip and Mimi quickly arranged golden straws and bark strips into a safe bridge." }
      ],
      "fr-FR": [
        { id: "p16s1", speaker: "narrator", text: "Bobo s'allongea pour offrir un appui doux et rassurant. Pip et Mimi disposèrent des brins de paille dorée pour former une passerelle solide." }
      ],
      "es-ES": [
        { id: "p16s1", speaker: "narrator", text: "Bobo se recostó con suavidad para servir de apoyo seguro. Pip y Mimi colocaron ramitas y paja dorada formando un puente firme." }
      ]
    },
    pose: "helping",
    expression: "focused"
  },
  {
    number: 17,
    part: "chapter_3",
    area_id: "leaf_gate",
    active_friend: "bobo",
    speakers: {
      vi: [
        { id: "p17s1", speaker: "narrator", text: "Đàn kiến cùng các bạn nhỏ nối đuôi nhau băng qua hố gai an toàn trong tiếng cười rộn rã. Toàn bộ hạt mầm phát sáng đều nguyên vẹn!" }
      ],
      en: [
        { id: "p17s1", speaker: "narrator", text: "The little ants marched across the bridge in cheerful harmony. Every single glowing seed arrived safely without a scratch!" }
      ],
      "fr-FR": [
        { id: "p17s1", speaker: "narrator", text: "Les fourmis traversèrent le pont en joyeuse file indienne. Toutes les graines lumineuses arrivèrent saines et sauves !" }
      ],
      "es-ES": [
        { id: "p17s1", speaker: "narrator", text: "Las hormiguitas cruzaron el puente en fila llena de alegría. ¡Todas las semillas brillantes llegaron intactas!" }
      ]
    },
    pose: "walking home",
    expression: "relieved"
  },
  {
    number: 18,
    part: "chapter_3",
    area_id: "leaf_gate",
    active_friend: "bobo",
    speakers: {
      vi: [
        { id: "p18s1", speaker: "narrator", text: "Đàn kiến trao tặng Bobo chiếc Chuông Bạc Cảm Ơn. Lòng tốt không đòi hỏi đáp đền lại mang đến niềm vui ấm áp nhất cho cả khu rừng." }
      ],
      en: [
        { id: "p18s1", speaker: "narrator", text: "The ants presented Bobo with a Silver Bell of Gratitude. Kindness given freely brought the warmest glow to the entire garden." }
      ],
      "fr-FR": [
        { id: "p18s1", speaker: "narrator", text: "Les fourmis offrirent à Bobo une Clochette d'Argent de Gratitude. La bonté sincère réchauffait le cœur de toute la forêt." }
      ],
      "es-ES": [
        { id: "p18s1", speaker: "narrator", text: "Las hormiguitas regalaron a Bobo una Campanita de Plata. ¡La bondad sincera llenó de calidez todo el bosque!" }
      ]
    },
    pose: "celebrating",
    expression: "happy"
  },

  // Chapter 4: Lulu (Creativity) - Pages 19-24
  {
    number: 19,
    part: "chapter_4",
    area_id: "brook_bridge",
    active_friend: "lulu",
    speakers: {
      vi: [
        { id: "p19s1", speaker: "narrator", text: "Nhóm bạn đến Đầm Sen Thơ Mộng. Trăng đã bắt đầu lên, nhưng chuông gió hoa, lồng đèn và túi hạt mầm quá nặng để mang lên Cây Cổ Thụ." }
      ],
      en: [
        { id: "p19s1", speaker: "narrator", text: "The friends gathered at the Lotus Pond. The moon was rising, but all the flower bells, lanterns, and seed pouches were far too heavy to haul uphill." }
      ],
      "fr-FR": [
        { id: "p19s1", speaker: "narrator", text: "Les amis arrivèrent à l'Étang des Lotus. La lune montait, mais clochettes, lanternes et sacs étaient bien trop lourds pour monter la colline." }
      ],
      "es-ES": [
        { id: "p19s1", speaker: "narrator", text: "Los amigos llegaron al Estanque de Lotos. Salía la luna, pero campanitas, linternas y bolsas pesaban demasiado para subirlas a pie." }
      ]
    },
    pose: "walking",
    expression: "thoughtful"
  },
  {
    number: 20,
    part: "chapter_4",
    area_id: "brook_bridge",
    active_friend: "lulu",
    speakers: {
      vi: [
        { id: "p20s1", speaker: "narrator", text: "Vịt Lulu bơi lượn sóng tung tăng, nghiêng chiếc mỏ xinh ngắm nghía những vỏ quả dừa khô, cọng sậy và dây bèo nổi bồng bềnh trên mặt nước." }
      ],
      en: [
        { id: "p20s1", speaker: "narrator", text: "Duck Lulu paddled happily in ripples, tilting her yellow bill to inspect dry coconut husks, sturdy reeds, and floating pond vines." }
      ],
      "fr-FR": [
        { id: "p20s1", speaker: "narrator", text: "Cane Lulu nageait avec entrain, penchant son bec jaune pour examiner coques de noix de coco sèches, roseaux et lianes d'eau." }
      ],
      "es-ES": [
        { id: "p20s1", speaker: "narrator", text: "Patita Lulu nadaba contenta, inclinando su piquito amarillo para examinar cáscaras de coco secas, cañas y plantas flotantes." }
      ]
    },
    pose: "looking",
    expression: "curious"
  },
  {
    number: 21,
    part: "chapter_4",
    area_id: "brook_bridge",
    active_friend: "lulu",
    speakers: {
      vi: [
        { id: "p21s1", speaker: "lulu", text: "Tớ có ý này hay lắm!" },
        { id: "p21s2", speaker: "narrator", text: "Lulu vỗ cánh reo vang: Những cành lá rụng của đầm nước chính là kho báu để tụi mình đóng một cỗ xe trôi nổi!" }
      ],
      en: [
        { id: "p21s1", speaker: "lulu", text: "I have a wonderful idea!" },
        { id: "p21s2", speaker: "narrator", text: "Lulu flapped her wings with glee: Fallen leaves and reeds from the pond are treasures to build a floating carriage!" }
      ],
      "fr-FR": [
        { id: "p21s1", speaker: "lulu", text: "J'ai une idée géniale !" },
        { id: "p21s2", speaker: "narrator", text: "Lulu battit des ailes : Ces roseaux et feuilles flottantes sont des trésors pour créer notre carrosse sur l'eau !" }
      ],
      "es-ES": [
        { id: "p21s1", speaker: "lulu", text: "¡Tengo una idea genial!" },
        { id: "p21s2", speaker: "narrator", text: "Lulu batió las alitas con alegría: ¡Estas hojas y cañas caídas son tesoros para construir un carruaje flotante!" }
      ]
    },
    pose: "greeting",
    expression: "hopeful"
  },
  {
    number: 22,
    part: "chapter_4",
    area_id: "brook_bridge",
    active_friend: "lulu",
    speakers: {
      vi: [
        { id: "p22s1", speaker: "narrator", text: "Bằng sự sáng tạo tuyệt vời, Lulu tết cuống sen thành dây kéo, ghép vỏ dừa khô thành khoang thuyền nổi bồng bềnh và nhẹ tênh." }
      ],
      en: [
        { id: "p22s1", speaker: "narrator", text: "With bright creativity, Lulu braided lotus stems into towlines and fitted coconut husks into a buoyant, feather-light carriage." }
      ],
      "fr-FR": [
        { id: "p22s1", speaker: "narrator", text: "Avec ingéniosité, Lulu tressa des tiges de lotus en cordages et assembla les coques de coco en un carrosse ultra-léger." }
      ],
      "es-ES": [
        { id: "p22s1", speaker: "narrator", text: "Con gran ingenio, Lulu trenzó tallos de loto como cuerdas y unió cáscaras de coco en un carruaje liviano y flotante." }
      ]
    },
    pose: "using skill",
    expression: "focused"
  },
  {
    number: 23,
    part: "chapter_4",
    area_id: "brook_bridge",
    active_friend: "lulu",
    speakers: {
      vi: [
        { id: "p23s1", speaker: "narrator", text: "Chiếc Xe Thuyền Hoa Sen ra đời! Toàn bộ nhạc cụ, lồng đèn và chuông hội được chất gọn gàng, lướt êm ru trên dòng nước như mây trôi." }
      ],
      en: [
        { id: "p23s1", speaker: "narrator", text: "The Lotus Boat-Cart was born! Every instrument, lantern, and bell was neatly loaded, gliding smoothly over the water like clouds in the sky." }
      ],
      "fr-FR": [
        { id: "p23s1", speaker: "narrator", text: "Le Bateau-Carrosse de Lotus était né ! Tous les instruments et lanternes furent installés, glissant sur l'eau comme un nuage." }
      ],
      "es-ES": [
        { id: "p23s1", speaker: "narrator", text: "¡El Barco-Carruaje de Loto estaba listo! Todos los instrumentos y linternas se cargaron con suavidad, deslizándose como nubes en el agua." }
      ]
    },
    pose: "helping",
    expression: "pleased"
  },
  {
    number: 24,
    part: "chapter_4",
    area_id: "brook_bridge",
    active_friend: "lulu",
    speakers: {
      vi: [
        { id: "p24s1", speaker: "narrator", text: "Cả nhóm reo hò thán phục Lulu. Sáng tạo là khả năng biến những điều giản dị quanh ta thành những giải pháp hữu ích và diệu kỳ!" }
      ],
      en: [
        { id: "p24s1", speaker: "narrator", text: "The friends cheered in admiration. Creativity turns everyday gifts of nature into magical solutions that lift everyone up!" }
      ],
      "fr-FR": [
        { id: "p24s1", speaker: "narrator", text: "Tous acclamèrent Lulu avec émerveillement. La créativité transforme les dons simples de la nature en solutions magiques pour tous !" }
      ],
      "es-ES": [
        { id: "p24s1", speaker: "narrator", text: "Todos aplaudieron a Lulu con admiración. ¡La creatividad convierte las cosas sencillas de la naturaleza en soluciones mágicas!" }
      ]
    },
    pose: "celebrating",
    expression: "happy"
  },

  // Chapter 5: Tilo (Perseverance) - Pages 25-30
  {
    number: 25,
    part: "chapter_5",
    area_id: "old_oak",
    active_friend: "tilo",
    speakers: {
      vi: [
        { id: "p25s1", speaker: "narrator", text: "Nhóm bạn đã đến chân Cây Cổ Thụ Đom Đóm. Bậc thang rễ cây rêu phong uốn lượn hàng trăm tầng dẫn lên đài ngắm sao giữa trời đêm thăm thẳm." }
      ],
      en: [
        { id: "p25s1", speaker: "narrator", text: "The friends arrived at the base of the Great Firefly Oak. Giant mossy roots wound upwards like hundreds of stairs reaching toward the deep night sky." }
      ],
      "fr-FR": [
        { id: "p25s1", speaker: "narrator", text: "Les amis arrivèrent au pied du Grand Chêne aux Lucioles. Des racines moussues s'élevaient en spirale comme des centaines de marches vers la nuit." }
      ],
      "es-ES": [
        { id: "p25s1", speaker: "narrator", text: "Los amigos llegaron al pie del Gran Roble de las Luciérnagas. Raíces gigantes con musgo subían en cientos de peldaños hacia el cielo nocturno." }
      ]
    },
    pose: "looking",
    expression: "curious"
  },
  {
    number: 26,
    part: "chapter_5",
    area_id: "old_oak",
    active_friend: "tilo",
    speakers: {
      vi: [
        { id: "p26s1", speaker: "narrator", text: "Gió đêm se lạnh, đôi chân các bạn nhỏ bắt đầu thấm mệt sau một ngày dài di chuyển. Sóc Pip thở dốc nhìn lên tán cây cao vút." }
      ],
      en: [
        { id: "p26s1", speaker: "narrator", text: "A cool night breeze blew, and little paws grew weary after the long day. Pip sighed, looking up at the towering canopy high above." }
      ],
      "fr-FR": [
        { id: "p26s1", speaker: "narrator", text: "La brise nocturne fraîchit et les petites pattes se fatiguaient après une longue journée. Pip soupira en contemplant la cime majestueuse." }
      ],
      "es-ES": [
        { id: "p26s1", speaker: "narrator", text: "La brisa nocturna refrescó y las patitas se sintieron cansadas tras el largo día. Pip suspiró mirando la copa tan alta en el cielo." }
      ]
    },
    pose: "walking",
    expression: "worried"
  },
  {
    number: 27,
    part: "chapter_5",
    area_id: "old_oak",
    active_friend: "tilo",
    speakers: {
      vi: [
        { id: "p27s1", speaker: "tilo", text: "Từng bước, từng bước một!" },
        { id: "p27s2", speaker: "narrator", text: "Rùa Tilo mỉm cười điềm đạm với chiếc mai nâu vững chãi: Kiên trì chính là sức mạnh lớn nhất, không cần vội vã, chỉ cần không dừng lại!" }
      ],
      en: [
        { id: "p27s1", speaker: "tilo", text: "Step by step!" },
        { id: "p27s2", speaker: "narrator", text: "Turtle Tilo smiled serenely with a sturdy shell: Perseverance is our greatest strength. No need to rush, just don't stop!" }
      ],
      "fr-FR": [
        { id: "p27s1", speaker: "tilo", text: "Pas à pas, un pas après l'autre !" },
        { id: "p27s2", speaker: "narrator", text: "Tortue Tilo sourit sereinement avec sa solide carapace : La persévérance est notre plus grande force. Pas besoin de courir, avançons ensemble !" }
      ],
      "es-ES": [
        { id: "p27s1", speaker: "tilo", text: "¡Paso a paso!" },
        { id: "p27s2", speaker: "narrator", text: "Tortuga Tilo sonrió con serenidad y su fuerte caparazón: ¡La constancia es nuestra mayor fuerza! No hace falta correr, solo no rendirse." }
      ]
    },
    pose: "smiling",
    expression: "hopeful"
  },
  {
    number: 28,
    part: "chapter_5",
    area_id: "old_oak",
    active_friend: "tilo",
    speakers: {
      vi: [
        { id: "p28s1", speaker: "narrator", text: "Tilo cõng Pip trên lưng, chậm rãi nhưng vững như bàn thạch. Mimi, Nori, Bobo và Lulu nắm tay nhau, bước theo nhịp thở đều đặn và kiên định." }
      ],
      en: [
        { id: "p28s1", speaker: "narrator", text: "Tilo carried Pip on his steady shell. Mimi, Nori, Bobo, and Lulu held hands, following the calm, rhythmic cadence step by step." }
      ],
      "fr-FR": [
        { id: "p28s1", speaker: "narrator", text: "Tilo porta Pip sur son dos robuste. Mimi, Nori, Bobo et Lulu se tinrent la main, suivant ce rythme paisible et assuré." }
      ],
      "es-ES": [
        { id: "p28s1", speaker: "narrator", text: "Tilo llevó a Pip sobre su caparazón seguro. Mimi, Nori, Bobo y Lulu se tomaron de las manos, siguiendo ese ritmo firme y tranquilo." }
      ]
    },
    pose: "using skill",
    expression: "focused"
  },
  {
    number: 29,
    part: "chapter_5",
    area_id: "old_oak",
    active_friend: "tilo",
    speakers: {
      vi: [
        { id: "p29s1", speaker: "narrator", text: "Từng bước một, cả năm người bạn đã chạm tới Đỉnh Cây Vĩ Đại! Cùng nhau, họ nâng cao Chiếc Đèn Lồng Sao Băng và chiếc chuông bạc lấp lánh." }
      ],
      en: [
        { id: "p29s1", speaker: "narrator", text: "Step by patient step, all five friends reached the Great Summit! Together, they raised high the luminous Star Lantern and the silver bell." }
      ],
      "fr-FR": [
        { id: "p29s1", speaker: "narrator", text: "Pas après pas, les cinq amis atteignirent enfin le Sommet Majestueux ! Ensemble, ils hissèrent bien haut la brillante Lanterne Étoile." }
      ],
      "es-ES": [
        { id: "p29s1", speaker: "narrator", text: "¡Paso a paso, los cinco amigos coronaron la Gran Cima! Juntos alzaron bien alto la radiante Linterna Estrella y la campanita de plata." }
      ]
    },
    pose: "helping",
    expression: "pleased"
  },
  {
    number: 30,
    part: "chapter_5",
    area_id: "old_oak",
    active_friend: "tilo",
    speakers: {
      vi: [
        { id: "p30s1", speaker: "narrator", text: "Khu vườn bừng sáng! Hàng vạn chú đom đóm rực rỡ thắp sáng trời đêm. Tiếng kèn của Nori, chiếc chuông của Bobo, cỗ xe của Lulu, bước nhảy của Mimi và sự kiên trì của Tilo hòa thành Bản Giao Hưởng Đom Đóm tuyệt mỹ!" }
      ],
      en: [
        { id: "p30s1", speaker: "narrator", text: "The entire garden burst into light! Thousands of fireflies illuminated the starlit sky. Nori's horn, Bobo's bell, Lulu's craft, Mimi's leap, and Tilo's perseverance blossomed into the Grand Firefly Symphony!" }
      ],
      "fr-FR": [
        { id: "p30s1", speaker: "narrator", text: "Tout le jardin s'illumina d'or ! Des milliers de lucioles dansèrent dans la nuit étoilée. La flûte de Nori, la clochette de Bobo, l'ingéniosité de Lulu, le bond de Mimi et la patience de Tilo formèrent la Grande Symphonie des Lucioles !" }
      ],
      "es-ES": [
        { id: "p30s1", speaker: "narrator", text: "¡Todo el jardín brilló en oro y estrellas! Miles de luciérnagas iluminaron la noche. La flauta de Nori, la campana de Bobo, el ingenio de Lulu, el salto de Mimi y la paciencia de Tilo se unieron en la Gran Sinfonía de las Luciérnagas!" }
      ]
    },
    pose: "celebrating",
    expression: "happy"
  }
];

const titles = {
  vi: "Đại Hội Đom Đóm & Bản Giao Hưởng Khu Vườn",
  en: "The Great Firefly Festival & Garden Symphony",
  "fr-FR": "La Fête des Lucioles & La Symphonie du Jardin",
  "es-ES": "El Gran Festival de Luciérnagas & La Sinfonía del Jardín"
};

// Generate stories per locale
for (const [lang, bookTitle] of Object.entries(titles)) {
  const story = {
    title: bookTitle,
    language: lang,
    main_id: "bobo", // primary anchor
    supporting_id: "pip",
    species: "all_friends",
    color: "golden",
    pages: pagesData.map((p) => ({
      number: p.number,
      part: p.part,
      area_id: p.area_id,
      move_reason: `Journey milestone page ${p.number}`,
      skill_used_by: [p.active_friend],
      segments: p.speakers[lang],
      illustration_prompt: `Original 2D gouache picture-book illustration, page ${p.number}, ${p.active_friend} and Pip, warm matte gouache textures, storybook garden, high resolution, child-friendly 5-7 aesthetic, no text.`,
      pose: p.pose,
      expression: p.expression
    }))
  };
  fs.writeFileSync(
    path.join(targetDir, `stories/${lang}.json`),
    JSON.stringify(story, null, 2),
    "utf-8"
  );
}

// Generate result.json
const result = {
  id: "festival-all-stars-demo",
  mode: "demo",
  input_name: "garden-all-stars.jpg",
  input_sha256: "e772c72e9dfa3840b37494f15d2a93c7d6e4b859e217a86f1e8e29bc570a2f1b",
  status: "complete",
  step: "audio",
  started_at: "2026-12-11T06:00:00.000000+00:00",
  finished_at: "2026-12-11T06:00:01.000000+00:00",
  main_id: "bobo",
  supporting_id: "pip",
  scan: {
    species: "dog",
    color: "brown",
    confidence: 1.0,
    reason: "AUTHORED FIVE-CHARACTER EPIC DEMO",
    ambiguous_color: false,
    bbox: []
  },
  character_file: "character.png",
  animation_file: null,
  illustrations: {},
  story_files: {
    en: "stories/en.json",
    "fr-FR": "stories/fr-FR.json",
    "es-ES": "stories/es-ES.json",
    vi: "stories/vi.json"
  },
  audio_file: "audio-manifest.json",
  viewer_file: "viewer.html",
  budget: {
    limit_usd: 4.0,
    estimated_committed_usd: 0,
    calls: 0,
    billing_authority: "provider dashboard; this app cannot observe other applications"
  },
  provenance: "AUTHORED 30-PAGE ALL-STARS EPIC DEMO"
};

fs.writeFileSync(
  path.join(targetDir, "result.json"),
  JSON.stringify(result, null, 2),
  "utf-8"
);

// Generate status.json
const status = {
  id: "festival-all-stars-demo",
  mode: "demo",
  input_name: "garden-all-stars.jpg",
  input_sha256: result.input_sha256,
  status: "complete",
  step: "complete",
  started_at: result.started_at,
  finished_at: result.finished_at
};
fs.writeFileSync(
  path.join(targetDir, "status.json"),
  JSON.stringify(status, null, 2),
  "utf-8"
);

// Generate character-meta.json
const charMeta = {
  mode: "demo",
  source: "Static product artwork, 5 garden friends all-stars edition",
  color_warning: "5-character grand festival edition"
};
fs.writeFileSync(
  path.join(targetDir, "character-meta.json"),
  JSON.stringify(charMeta, null, 2),
  "utf-8"
);

// Generate audio-manifest.json covering all 30 pages and 4 languages
const manifestPages = [];
for (const lang of ["en", "fr-FR", "es-ES", "vi"]) {
  for (let i = 1; i <= 30; i++) {
    const num = String(i).padStart(2, "0");
    const pData = pagesData[i - 1];
    const fullText = pData.speakers[lang].map((s) => s.text).join(" ");
    manifestPages.push({
      page: i,
      language: lang,
      text: fullText,
      spoken_text: fullText,
      file: `audio/${lang}/page-${num}.mp3`,
      duration: Math.max(4.5, Math.min(12, fullText.length / 14)),
      voices: ["espeak-fixture"],
      words: [],
      timing_source: "espeak_measured_word_events",
      alignment_coverage: 1.0,
      valid: true
    });
  }
}

const audioManifest = {
  mode: "demo",
  provider: "espeak_fixture", // triggers pristine OpenAI TTS playback in Reader!
  pages: manifestPages
};

fs.writeFileSync(
  path.join(targetDir, "audio-manifest.json"),
  JSON.stringify(audioManifest, null, 2),
  "utf-8"
);

console.log("Successfully created 30-page festival-all-stars-demo book!");
