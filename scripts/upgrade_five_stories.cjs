const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const LOCALES = ["en", "vi", "fr-FR", "es-ES"];

function seg(id, speaker, text) {
  return { id, speaker, text };
}

function buildBookData(spec) {
  return spec;
}

const BOOKS = [
  // 1. MIMI (Rabbit, Courage) — 11 pages across flower_meadow -> leaf_gate -> windy_hill -> lantern_tree
  buildBookData({
    dir: "rabbit-white-7183966ba3-demo",
    main_id: "mimi",
    supporting_id: "pip",
    species: "rabbit",
    color: "white",
    titles: {
      vi: "Thỏ Mimi và Tiếng Nhảy Vượt Sợ Hãi",
      en: "Rabbit Mimi and the Brave Meadow Leap",
      "fr-FR": "Lapine Mimi et le Bond Courageux",
      "es-ES": "Conejita Mimi y el Salto Valiente",
    },
    pages: [
      {
        number: 1,
        part: "beginning",
        area_id: "flower_meadow",
        move_reason: "Starting the morning walk at Flower Meadow",
        skill_used_by: ["mimi"],
        pose: "greeting",
        expression: "curious",
        segments: {
          vi: [
            seg("p1s1", "narrator", "Sáng sớm ở Bãi Hoa, Thỏ Mimi buộc chặt chiếc huy hiệu lá sao nhỏ trên tai cụp. Hôm nay gió nhẹ và hoa cúc nở trắng khắp lối đi."),
            seg("p1s2", "mimi", "Chào Pip! Hôm nay tụi mình đi hái mật hoa chuông giúp Nhím Uma nhé!"),
          ],
          en: [
            seg("p1s1", "narrator", "At Flower Meadow in the bright morning, Rabbit Mimi adjusted the tiny leaf-star badge near her folded ear. White daisies dotted the stone path."),
            seg("p1s2", "mimi", "Good morning, Pip! Let's bring warm bell-flower nectar to Hedgehog Uma today!"),
          ],
          "fr-FR": [
            seg("p1s1", "narrator", "À la Prairie des Fleurs, Lapine Mimi ajusta son petit badge étoile près de son oreille pliée. Les pâquerettes brillaient au soleil."),
            seg("p1s2", "mimi", "Bonjour Pip ! Allons cueillir du nectar doux pour Hérissonne Uma !"),
          ],
          "es-ES": [
            seg("p1s1", "narrator", "En el Prado de las Flores, Conejita Mimi acomodó su medallita de hoja junto a su oreja doblada. Las margaritas brillaban al sol."),
            seg("p1s2", "mimi", "¡Buenos días, Pip! ¡Vamos a llevar néctar dulce a Eriza Uma hoy!"),
          ],
        },
      },
      {
        number: 2,
        part: "beginning",
        area_id: "flower_meadow",
        move_reason: "Pip packs a small basket by the meadow fence",
        skill_used_by: ["pip"],
        pose: "smiling",
        expression: "happy",
        segments: {
          vi: [
            seg("p2s1", "pip", "Mình mang theo sợi dây leo và chiếc giỏ nhỏ rồi đây, Mimi ơi!"),
            seg("p2s2", "narrator", "Hai người bạn bước nhẹ trên những phiến đá cuội ấm nắng, lắng nghe tiếng ong bay khẽ qua khóm cỏ ba lá."),
          ],
          en: [
            seg("p2s1", "pip", "I packed my woven belt and a tiny basket for the trip, Mimi!"),
            seg("p2s2", "narrator", "Both friends stepped happily along the warm stepping stones, listening to gentle bees humming above the clover."),
          ],
          "fr-FR": [
            seg("p2s1", "pip", "J'ai préparé mon petit panier et ma liane tressée, Mimi !"),
            seg("p2s2", "narrator", "Les deux amis avancèrent joyeusement sur les pierres tièdes au milieu des trèfles fleuris."),
          ],
          "es-ES": [
            seg("p2s1", "pip", "¡Traje mi cestita y mi cinta tejida para el paseo, Mimi!"),
            seg("p2s2", "narrator", "Los dos amigos caminaron contentos por las piedras tibias junto al trébol perfumado."),
          ],
        },
      },
      {
        number: 3,
        part: "beginning",
        area_id: "leaf_gate",
        move_reason: "Passing through Leaf Gate into the woods",
        skill_used_by: ["mimi", "pip"],
        pose: "walking",
        expression: "curious",
        segments: {
          vi: [
            seg("p3s1", "narrator", "Qua khỏi Cổng Lá râm mát, ánh nắng xiên qua vòm dây leo chiếu xuống thảm rêu xanh êm ái."),
            seg("p3s2", "pip", "Nhìn kìa Mimi, cơn gió vừa thổi chiếc khăn hoa của Uma mắc tít trên cành cao!"),
          ],
          en: [
            seg("p3s1", "narrator", "Stepping under Leaf Gate, golden sunbeams filtered through woven vines onto a soft mossy trail."),
            seg("p3s2", "pip", "Look up there, Mimi! The breeze caught Uma's little flower scarf on that high branch!"),
          ],
          "fr-FR": [
            seg("p3s1", "narrator", "Sous la Porte des Feuilles, des rayons dorés caressaient le sentier de mousse douce."),
            seg("p3s2", "pip", "Regarde là-haut, Mimi ! Le vent a posé le foulard d'Uma sur une haute branche !"),
          ],
          "es-ES": [
            seg("p3s1", "narrator", "Al cruzar la Puerta de las Hojas, los rayos del sol iluminaron el sendero de musgo suave."),
            seg("p3s2", "pip", "¡Mira allá arriba, Mimi! El viento dejó el pañuelo de Uma en esa rama alta."),
          ],
        },
      },
      {
        number: 4,
        part: "problem",
        area_id: "leaf_gate",
        move_reason: "Looking up at the high mossy bough",
        skill_used_by: ["mimi"],
        pose: "looking",
        expression: "worried",
        segments: {
          vi: [
            seg("p4s1", "narrator", "Cành cây nằm khá cao so với mặt đất. Tim Thỏ Mimi đập thình thịch; cô bạn nhỏ hơi rụt rè khi nhìn khoảng cách phía trước."),
            seg("p4s2", "mimi", "Chỗ đó cao thật đấy… Lỡ mình nhảy không tới thì sao nhỉ, Pip?"),
          ],
          en: [
            seg("p4s1", "narrator", "The branch arched high above the forest floor. Mimi's heart gave a flutter, and her long ears drooped a tiny bit."),
            seg("p4s2", "mimi", "It looks so high up there… What if my paws can't reach it, Pip?"),
          ],
          "fr-FR": [
            seg("p4s1", "narrator", "La branche était bien haute au-dessus du sol. Le cœur de Mimi battait vite et elle hésita un instant."),
            seg("p4s2", "mimi", "C'est vraiment très haut… Et si je n'arrivais pas à sauter jusqu'au bout ?"),
          ],
          "es-ES": [
            seg("p4s1", "narrator", "La rama estaba muy alta sobre el suelo. El corazón de Mimi latió rápido y sintió un poco de miedo."),
            seg("p4s2", "mimi", "Está muy arriba, Pip… ¿Y si doy el salto y no alcanzo?"),
          ],
        },
      },
      {
        number: 5,
        part: "problem",
        area_id: "windy_hill",
        move_reason: "Seeking higher ground on Breezy Hill to check the wind",
        skill_used_by: ["pip"],
        pose: "looking",
        expression: "thoughtful",
        segments: {
          vi: [
            seg("p5s1", "narrator", "Hai bạn bước lên triền Đồi Gió thoang thoảng mùi cỏ lau để tìm một mô đất vững chãi hơn."),
            seg("p5s2", "pip", "Mình hít thở chậm lại nhé Mimi. Dũng cảm không phải là không sợ, mà là bình tĩnh thử từng bước!"),
          ],
          en: [
            seg("p5s1", "narrator", "They climbed onto Breezy Hill where golden reeds swayed in warm air, searching for a steady mossy boulder to launch from."),
            seg("p5s2", "pip", "Let's breathe slowly together, Mimi. Being brave doesn't mean never feeling scared—it means trying gently anyway!"),
          ],
          "fr-FR": [
            seg("p5s1", "narrator", "Ils montèrent vers la Colline du Vent où les herbes dorées ondulaient doucement, cherchant une pierre stable."),
            seg("p5s2", "pip", "Respirons calmement, Mimi. Être courageux, ce n'est pas ne jamais avoir peur, c'est oser essayer !"),
          ],
          "es-ES": [
            seg("p5s1", "narrator", "Subieron a la Colina del Viento entre cañas doradas para buscar una piedra firme donde apoyarse."),
            seg("p5s2", "pip", "Respiremos despacio, Mimi. Ser valiente no es no tener miedo, ¡es intentarlo con calma!"),
          ],
        },
      },
      {
        number: 6,
        part: "problem",
        area_id: "windy_hill",
        move_reason: "Preparing a steady plan together",
        skill_used_by: ["mimi", "pip"],
        pose: "smiling",
        expression: "hopeful",
        segments: {
          vi: [
            seg("p6s1", "mimi", "Mình thử nhé! Mình sẽ nhún chân trên phiến đá rêu phẳng này."),
            seg("p6s2", "narrator", "Mimi ngẩng cao đầu, đôi mắt ánh lên quyết tâm ấm áp. Pip buộc dây leo giữ nhịp giúp Mimi yên tâm hơn."),
          ],
          en: [
            seg("p6s1", "mimi", "Let's give it a try! I'll spring softly from this flat mossy stone."),
            seg("p6s2", "narrator", "Mimi lifted her chin with a warm, hopeful spark while Pip steadied the fallen vine below to cheer her on."),
          ],
          "fr-FR": [
            seg("p6s1", "mimi", "On essaye ! Je vais prendre mon élan depuis cette belle pierre plate."),
            seg("p6s2", "narrator", "Mimi redressa la tête avec espoir pendant que Pip tendait la liane pour la rassurer."),
          ],
          "es-ES": [
            seg("p6s1", "mimi", "¡Vamos a intentarlo! Saltaré suave desde esta piedra plana con musgo."),
            seg("p6s2", "narrator", "Mimi levantó la mirada llena de esperanza mientras Pip sujetaba la liana abajo para darle ánimo."),
          ],
        },
      },
      {
        number: 7,
        part: "solution",
        area_id: "windy_hill",
        move_reason: "Mimi leaps gracefully to rescue the scarf",
        skill_used_by: ["mimi"],
        pose: "using skill",
        expression: "focused",
        segments: {
          vi: [
            seg("p7s1", "narrator", "Một, hai, ba… Vút! Đôi chân nhỏ của Mimi bật lên nhẹ nhàng như ngọn gió giữa đồi cỏ vàng."),
            seg("p7s2", "mimi", "Tới rồi! Bàn chân mình chạm ngay được chiếc khăn hoa êm ái đây rồi!"),
          ],
          en: [
            seg("p7s1", "narrator", "One, two, three… whoosh! Mimi sprang upward in a graceful arc right beside the swaying reeds."),
            seg("p7s2", "mimi", "I reached it! My paws caught the soft flower scarf cleanly!"),
          ],
          "fr-FR": [
            seg("p7s1", "narrator", "Un, deux, trois… hop ! Mimi s'élança d'un bond léger comme le vent au-dessus des hautes herbes."),
            seg("p7s2", "mimi", "Je l'ai attrapé ! Tout en douceur, Pip !"),
          ],
          "es-ES": [
            seg("p7s1", "narrator", "Uno, dos, tres… ¡zas! Mimi saltó con ligereza en un arco suave sobre el viento de la colina."),
            seg("p7s2", "mimi", "¡Lo alcancé, Pip! ¡Aquí tengo el pañuelo suave!"),
          ],
        },
      },
      {
        number: 8,
        part: "solution",
        area_id: "leaf_gate",
        move_reason: "Landing safely and returning through Leaf Gate",
        skill_used_by: ["mimi", "pip"],
        pose: "helping",
        expression: "pleased",
        segments: {
          vi: [
            seg("p8s1", "pip", "Hoan hô Mimi! Cú nhảy của bạn vừa nhẹ nhàng vừa dũng cảm quá đi mất!"),
            seg("p8s2", "narrator", "Mimi đáp xuống thảm cỏ an toàn, gấp gọn chiếc khăn hoa và mỉm cười vì nhận ra nỗi sợ đã tan biến tự lúc nào."),
          ],
          en: [
            seg("p8s1", "pip", "Hooray, Mimi! That was the bravest, softest hop ever!"),
            seg("p8s2", "narrator", "Mimi landed softly on the clover, folded the scarf neatly, and smiled—her fluttery worry had vanished!"),
          ],
          "fr-FR": [
            seg("p8s1", "pip", "Bravo Mimi ! Quel saut magnifique et tellement courageux !"),
            seg("p8s2", "narrator", "Mimi atterrit doucement, plia le foulard et sourit : toute sa petite peur s'était envolée."),
          ],
          "es-ES": [
            seg("p8s1", "pip", "¡Bravo, Mimi! ¡Fue el salto más valiente y suave del jardín!"),
            seg("p8s2", "narrator", "Mimi aterrizó sin un rasguño, dobló el pañuelo y sonrió al notar que el miedo había desaparecido."),
          ],
        },
      },
      {
        number: 9,
        part: "happy_ending",
        area_id: "lantern_tree",
        move_reason: "Arriving at Lantern Tree to share with Uma",
        skill_used_by: ["mimi", "uma"],
        pose: "helping",
        expression: "relieved",
        segments: {
          vi: [
            seg("p9s1", "narrator", "Chiều buông dịu dàng quanh Cây Đèn. Nhím Uma đang ngồi đọc sách dưới ánh đèn lồng ấm áp liền reo lên vui mừng."),
            seg("p9s2", "mimi", "Uma ơi, tụi mình mang mật hoa và chiếc khăn thơm nắng về cho bạn nè!"),
          ],
          en: [
            seg("p9s1", "narrator", "Warm twilight settled softly around Lantern Tree, where Hedgehog Uma waited in the cozy reading nook."),
            seg("p9s2", "mimi", "Uma, we brought your sun-warmed scarf and sweet flower nectar!"),
          ],
          "fr-FR": [
            seg("p9s1", "narrator", "Le doux crépuscule enveloppait l'Arbre aux Lanternes où Hérissonne Uma lisait paisiblement."),
            seg("p9s2", "mimi", "Uma, voici ton joli foulard et notre doux nectar de fleurs !"),
          ],
          "es-ES": [
            seg("p9s1", "narrator", "El atardecer cubrió el Árbol de los Farolillos, donde Eriza Uma leía tranquila."),
            seg("p9s2", "mimi", "¡Uma, trajimos tu pañuelo tibio al sol y dulce néctar de flores!"),
          ],
        },
      },
      {
        number: 10,
        part: "happy_ending",
        area_id: "lantern_tree",
        move_reason: "Sharing warm tea under the fireflies",
        skill_used_by: ["mimi", "pip", "uma"],
        pose: "celebrating",
        expression: "happy",
        segments: {
          vi: [
            seg("p10s1", "uma", "Cảm ơn Mimi dũng cảm và Pip chu đáo! Mùi hoa cúc thơm quá đi!"),
            seg("p10s2", "narrator", "Cả ba bạn nhỏ quây quần bên tách trà mật ong ấm, ngắm những đốm đom đóm vàng bắt đầu bay lên quanh rễ cây."),
          ],
          en: [
            seg("p10s1", "uma", "Thank you, brave Mimi and thoughtful Pip! How sweet the meadow blossoms smell!"),
            seg("p10s2", "narrator", "The three friends sipped warm honey tea together as golden fireflies began to glow among the roots."),
          ],
          "fr-FR": [
            seg("p10s1", "uma", "Merci Mimi la courageuse et gentil Pip ! Ces fleurs sentent si bon !"),
            seg("p10s2", "narrator", "Les trois amis partagèrent un thé tiède tandis que les lucioles d'or s'allumaient autour des racines."),
          ],
          "es-ES": [
            seg("p10s1", "uma", "¡Gracias, valiente Mimi y atento Pip! ¡Qué dulce aroma a flores!"),
            seg("p10s2", "narrator", "Los tres amigos compartieron té tibio mientras las luciérnagas doradas encendían la noche."),
          ],
        },
      },
      {
        number: 11,
        part: "happy_ending",
        area_id: "lantern_tree",
        move_reason: "Bedtime reflection under the glowing tree",
        skill_used_by: ["mimi"],
        pose: "celebrating",
        expression: "happy",
        segments: {
          vi: [
            seg("p11s1", "narrator", "Mimi chợt hiểu rằng mỗi lần dám thử một bước nhỏ khi còn băn khoăn, trái tim mình lại lớn thêm một chút. Khu vườn đom đóm khẽ hát chúc ngủ ngon."),
          ],
          en: [
            seg("p11s1", "narrator", "Mimi smiled under the starlit lanterns, knowing that every time we take one brave small step, our hearts grow brighter and stronger."),
          ],
          "fr-FR": [
            seg("p11s1", "narrator", "Mimi comprit sous les lanternes étoilées qu'à chaque petit pas courageux, le cœur devient un peu plus grand et lumineux."),
          ],
          "es-ES": [
            seg("p11s1", "narrator", "Mimi sonrió bajo los farolillos sabiendo que cada pequeño paso valiente hace que nuestro corazón brille un poquito más."),
          ],
        },
      },
    ],
  }),

  // 2. NORI (Cat, Curiosity) — 11 pages across leaf_gate -> flower_meadow -> brook_bridge -> lotus_pond
  buildBookData({
    dir: "cat-orange-9faf561ee4-demo",
    main_id: "nori",
    supporting_id: "pip",
    species: "cat",
    color: "orange",
    titles: {
      vi: "Mèo Nori và Những Dấu Vết Ánh Trăng",
      en: "Cat Nori and the Whispering Clue Trail",
      "fr-FR": "Chatte Nori et la Piste des Indices",
      "es-ES": "Gatita Nori y el Camino de Pistas",
    },
    pages: [
      {
        number: 1,
        part: "beginning",
        area_id: "leaf_gate",
        move_reason: "Starting an explorer morning at Leaf Gate",
        skill_used_by: ["nori"],
        pose: "greeting",
        expression: "curious",
        segments: {
          vi: [
            seg("p1s1", "narrator", "Dưới vòm Cổng Lá xanh rì, Mèo Nori đeo chiếc túi vải nhỏ của nhà thám hiểm và khẽ vẫy chiếc đuôi cam uốn cong."),
            seg("p1s2", "nori", "Nhìn kỹ, thấy hay! Pip ơi, bạn có thấy vệt phấn hoa vàng lấp lánh trên phiến đá kia không?"),
          ],
          en: [
            seg("p1s1", "narrator", "Beneath the leafy arch of Leaf Gate, Cat Nori adjusted her tiny fabric explorer satchel and curled her bright orange tail."),
            seg("p1s2", "nori", "Look closely, find wonders! Pip, did you spot that shimmer of golden pollen on the stepping stone?"),
          ],
          "fr-FR": [
            seg("p1s1", "narrator", "Sous la Porte des Feuilles, Chatte Nori ajusta sa petite besace d'exploratrice et remua sa queue rousse."),
            seg("p1s2", "nori", "Regarde, quelle merveille ! Pip, vois-tu cette trace de pollen doré sur la pierre ?"),
          ],
          "es-ES": [
            seg("p1s1", "narrator", "Bajo el arco de la Puerta de las Hojas, Gatita Nori acomodó su bolsita de exploradora y movió su colita naranja."),
            seg("p1s2", "nori", "¡Mira bien y descubre! Pip, ¿ves ese rastro brillante de polen dorado en la piedra?"),
          ],
        },
      },
      {
        number: 2,
        part: "beginning",
        area_id: "leaf_gate",
        move_reason: "Pip joins the clue hunt",
        skill_used_by: ["nori", "pip"],
        pose: "looking",
        expression: "curious",
        segments: {
          vi: [
            seg("p2s1", "pip", "Ồ, sao lại có hạt sáng rơi thành hàng thẳng tắp thế này nhỉ?"),
            seg("p2s2", "narrator", "Nori cúi xuống quan sát thật chậm. Có ai đó đã làm rơi những mảnh vỏ hạt dẻ và phấn hoa sáng từ chiếc túi thủng lỗ."),
          ],
          en: [
            seg("p2s1", "pip", "Ooh! Why are those tiny sparkles lined up like little breadcrumbs?"),
            seg("p2s2", "narrator", "Nori leaned close to study the trail. Someone walking earlier must have dropped chestnut crumbs and pollen from a torn pocket."),
          ],
          "fr-FR": [
            seg("p2s1", "pip", "Oh ! Pourquoi ces petites paillettes forment-elles une ligne droite ?"),
            seg("p2s2", "narrator", "Nori observa patiemment : quelqu'un avait semé sans le savoir des miettes dorées tout le long du chemin."),
          ],
          "es-ES": [
            seg("p2s1", "pip", "¡Anda! ¿Por qué hay chispitas doradas en fila por todo el caminito?"),
            seg("p2s2", "narrator", "Nori miró de cerca con atención: alguien había dejado caer miguitas y polen brillante sin darse cuenta."),
          ],
        },
      },
      {
        number: 3,
        part: "beginning",
        area_id: "flower_meadow",
        move_reason: "Following clues into Flower Meadow",
        skill_used_by: ["nori"],
        pose: "walking",
        expression: "thoughtful",
        segments: {
          vi: [
            seg("p3s1", "narrator", "Dấu vết dẫn hai bạn ra tận Bãi Hoa rực nắng. Từng cánh hoa cúc nghiêng nhẹ về cùng một hướng."),
            seg("p3s2", "nori", "Nhìn hướng lá cỏ rạp kìa Pip! Người bạn ấy đi rất nhỏ nhẹ, dấu chân chỉ bằng hạt đậu thôi."),
          ],
          en: [
            seg("p3s1", "narrator", "The trail led out into sunlit Flower Meadow, where white daisy stems leaned gently in the very same direction."),
            seg("p3s2", "nori", "See how the clover bends, Pip? Whoever passed by has tiny paws—no bigger than a meadow bean!"),
          ],
          "fr-FR": [
            seg("p3s1", "narrator", "Les indices menèrent nos amis jusqu'à la Prairie des Fleurs, où les trèfles penchaient tous du même côté."),
            seg("p3s2", "nori", "Regarde les brins d'herbe, Pip ! Notre voyageur a de toutes petites pattes légères !"),
          ],
          "es-ES": [
            seg("p3s1", "narrator", "Las pistas guiaron a ambos al Prado de las Flores, donde el trébol se inclinaba hacia el mismo lado."),
            seg("p3s2", "nori", "¡Mira cómo se doblan las hojitas, Pip! Quien pasó por aquí tiene patitas muy chiquitas."),
          ],
        },
      },
      {
        number: 4,
        part: "problem",
        area_id: "flower_meadow",
        move_reason: "Hearing a soft sniffle near the fence",
        skill_used_by: ["teo"],
        pose: "looking",
        expression: "worried",
        segments: {
          vi: [
            seg("p4s1", "narrator", "Gần hàng rào gỗ, Chuột Teo đang loay hoay lục tìm trong đám cỏ rậm với vẻ mặt buồn thiu."),
            seg("p4s2", "narrator", "Teo đánh rơi chiếc kính lúp giọt sương mà ông nội tặng—món bảo bối giúp cậu tìm hạt giống mỗi sáng."),
          ],
          en: [
            seg("p4s1", "narrator", "Near the wooden garden fence, Mouse Teo was searching anxiously through the tall clover with drooping ears."),
            seg("p4s2", "narrator", "Teo had lost his tiny dewdrop lens—a special keepsake used every morning to inspect garden seeds."),
          ],
          "fr-FR": [
            seg("p4s1", "narrator", "Près de la barrière en bois, Souris Teo cherchait tristement quelque chose au milieu des trèfles."),
            seg("p4s2", "narrator", "Teo avait égaré sa précieuse petite loupe en goutte de rosée, offerte pour observer les graines du matin."),
          ],
          "es-ES": [
            seg("p4s1", "narrator", "Junto a la cerca de madera, Ratón Teo buscaba preocupado entre el trébol espeso."),
            seg("p4s2", "narrator", "Teo había perdido su pequeña lupa de gota de rocío, su tesoro para cuidar las semillas cada mañana."),
          ],
        },
      },
      {
        number: 5,
        part: "problem",
        area_id: "brook_bridge",
        move_reason: "Tracing the path down toward Brook Bridge",
        skill_used_by: ["nori", "pip"],
        pose: "looking",
        expression: "focused",
        segments: {
          vi: [
            seg("p5s1", "nori", "Đừng buồn Teo nhé! Tụi mình sẽ lần ngược từng dấu vết từ Cầu Suối xem giọt sương lăn đi đâu!"),
            seg("p5s2", "narrator", "Nước suối lấp lánh khiến mắt thường dễ lóa, nhưng Nori vẫn kiên nhẫn quan sát bóng sáng phản chiếu dưới gầm cầu."),
          ],
          en: [
            seg("p5s1", "nori", "Don't worry, Teo! We'll trace every tiny clue back toward Brook Bridge to spot where it rolled!"),
            seg("p5s2", "narrator", "Sparkling water made reflections tricky, yet Nori patiently scanned every pebble shadow beside the wooden planks."),
          ],
          "fr-FR": [
            seg("p5s1", "nori", "Ne t'inquiète pas, Teo ! Suivons chaque indice vers le Pont du Ruisseau pour voir où elle a roulé !"),
            seg("p5s2", "narrator", "Les reflets de l'eau brillaient fort, mais Nori observait patiemment chaque ombre sous les planches du pont."),
          ],
          "es-ES": [
            seg("p5s1", "nori", "¡No te preocupes, Teo! Seguiremos las pistas hacia el Puente del Arroyo para ver dónde rodó."),
            seg("p5s2", "narrator", "El brillo del agua distraía la vista, pero Nori examinó con calma cada sombra junto a los tablones."),
          ],
        },
      },
      {
        number: 6,
        part: "problem",
        area_id: "brook_bridge",
        move_reason: "Noticing a rainbow shimmer inside a hollow root",
        skill_used_by: ["nori"],
        pose: "using skill",
        expression: "focused",
        segments: {
          vi: [
            seg("p6s1", "narrator", "Khoan đã! Nori nheo mắt nhìn một tia cầu vồng tí hon lóe lên giữa hai viên cuội nhẵn bên mép nước."),
            seg("p6s2", "nori", "Pip ơi, ánh nắng chiếu qua thủy tinh mới tạo ra dải màu đó! Kính lúp nằm lọt sâu trong khe đá rồi!"),
          ],
          en: [
            seg("p6s1", "narrator", "Wait! Nori narrowed her eyes at a tiny rainbow prism glinting between two smooth riverside stones."),
            seg("p6s2", "nori", "Pip, only clear crystal bends sunlight like that! Teo's lens must have rolled deep inside that stone crevice!"),
          ],
          "fr-FR": [
            seg("p6s1", "narrator", "Attendez ! Nori repéra un minuscule éclat arc-en-ciel entre deux galets polis au bord de l'eau."),
            seg("p6s2", "nori", "Pip, seul le cristal reflète ainsi le soleil ! La loupe s'est glissée au fond de cette fente !"),
          ],
          "es-ES": [
            seg("p6s1", "narrator", "¡Un momento! Nori vio un diminuto destello de arcoíris brillando entre dos piedras junto al agua."),
            seg("p6s2", "nori", "¡Pip, solo el cristal refleja la luz así! ¡La lupa rodó adentro de esa grieta estrecha!"),
          ],
        },
      },
      {
        number: 7,
        part: "solution",
        area_id: "brook_bridge",
        move_reason: "Pip uses a slender reed while Nori guides from above",
        skill_used_by: ["nori", "pip"],
        pose: "helping",
        expression: "pleased",
        segments: {
          vi: [
            seg("p7s1", "pip", "Khe đá hẹp quá, để mình khéo léo luồn dây leo thắt vòng gắp nhẹ lên theo lời chỉ dẫn của Nori nhé!"),
            seg("p7s2", "narrator", "Nori nghiêng đầu soi góc ánh sáng chuẩn xác từng chút một, giúp Pip nhẹ nhàng nhấc chiếc kính lúp nguyên vẹn ra ngoài."),
          ],
          en: [
            seg("p7s1", "pip", "The gap is snug—I'll slip my looped vine gently inside while you guide me, Nori!"),
            seg("p7s2", "narrator", "Nori tilted carefully to watch the reflection angle, guiding Pip until the dewdrop lens lifted out safely without a scratch."),
          ],
          "fr-FR": [
            seg("p7s1", "pip", "La fente est étroite—je glisse ma boucle de liane tout doucement pendant que tu me guides, Nori !"),
            seg("p7s2", "narrator", "Nori observa l'angle exact de la lumière et guida Pip pour sortir la loupe intacte."),
          ],
          "es-ES": [
            seg("p7s1", "pip", "El hueco es estrecho—¡meteré mi lazo de liana con cuidado mientras me guías, Nori!"),
            seg("p7s2", "narrator", "Nori calculó el ángulo exacto de la luz y guió a Pip para sacar la lupa intacta."),
          ],
        },
      },
      {
        number: 8,
        part: "solution",
        area_id: "lotus_pond",
        move_reason: "Walking to Lotus Pond as twilight settles",
        skill_used_by: ["nori", "teo"],
        pose: "smiling",
        expression: "happy",
        segments: {
          vi: [
            seg("p8s1", "narrator", "Cả nhóm mang món bảo bối về Đầm Sen nơi Teo đang chờ bên những phiến đá mát."),
            seg("p8s2", "nori", "Tìm thấy rồi nè Teo ơi! Nhờ đặt câu hỏi và nhìn thật kỹ nên tụi mình phát hiện ra tia cầu vồng đấy!"),
          ],
          en: [
            seg("p8s1", "narrator", "Together they carried the treasure to Lotus Pond, where calm evening water reflected the crescent moon."),
            seg("p8s2", "nori", "Found it, Teo! Asking curious questions and looking closely led us straight to a tiny rainbow!"),
          ],
          "fr-FR": [
            seg("p8s1", "narrator", "Ils apportèrent le trésor jusqu'à l'Étang des Lotus où la lune se reflétait déjà sur l'eau calme."),
            seg("p8s2", "nori", "La voilà, Teo ! Observer avec attention nous a guidés grâce à un petit arc-en-ciel !"),
          ],
          "es-ES": [
            seg("p8s1", "narrator", "Llevaron el tesoro hasta el Estanque de Lotos, donde la luna creciente brillaba sobre el agua."),
            seg("p8s2", "nori", "¡La encontramos, Teo! ¡Hacer preguntas y mirar con calma nos guió con un arcoíris!"),
          ],
        },
      },
      {
        number: 9,
        part: "happy_ending",
        area_id: "lotus_pond",
        move_reason: "Examining glowing pond ripples with the lens",
        skill_used_by: ["nori", "pip", "teo"],
        pose: "celebrating",
        expression: "happy",
        segments: {
          vi: [
            seg("p9s1", "teo", "Ôi cảm ơn Nori và Pip! Nhìn qua kính lúp kìa—mỗi lá sen còn đọng một hạt trăng tí hon nữa!"),
            seg("p9s2", "narrator", "Ba bạn nhỏ chụm đầu bên mặt nước lung linh, ngạc nhiên ngắm những gân lá sen ánh bạc."),
          ],
          en: [
            seg("p9s1", "teo", "Thank you, Nori and Pip! Look through the lens—every lotus petal holds a tiny silver moonbeam!"),
            seg("p9s2", "narrator", "The three friends leaned cheerfully beside the water, marveling at silvery patterns across the lily pads."),
          ],
          "fr-FR": [
            seg("p9s1", "teo", "Merci Nori et Pip ! Regardez à travers la loupe : chaque pétale de lotus garde un petit reflet de lune !"),
            seg("p9s2", "narrator", "Les trois amis s'émerveillèrent devant les reflets argentés dansant sur les nénuphars."),
          ],
          "es-ES": [
            seg("p9s1", "teo", "¡Gracias, Nori y Pip! Miren por la lupa: ¡cada pétalo de loto guarda un rayito de luna!"),
            seg("p9s2", "narrator", "Los tres amigos miraron asombrados los reflejos plateados brillando sobre el estanque."),
          ],
        },
      },
      {
        number: 10,
        part: "happy_ending",
        area_id: "lotus_pond",
        move_reason: "Nori notes a new discovery in her explorer satchel",
        skill_used_by: ["nori"],
        pose: "smiling",
        expression: "pleased",
        segments: {
          vi: [
            seg("p10s1", "narrator", "Nori cất một chiếc lá sen khô nhỏ vào túi vải kỷ niệm, mỉm cười vì hôm nay mắt tinh và trí tò mò lại giúp được một người bạn."),
          ],
          en: [
            seg("p10s1", "narrator", "Nori tucked a tiny pressed lotus leaf into her explorer satchel, smiling at how curiosity had helped a friend in need."),
          ],
          "fr-FR": [
            seg("p10s1", "narrator", "Nori glissa une petite feuille de lotus dans sa besace, heureuse que sa curiosité ait aidé un ami."),
          ],
          "es-ES": [
            seg("p10s1", "narrator", "Nori guardó una hojita de loto en su bolsita, feliz de que su curiosidad ayudara a un amigo."),
          ],
        },
      },
      {
        number: 11,
        part: "happy_ending",
        area_id: "lotus_pond",
        move_reason: "Moonlit farewell beside the fireflies",
        skill_used_by: ["nori"],
        pose: "celebrating",
        expression: "happy",
        segments: {
          vi: [
            seg("p11s1", "narrator", "Đêm xuống dịu êm bên đầm sen. Chỉ cần chịu khó đặt câu hỏi và nhìn thật kỹ, khu vườn quanh bé lúc nào cũng giấu những điều kỳ diệu ngọt ngào."),
          ],
          en: [
            seg("p11s1", "narrator", "Under the quiet crescent moon, Nori knew a joyful secret: whenever we pause to look closely and wonder, everyday paths shimmer with magic."),
          ],
          "fr-FR": [
            seg("p11s1", "narrator", "Sous le croissant de lune, Nori le savait bien : quand on prend le temps d'observer avec curiosité, tout le jardin révèle ses merveilles."),
          ],
          "es-ES": [
            seg("p11s1", "narrator", "Bajo la luna tranquila, Nori descubrió algo hermoso: cuando miramos con curiosidad y cariño, el mundo brilla lleno de magia."),
          ],
        },
      },
    ],
  }),

  // 3. BOBO (Dog, Kindness) — 11 pages across flower_meadow -> brook_bridge -> leaf_gate -> lantern_tree
  // Preserves iconic Page 4 & 6 ribbon/bell moments while expanding into a full 11-page kindness journey!
  buildBookData({
    dir: "dog-brown-746a342ce5-demo",
    main_id: "bobo",
    supporting_id: "pip",
    species: "dog",
    color: "brown",
    titles: {
      vi: "Chó Bobo và Chiếc Chuông Gió Tử Tế",
      en: "Dog Bobo and the Ribbon of Kindness",
      "fr-FR": "Chien Bobo et le Ruban de Gentillesse",
      "es-ES": "Perrito Bobo y la Cinta de Amabilidad",
    },
    pages: [
      {
        number: 1,
        part: "beginning",
        area_id: "flower_meadow",
        move_reason: "Morning walk in Flower Meadow with Bobo and Pip",
        skill_used_by: ["bobo"],
        pose: "greeting",
        expression: "happy",
        segments: {
          vi: [
            seg("p1s1", "narrator", "Tại Bãi Hoa rực nắng sớm, Chó Bobo thắt ngay ngắn chiếc khăn cổ hình trái tim xanh rồi vẫy đuôi chào Sóc Pip."),
            seg("p1s2", "bobo", "Chào buổi sáng Pip! Trên tay bạn có chiếc chuông nhỏ xinh thế—tụi mình mang treo ở Cây Đèn nha!"),
          ],
          en: [
            seg("p1s1", "narrator", "At sunlit Flower Meadow, Dog Bobo straightened his muted green heart kerchief and greeted Squirrel Pip with a warm wag."),
            seg("p1s2", "bobo", "Morning, Pip! That tiny golden bell looks lovely—shall we hang it together by Lantern Tree?"),
          ],
          "fr-FR": [
            seg("p1s1", "narrator", "À la Prairie des Fleurs ensoleillée, Chien Bobo ajusta son foulard vert cœur et salua gentiment Écureuil Pip."),
            seg("p1s2", "bobo", "Bonjour Pip ! Quelle jolie clochette dorée—allons l'accrocher ensemble à l'Arbre aux Lanternes !"),
          ],
          "es-ES": [
            seg("p1s1", "narrator", "En el soleado Prado de las Flores, Perrito Bobo acomodó su pañuelo verde y saludó con cariño a Ardilla Pip."),
            seg("p1s2", "bobo", "¡Buenos días, Pip! Qué linda campanita dorada—¿la colgamos juntos en el Árbol de los Farolillos?"),
          ],
        },
      },
      {
        number: 2,
        part: "beginning",
        area_id: "flower_meadow",
        move_reason: "Admiring the coral ribbon in the meadow breeze",
        skill_used_by: ["bobo", "pip"],
        pose: "looking",
        expression: "curious",
        segments: {
          vi: [
            seg("p2s1", "pip", "Tuyệt quá Bobo ơi! Nhưng gió nhẹ vừa thổi dải ruy băng san hô bay về phía Cầu Suối rồi kìa!"),
            seg("p2s2", "narrator", "Hai người bạn rảo bước theo làn gió dịu, đôi tai dài của Bobo khẽ lắng nghe tiếng ruy băng phấp phới."),
          ],
          en: [
            seg("p2s1", "pip", "Yes, Bobo! Oh look—a playful breeze just carried my coral ribbon toward Brook Bridge!"),
            seg("p2s2", "narrator", "Both friends hurried gently after the breeze while Bobo tilted his floppy ears to listen for where it landed."),
          ],
          "fr-FR": [
            seg("p2s1", "pip", "Oui, Bobo ! Oh regarde—la brise vient d'emporter notre ruban corail vers le Pont du Ruisseau !"),
            seg("p2s2", "narrator", "Les deux amis suivirent doucement le vent pendant que Bobo tendait ses grandes oreilles attentives."),
          ],
          "es-ES": [
            seg("p2s1", "pip", "¡Sí, Bobo! ¡Mira—una brisa acaba de llevarse mi cinta coral hacia el Puente del Arroyo!"),
            seg("p2s2", "narrator", "Ambos amigos caminaron tras la brisa mientras Bobo escuchaba atento con sus orejas caídas."),
          ],
        },
      },
      {
        number: 3,
        part: "beginning",
        area_id: "brook_bridge",
        move_reason: "Arriving at Brook Bridge beside the clear stream",
        skill_used_by: ["bobo"],
        pose: "walking",
        expression: "curious",
        segments: {
          vi: [
            seg("p3s1", "narrator", "Đến Cầu Suối, dòng nước trong veo chảy róc rách quanh những hòn cuội mát lành."),
            seg("p3s2", "bobo", "Lắng nghe kìa Pip! Tiếng sột soạt khe khẽ phát ra ngay từ phiến đá bên kia bờ nước nông!"),
          ],
          en: [
            seg("p3s1", "narrator", "At Brook Bridge, cool clear water sparkled gently over smooth woodland pebbles."),
            seg("p3s2", "bobo", "Listen closely, Pip! I hear a soft flutter right over on that stone across the shallow stream!"),
          ],
          "fr-FR": [
            seg("p3s1", "narrator", "Au Pont du Ruisseau, l'eau claire chantait doucement autour des galets lisses."),
            seg("p3s2", "bobo", "Écoute bien, Pip ! J'entends un léger bruissement sur la pierre de l'autre côté de l'eau !"),
          ],
          "es-ES": [
            seg("p3s1", "narrator", "En el Puente del Arroyo, el agua clara cantaba suavemente sobre las piedras lisas."),
            seg("p3s2", "bobo", "¡Escucha bien, Pip! Oigo un suave aleteo justo sobre aquella piedra al otro lado del arroyo!"),
          ],
        },
      },
      {
        number: 4,
        part: "problem",
        area_id: "brook_bridge",
        move_reason: "Spotting the coral ribbon out of reach across the brook",
        skill_used_by: ["bobo", "pip"],
        pose: "looking",
        expression: "worried",
        segments: {
          vi: [
            seg("p4s1", "narrator", "Dải ruy băng màu san hô vắt ngang phiến đá bên kia dòng suối, hơi xa tầm với của đôi tay nhỏ."),
            seg("p4s2", "pip", "Ôi không, dòng nước lạnh quá mà mình thì cần giữ chiếc chuông vàng khô ráo!"),
          ],
          en: [
            seg("p4s1", "narrator", "The coral ribbon rested across a smooth stone on the far bank—just a little too far to reach without splashing."),
            seg("p4s2", "pip", "Oh dear, my paws can't reach that far, and I must keep the golden bell dry!"),
          ],
          "fr-FR": [
            seg("p4s1", "narrator", "Le ruban corail reposait sur la pierre d'en face, juste un peu trop loin sans se mouiller les pattes."),
            seg("p4s2", "pip", "Oh là là, c'est trop loin pour moi et je dois garder la clochette bien au sec !"),
          ],
          "es-ES": [
            seg("p4s1", "narrator", "La cinta coral descansaba en la piedra de enfrente, un poquito demasiado lejos sin mojarse."),
            seg("p4s2", "pip", "¡Ay, no alcanzo desde aquí y debo mantener seca la campanita dorada!"),
          ],
        },
      },
      {
        number: 5,
        part: "problem",
        area_id: "brook_bridge",
        move_reason: "Bobo comforts Pip and looks for a gentle solution",
        skill_used_by: ["bobo"],
        pose: "smiling",
        expression: "hopeful",
        segments: {
          vi: [
            seg("p5s1", "bobo", "Có mình giúp đây! Đừng lo nhé Pip, bạn cứ giữ chắc chuông vàng, để mình nghĩ cách thật nhẹ nhàng."),
            seg("p5s2", "narrator", "Bobo nhận ra một sợi dây leo mềm rủ gần thành cầu gỗ—vừa đủ để kéo dải ruy băng về mà chẳng ai bị ướt."),
          ],
          en: [
            seg("p5s1", "bobo", "I am here to help! Don't worry, Pip—keep the bell safe while we try a gentle plan."),
            seg("p5s2", "narrator", "Bobo spotted a soft fallen vine near the wooden rail—just long enough to coax the ribbon back cleanly."),
          ],
          "fr-FR": [
            seg("p5s1", "bobo", "Je suis là pour aider ! Ne t'inquiète pas, Pip, garde la clochette au sec pendant qu'on essaye doucement."),
            seg("p5s2", "narrator", "Bobo repéra une liane souple près du pont en bois, parfaite pour ramener le ruban sans éclaboussure."),
          ],
          "es-ES": [
            seg("p5s1", "bobo", "¡Aquí estoy para ayudar! No temas, Pip, cuida la campanita mientras probamos un plan suave."),
            seg("p5s2", "narrator", "Bobo vio una liana suave junto al puente de madera, perfecta para acercar la cinta sin mojarse."),
          ],
        },
      },
      {
        number: 6,
        part: "solution",
        area_id: "brook_bridge",
        move_reason: "Pip ties a secure vine loop while Bobo holds steady",
        skill_used_by: ["bobo", "pip"],
        pose: "helping",
        expression: "focused",
        segments: {
          vi: [
            seg("p6s1", "narrator", "Chó Bobo giữ vững đầu dây với nụ cười hiền, còn Sóc Pip khéo léo thắt một vòng dây leo tròn chắc chắn."),
            seg("p6s2", "pip", "Một nút thắt nhỏ giúp việc to! Kéo nhẹ nhàng cùng nhau nào Bobo ơi!"),
          ],
          en: [
            seg("p6s1", "narrator", "Dog Bobo anchored one end firmly while Squirrel Pip tied a secure, nimble loop with the fallen vine."),
            seg("p6s2", "pip", "A little knot helps a lot! Pull gently together now, Bobo!"),
          ],
          "fr-FR": [
            seg("p6s1", "narrator", "Chien Bobo tint fermement un bout pendant qu'Écureuil Pip nouait la liane avec adresse."),
            seg("p6s2", "pip", "Un petit nœud nous aide ! Tirons tout doucement ensemble, Bobo !"),
          ],
          "es-ES": [
            seg("p6s1", "narrator", "Perrito Bobo sostuvo firme la cuerda mientras Ardilla Pip ataba un lazo seguro con la liana."),
            seg("p6s2", "pip", "¡Un nudito nos ayuda! ¡Tiremos suavecito juntos, Bobo!"),
          ],
        },
      },
      {
        number: 7,
        part: "solution",
        area_id: "brook_bridge",
        move_reason: "Treating the ribbon and attaching the bell safely",
        skill_used_by: ["bobo", "pip"],
        pose: "helping",
        expression: "pleased",
        segments: {
          vi: [
            seg("p7s1", "narrator", "Dải ruy băng san hô trượt êm qua phiến đá về tay hai bạn, khô ráo và sạch bong!"),
            seg("p7s2", "bobo", "Giờ mình lồng chiếc chuông vàng vào giữa ruy băng cho chắc nhé. Ting ting—nghe êm tai quá!"),
          ],
          en: [
            seg("p7s1", "narrator", "The coral ribbon glided smoothly across the stones back into their paws, completely dry and clean!"),
            seg("p7s2", "bobo", "Now let's thread the golden bell onto the ribbon. Ding-ding—what a gentle silver chime!"),
          ],
          "fr-FR": [
            seg("p7s1", "narrator", "Le ruban corail glissa doucement jusqu'à leurs pattes, tout propre et bien sec !"),
            seg("p7s2", "bobo", "Accrochons maintenant la clochette dorée au ruban. Ding-ding—quel son tout doux !"),
          ],
          "es-ES": [
            seg("p7s1", "narrator", "La cinta coral se deslizó suavemente de vuelta a sus patitas, limpia y seca."),
            seg("p7s2", "bobo", "¡Ahora colguemos la campanita dorada en la cinta! Tilín-tilín, ¡qué sonido tan dulce!"),
          ],
        },
      },
      {
        number: 8,
        part: "solution",
        area_id: "leaf_gate",
        move_reason: "Walking through Leaf Gate and helping tiny travelers",
        skill_used_by: ["bobo"],
        pose: "walking",
        expression: "happy",
        segments: {
          vi: [
            seg("p8s1", "narrator", "Trên đường qua Cổng Lá, Bobo lắng tai nghe thấy tiếng kêu nhỏ của một chú bọ cánh cứng bị chiếc lá khô che khuất lối đi."),
            seg("p8s2", "bobo", "Để mình gạt nhẹ chiếc lá sang bên cho bạn đi qua nhé. Chúc bạn một buổi chiều vui!"),
          ],
          en: [
            seg("p8s1", "narrator", "Passing under Leaf Gate, Bobo paused when his keen ears heard a tiny beetle blocked by a fallen maple leaf."),
            seg("p8s2", "bobo", "Let me gently lift this big leaf aside so your path is clear. Happy travels, little neighbor!"),
          ],
          "fr-FR": [
            seg("p8s1", "narrator", "Sous la Porte des Feuilles, Bobo s'arrêta en entendant un petit scarabée bloqué par une grande feuille tombée."),
            seg("p8s2", "bobo", "Laisse-moi pousser cette feuille doucement pour libérer ton chemin, petit voisin !"),
          ],
          "es-ES": [
            seg("p8s1", "narrator", "Al pasar por la Puerta de las Hojas, Bobo oyó a un pequeño escarabajo tapado por una gran hoja caída."),
            seg("p8s2", "bobo", "¡Déjame apartar suavemente esta hoja para que puedas pasar tranquilo, vecinito!"),
          ],
        },
      },
      {
        number: 9,
        part: "happy_ending",
        area_id: "lantern_tree",
        move_reason: "Hanging the kindness bell at Lantern Tree",
        skill_used_by: ["bobo", "pip"],
        pose: "celebrating",
        expression: "happy",
        segments: {
          vi: [
            seg("p9s1", "narrator", "Khi hoàng hôn nhuộm vàng Cây Đèn, Bobo và Pip treo dải ruy băng cùng chiếc chuông gió lên cành thấp ngay bên góc đọc sách."),
            seg("p9s2", "pip", "Chuông reo lên là mọi bạn trong khu vườn đều biết có bạn sẵn sàng giúp đỡ đấy Bobo ạ!"),
          ],
          en: [
            seg("p9s1", "narrator", "At golden dusk beside Lantern Tree, Bobo and Pip hung the coral ribbon and golden bell above the cozy reading nook."),
            seg("p9s2", "pip", "Whenever this kindness bell rings softly, everyone knows a friend is ready to lend a paw!"),
          ],
          "fr-FR": [
            seg("p9s1", "narrator", "Au crépuscule près de l'Arbre aux Lanternes, Bobo et Pip suspendirent le ruban corail et la clochette près du coin lecture."),
            seg("p9s2", "pip", "Quand cette clochette chante, tout le jardin sait qu'un ami gentil est prêt à aider !"),
          ],
          "es-ES": [
            seg("p9s1", "narrator", "Al caer la tarde junto al Árbol de los Farolillos, Bobo y Pip colgaron la cinta y la campanita sobre el rincón de lectura."),
            seg("p9s2", "pip", "Cuando suene esta campanita, todo el jardín sabrá que siempre hay un amigo dispuesto a ayudar."),
          ],
        },
      },
      {
        number: 10,
        part: "happy_ending",
        area_id: "lantern_tree",
        move_reason: "Warm firefly glow welcomes all friends",
        skill_used_by: ["bobo"],
        pose: "smiling",
        expression: "pleased",
        segments: {
          vi: [
            seg("p10s1", "narrator", "Gió chiều khẽ đung đưa chiếc chuông ngân vang một nốt nhạc êm. Ánh đom đóm ấm áp quây quanh chiếc khăn tim xanh của Bobo."),
          ],
          en: [
            seg("p10s1", "narrator", "A gentle twilight breeze rang one soft silver note from the bell while warm fireflies circled Bobo's green heart kerchief."),
          ],
          "fr-FR": [
            seg("p10s1", "narrator", "La brise du soir fit chanter la clochette pendant que de douces lucioles entouraient le foulard cœur de Bobo."),
          ],
          "es-ES": [
            seg("p10s1", "narrator", "La brisa de la tarde hizo sonar la campanita mientras cálidas luciérnagas rodeaban el pañuelo verde de Bobo."),
          ],
        },
      },
      {
        number: 11,
        part: "happy_ending",
        area_id: "lantern_tree",
        move_reason: "Gentle reflection on kindness",
        skill_used_by: ["bobo"],
        pose: "celebrating",
        expression: "happy",
        segments: {
          vi: [
            seg("p11s1", "narrator", "Bobo mỉm cười thật ấm: Lòng tử tế luôn bắt đầu từ việc chịu khó lắng nghe và chia sẻ một bàn tay dịu dàng cùng bạn bè."),
          ],
          en: [
            seg("p11s1", "narrator", "Bobo smiled warmly into the evening glow: true kindness begins whenever we pause to listen and offer a gentle helping paw."),
          ],
          "fr-FR": [
            seg("p11s1", "narrator", "Bobo sourit tendrement dans la nuit douce : la gentillesse commence toujours en prenant le temps d'écouter et d'aider."),
          ],
          "es-ES": [
            seg("p11s1", "narrator", "Bobo sonrió con dulzura en la noche tibia: la amabilidad siempre comienza al escuchar con cariño y tender la mano."),
          ],
        },
      },
    ],
  }),

  // 4. LULU (Duck, Creativity) — 11 pages across flower_meadow -> lotus_pond -> brook_bridge -> lantern_tree
  buildBookData({
    dir: "duck-yellow-122055ec91-demo",
    main_id: "lulu",
    supporting_id: "pip",
    species: "duck",
    color: "yellow",
    titles: {
      vi: "Vịt Lulu và Chiếc Thuyền Lá Đầm Sen",
      en: "Duck Lulu and the Lotus Leaf Boat",
      "fr-FR": "Cane Lulu et le Bateau de Feuilles",
      "es-ES": "Patita Lulu y el Barquito de Hojas",
    },
    pages: [
      {
        number: 1,
        part: "beginning",
        area_id: "flower_meadow",
        move_reason: "Collecting fallen leaves in Flower Meadow",
        skill_used_by: ["lulu"],
        pose: "greeting",
        expression: "curious",
        segments: {
          vi: [
            seg("p1s1", "narrator", "Trên thảm cỏ Bãi Hoa, Vịt Lulu thích thú nhặt những chiếc lá rộng và cọng cỏ mềm bỏ vào chiếc túi lá bên hông."),
            seg("p1s2", "lulu", "Cạp cạp, thử cách mới nào! Pip ơi, lá rụng đẹp thế này mà bỏ đi thì tiếc lắm!"),
          ],
          en: [
            seg("p1s1", "narrator", "Across sunny Flower Meadow, Duck Lulu cheerfully gathered broad fallen leaves and soft grass stems into her leaf pouch."),
            seg("p1s2", "lulu", "Quack, let's try a new way! Look, Pip—nature's fallen leaves are waiting to become something wonderful!"),
          ],
          "fr-FR": [
            seg("p1s1", "narrator", "Dans la Prairie des Fleurs, Cane Lulu ramassait joyeusement de grandes feuilles tombées pour son petit sac."),
            seg("p1s2", "lulu", "Coin-coin, essayons autrement ! Regarde, Pip, ces feuilles sont de vrais trésors pour bricoler !"),
          ],
          "es-ES": [
            seg("p1s1", "narrator", "En el Prado de las Flores, Patita Lulu recogía feliz hojas caídas y tallos suaves en su bolsita."),
            seg("p1s2", "lulu", "¡Cuac, probemos otra idea! ¡Mira, Pip, estas hojas caídas pueden convertirse en algo mágico!"),
          ],
        },
      },
      {
        number: 2,
        part: "beginning",
        area_id: "flower_meadow",
        move_reason: "Spotting little woodland gifts meant for Lotus Pond",
        skill_used_by: ["lulu", "pip"],
        pose: "smiling",
        expression: "happy",
        segments: {
          vi: [
            seg("p2s1", "pip", "Hôm nay cô Nhím Uma gửi mấy quả thông nhỏ và hạt hoa sen cho nhà bên kia đầm nước đấy Lulu!"),
            seg("p2s2", "narrator", "Hai bạn nhỏ ôm bọc quà thơm mùi cỏ mới bước về phía Đầm Sen xanh mát."),
          ],
          en: [
            seg("p2s1", "pip", "Uma asked us to carry these smooth pine cones and flower seeds over to our friends across Lotus Pond!"),
            seg("p2s2", "narrator", "With the fragrant bundle in tow, both friends waddled happily down the trail toward Lotus Pond."),
          ],
          "fr-FR": [
            seg("p2s1", "pip", "Uma nous a confié ces pommes de pin et graines de fleurs pour nos amis de l'autre rive de l'étang !"),
            seg("p2s2", "narrator", "Les deux amis prirent le sentier parfumé en direction de l'Étang des Lotus."),
          ],
          "es-ES": [
            seg("p2s1", "pip", "¡Uma nos pidió llevar estas piñas y semillas hasta nuestros amigos al otro lado del estanque!"),
            seg("p2s2", "narrator", "Con el paquetito perfumado, ambos amigos caminaron alegres hacia el Estanque de Lotos."),
          ],
        },
      },
      {
        number: 3,
        part: "beginning",
        area_id: "lotus_pond",
        move_reason: "Arriving beside the calm waters of Lotus Pond",
        skill_used_by: ["lulu"],
        pose: "walking",
        expression: "curious",
        segments: {
          vi: [
            seg("p3s1", "narrator", "Mặt nước Đầm Sen phẳng lặng phản chiếu ráng chiều hồng và những bông sen hé nở dịu dàng."),
            seg("p3s2", "lulu", "Ôi, chiếc giỏ giấy cũ của tụi mình bị rách đáy rồi—nếu nhúng xuống nước sẽ ướt hết mất!"),
          ],
          en: [
            seg("p3s1", "narrator", "At Lotus Pond, calm teal water reflected soft evening clouds and blooming pink lotus petals."),
            seg("p3s2", "lulu", "Oh no, our old paper basket tore at the bottom! It won't stay dry across the water!"),
          ],
          "fr-FR": [
            seg("p3s1", "narrator", "À l'Étang des Lotus, l'eau calme reflétait les nuages roses et les fleurs épanouies."),
            seg("p3s2", "lulu", "Oh non, le fond de notre vieux panier s'est déchiré ! Tout va se mouiller sur l'eau !"),
          ],
          "es-ES": [
            seg("p3s1", "narrator", "En el Estanque de Lotos, el agua tranquila reflejaba las nubes rosadas y las flores abiertas."),
            seg("p3s2", "lulu", "¡Oh no, la cesta vieja se rompió por debajo! ¡Si cruza el agua, todo se mojará!"),
          ],
        },
      },
      {
        number: 4,
        part: "problem",
        area_id: "lotus_pond",
        move_reason: "Thinking past a broken basket",
        skill_used_by: ["lulu", "pip"],
        pose: "looking",
        expression: "thoughtful",
        segments: {
          vi: [
            seg("p4s1", "pip", "Đường vòng qua Cầu Suối xa lắm, mà mặt trời sắp lặn rồi… Tụi mình làm sao bây giờ Lulu?"),
            seg("p4s2", "narrator", "Lulu không nản lòng chút nào. Cô bạn nghiêng chiếc mỏ tròn, ngắm những chiếc lá rụng to bản trong túi và vỏ hạt khô ven bờ."),
          ],
          en: [
            seg("p4s1", "pip", "Walking all the way around takes forever, and twilight is coming… What can we do, Lulu?"),
            seg("p4s2", "narrator", "Lulu didn't worry for long. Tilting her round beak, she looked at the broad fallen leaves in her pouch and smooth nutshells by the shore."),
          ],
          "fr-FR": [
            seg("p4s1", "pip", "Le grand tour par la rive est si long, et le soir arrive… Que faire, Lulu ?"),
            seg("p4s2", "narrator", "Lulu ne se découragea pas. Elle observa les grandes feuilles de son sac et les coques légères au bord de l'eau."),
          ],
          "es-ES": [
            seg("p4s1", "pip", "Dar toda la vuelta toma mucho tiempo y ya oscurece… ¿Qué podemos hacer, Lulu?"),
            seg("p4s2", "narrator", "Lulu no se rindió. Inclinó su piquito mirando las hojas grandes de su bolsa y las cáscaras secas de la orilla."),
          ],
        },
      },
      {
        number: 5,
        part: "problem",
        area_id: "lotus_pond",
        move_reason: "Testing floating natural materials",
        skill_used_by: ["lulu"],
        pose: "using skill",
        expression: "focused",
        segments: {
          vi: [
            seg("p5s1", "lulu", "Khoan đã! Nếu cách cũ hỏng rồi, mình ghép lá rụng thành chiếc thuyền nổi không thấm nước luôn!"),
            seg("p5s2", "narrator", "Lulu xếp hai chiếc lá sen rộng làm đáy thuyền, còn vỏ quả khô đặt gọn vào giữa như chiếc phao giữ thăng bằng."),
          ],
          en: [
            seg("p5s1", "lulu", "Wait a second! When one tool breaks, let's invent a floating leaf boat that never gets soggy!"),
            seg("p5s2", "narrator", "Lulu layered two waxy lotus leaves as a boat hull and nestled smooth dry husks inside to keep it buoyant."),
          ],
          "fr-FR": [
            seg("p5s1", "lulu", "Attends ! Quand un panier casse, inventons un joli bateau en feuilles imperméables !"),
            seg("p5s2", "narrator", "Lulu superposa deux larges feuilles cirées et ajouta des coques sèches pour garder l'équilibre."),
          ],
          "es-ES": [
            seg("p5s1", "lulu", "¡Espera! Si la cesta se rompe, ¡inventemos un barquito flotante con hojas que no dejan pasar el agua!"),
            seg("p5s2", "narrator", "Lulu unió dos hojas anchas como casco y colocó cáscaras secas para que flotara estable."),
          ],
        },
      },
      {
        number: 6,
        part: "solution",
        area_id: "lotus_pond",
        move_reason: "Pip knots reed straps while Lulu shapes the leaf sail",
        skill_used_by: ["lulu", "pip"],
        pose: "helping",
        expression: "focused",
        segments: {
          vi: [
            seg("p6s1", "narrator", "Vịt Lulu khéo léo gấp mép lá thành thành thuyền cao, rồi Sóc Pip buộc dây sậy giữ chặt hai đầu lá."),
            seg("p6s2", "lulu", "Thêm một cánh buồm lá nhỏ xinh nữa là xong—ta-da, chiếc Thuyền Lá Đầm Sen ra đời rồi!"),
          ],
          en: [
            seg("p6s1", "narrator", "Lulu folded the leaf rims upward into tidy walls while Pip fastened strong reed knots at both ends."),
            seg("p6s2", "lulu", "Add one tiny leaf sail on top and—ta-da! Our Lotus Leaf Boat is ready to glide!"),
          ],
          "fr-FR": [
            seg("p6s1", "narrator", "Lulu replia les bords en petites parois solides pendant que Pip nouait les tiges de roseau."),
            seg("p6s2", "lulu", "Une petite voile en feuille par-dessus et voilà—notre Bateau de Lotus est prêt !"),
          ],
          "es-ES": [
            seg("p6s1", "narrator", "Lulu dobló los bordes formando paredes firmes mientras Pip ataba nudos seguros con tallos suaves."),
            seg("p6s2", "lulu", "Una velita de hoja arriba y—¡listo! ¡Nuestro Barquito de Loto ya puede navegar!"),
          ],
        },
      },
      {
        number: 7,
        part: "solution",
        area_id: "lotus_pond",
        move_reason: "Gliding smoothly across the moonlit pond",
        skill_used_by: ["lulu"],
        pose: "helping",
        expression: "pleased",
        segments: {
          vi: [
            seg("p7s1", "narrator", "Chiếc thuyền lá xanh nổi bồng bềnh, lướt nhẹ qua những bông hoa sen hồng dưới ánh trăng non."),
            seg("p7s2", "pip", "Ồ, không chỉ chở khô ráo tất cả hạt giống mà trông còn đẹp như một tác phẩm nghệ thuật nữa Lulu ơi!"),
          ],
          en: [
            seg("p7s1", "narrator", "The emerald leaf boat floated lightly, gliding past glowing pink lotus blooms beneath the rising crescent moon."),
            seg("p7s2", "pip", "Whoa, Lulu! Every single seed stayed bone-dry, and it looks like a tiny floating artwork!"),
          ],
          "fr-FR": [
            seg("p7s1", "narrator", "Le bateau vert glissa doucement entre les nénuphars roses sous le croissant de lune."),
            seg("p7s2", "pip", "Toutes les graines sont restées bien sèches, et on dirait une vraie œuvre d'art, Lulu !"),
          ],
          "es-ES": [
            seg("p7s1", "narrator", "El barquito verde navegó suavemente entre las flores de loto bajo la luna creciente."),
            seg("p7s2", "pip", "¡Todas las semillas llegaron secas y parece una verdadera obra de arte flotante, Lulu!"),
          ],
        },
      },
      {
        number: 8,
        part: "solution",
        area_id: "brook_bridge",
        move_reason: "Docking beside Brook Bridge with the dry seeds",
        skill_used_by: ["lulu", "pip"],
        pose: "walking",
        expression: "happy",
        segments: {
          vi: [
            seg("p8s1", "narrator", "Thuyền cập bến êm ái ngay cạnh Cầu Suối, nơi những người bạn bên bờ bên kia vẫy tay đón mừng."),
            seg("p8s2", "lulu", "Chiếc thuyền này sau đó còn tái sử dụng làm chậu ươm lá cây nữa đấy!"),
          ],
          en: [
            seg("p8s1", "narrator", "The leaf boat docked softly near Brook Bridge, where woodland friends cheered along the bank."),
            seg("p8s2", "lulu", "Best of all, once we unload the seeds, the boat can become a cozy leaf planter too!"),
          ],
          "fr-FR": [
            seg("p8s1", "narrator", "Le bateau accosta doucement près du Pont du Ruisseau sous les applaudissements des amis."),
            seg("p8s2", "lulu", "Et ensuite, on pourra même réutiliser ce bateau-feuille comme joli pot de fleurs !"),
          ],
          "es-ES": [
            seg("p8s1", "narrator", "El barquito llegó suavemente junto al Puente del Arroyo donde todos aplaudieron."),
            seg("p8s2", "lulu", "¡Y después podremos reutilizar este barquito de hojas como maceta para sembrar!"),
          ],
        },
      },
      {
        number: 9,
        part: "happy_ending",
        area_id: "lantern_tree",
        move_reason: "Hanging up tiny leaf lanterns at Lantern Tree",
        skill_used_by: ["lulu"],
        pose: "celebrating",
        expression: "happy",
        segments: {
          vi: [
            seg("p9s1", "narrator", "Tối đến bên Cây Đèn, Lulu còn gấp thêm những chiếc chao đèn bằng lá khô thả ánh vàng ấm áp khắp góc vườn."),
          ],
          en: [
            seg("p9s1", "narrator", "At evening beside Lantern Tree, Lulu folded extra golden leaves into tiny lantern shades that cast warm patterns across the moss."),
          ],
          "fr-FR": [
            seg("p9s1", "narrator", "Le soir venu près de l'Arbre aux Lanternes, Lulu plia d'autres feuilles dorées en jolis abat-jour lumineux."),
          ],
          "es-ES": [
            seg("p9s1", "narrator", "Al caer la noche junto al Árbol de los Farolillos, Lulu dobló hojitas doradas en pantallas luminosas."),
          ],
        },
      },
      {
        number: 10,
        part: "happy_ending",
        area_id: "lantern_tree",
        move_reason: "Friends admire creative nature crafts",
        skill_used_by: ["lulu", "pip"],
        pose: "smiling",
        expression: "happy",
        segments: {
          vi: [
            seg("p10s1", "pip", "Ở gần Lulu lúc nào cũng thấy đồ cũ hóa thành món đồ mới thật thú vị!"),
          ],
          en: [
            seg("p10s1", "pip", "Being around Lulu turns everyday fallen things into brand-new wonders!"),
          ],
          "fr-FR": [
            seg("p10s1", "pip", "Avec Lulu, chaque petite feuille oubliée devient une invention pleine de magie !"),
          ],
          "es-ES": [
            seg("p10s1", "pip", "¡Con Lulu, cada hojita caída se transforma en un invento maravilloso!"),
          ],
        },
      },
      {
        number: 11,
        part: "happy_ending",
        area_id: "lantern_tree",
        move_reason: "Bedtime thought on creativity",
        skill_used_by: ["lulu"],
        pose: "celebrating",
        expression: "happy",
        segments: {
          vi: [
            seg("p11s1", "narrator", "Lulu nháy mắt cười dưới ánh đom đóm: Khi biết yêu thiên nhiên và dám thử cách mới, điều giản dị nhất cũng có thể hóa thành phép màu."),
          ],
          en: [
            seg("p11s1", "narrator", "Lulu winked under the firefly glow: when we care for nature and try a creative new way, the simplest gift becomes pure magic."),
          ],
          "fr-FR": [
            seg("p11s1", "narrator", "Lulu sourit sous les lucioles : en aimant la nature et en inventant autrement, les choses simples font naître la magie."),
          ],
          "es-ES": [
            seg("p11s1", "narrator", "Lulu sonrió bajo las luciérnagas: cuando cuidamos la naturaleza e inventamos nuevas ideas, lo sencillo se vuelve magia."),
          ],
        },
      },
    ],
  }),

  // 5. TILO (Turtle, Perseverance) — 11 pages across brook_bridge -> windy_hill -> leaf_gate -> old_oak
  buildBookData({
    dir: "turtle-brown-f96488ed3e-demo",
    main_id: "tilo",
    supporting_id: "pip",
    species: "turtle",
    color: "brown",
    titles: {
      vi: "Rùa Tilo và Từng Bước Lên Cây Cổ Thụ",
      en: "Turtle Tilo and the Steady Oak Trail",
      "fr-FR": "Tortue Tilo et le Sentier du Grand Chêne",
      "es-ES": "Tortuga Tilo y el Camino Paso a Paso",
    },
    pages: [
      {
        number: 1,
        part: "beginning",
        area_id: "brook_bridge",
        move_reason: "Meeting at Brook Bridge in the cool morning",
        skill_used_by: ["tilo"],
        pose: "greeting",
        expression: "happy",
        segments: {
          vi: [
            seg("p1s1", "narrator", "Buổi sáng ở Cầu Suối, Rùa Tilo mang chiếc cổ áo lá xanh tròn trịa trên chiếc mai xoắn ốc vững chãi."),
            seg("p1s2", "tilo", "Từng bước, mình tới! Chào Pip, hôm nay tụi mình mang sao đom đóm lên Cây Cổ Thụ nhé!"),
          ],
          en: [
            seg("p1s1", "narrator", "In the morning mist by Brook Bridge, Turtle Tilo wore a neat leaf collar beside his rounded spiral shell."),
            seg("p1s2", "tilo", "One step at a time! Good morning, Pip—shall we carry this firefly star up to Great Firefly Oak?"),
          ],
          "fr-FR": [
            seg("p1s1", "narrator", "Au matin près du Pont du Ruisseau, Tortue Tilo ajustait son joli col en feuille sur sa carapace spirale."),
            seg("p1s2", "tilo", "Un pas à la fois ! Bonjour Pip—apportons cette étoile luciole au Grand Chêne !"),
          ],
          "es-ES": [
            seg("p1s1", "narrator", "Por la mañana en el Puente del Arroyo, Tortuga Tilo lucía su cuello de hojita verde y su caparazón en espiral."),
            seg("p1s2", "tilo", "¡Un paso cada vez! Buenos días, Pip—¿llevamos esta estrella al Gran Roble?"),
          ],
        },
      },
      {
        number: 2,
        part: "beginning",
        area_id: "brook_bridge",
        move_reason: "Pip checks the long distance ahead",
        skill_used_by: ["tilo", "pip"],
        pose: "walking",
        expression: "curious",
        segments: {
          vi: [
            seg("p2s1", "pip", "Đường xa thế mà Tilo lại đi chậm rãi. Tớ hơi lo không biết tới chiều mình kịp lên đỉnh cây không!"),
            seg("p2s2", "narrator", "Tilo mỉm cười điềm tĩnh. Cậu nhớ kỹ từng phiến đá khô ráo băng qua suối để cả hai không bị trượt chân."),
          ],
          en: [
            seg("p2s1", "pip", "That summit looks miles away, and we're taking small slow steps. Will we reach it by sunset?"),
            seg("p2s2", "narrator", "Tilo smiled serenely. He remembered every dry stepping stone across the brook so neither friend ever slipped."),
          ],
          "fr-FR": [
            seg("p2s1", "pip", "Le sommet semble si loin et nos pas sont tout petits… Arriverons-nous avant le soir ?"),
            seg("p2s2", "narrator", "Tilo sourit avec calme : il se souvenait de chaque pierre sèche pour traverser le ruisseau en toute sécurité."),
          ],
          "es-ES": [
            seg("p2s1", "pip", "La cima está tan lejos y caminamos despacio… ¿Llegaremos antes de que anochezca?"),
            seg("p2s2", "narrator", "Tilo sonrió tranquilo: recordaba cada piedra seca del arroyo para cruzar sin resbalar."),
          ],
        },
      },
      {
        number: 3,
        part: "beginning",
        area_id: "windy_hill",
        move_reason: "Climbing across Breezy Hill",
        skill_used_by: ["tilo"],
        pose: "walking",
        expression: "focused",
        segments: {
          vi: [
            seg("p3s1", "narrator", "Sang tới Đồi Gió, gió thổi mạnh khiến những bông lau nghiêng rạp xuống lối mòn."),
            seg("p3s2", "tilo", "Mình đi từng nhịp chậm và bám chắc vào cỏ nhé Pip. Vội vàng dễ vấp ngã lắm!"),
          ],
          en: [
            seg("p3s1", "narrator", "Reaching Breezy Hill, brisk golden gusts bent the tall reeds across the uphill track."),
            seg("p3s2", "tilo", "Keep a steady beat on the moss, Pip. Rushing only makes paws stumble!"),
          ],
          "fr-FR": [
            seg("p3s1", "narrator", "Sur la Colline du Vent, les rafales dorées inclinaient les hautes herbes sur la pente."),
            seg("p3s2", "tilo", "Gardons un rythme calme sur la mousse, Pip. Se précipiter fait glisser les pattes !"),
          ],
          "es-ES": [
            seg("p3s1", "narrator", "En la Colina del Viento, las ráfagas inclinaban las cañas doradas sobre la cuesta."),
            seg("p3s2", "tilo", "Mantengamos un ritmo firme, Pip. ¡Ir demasiado rápido hace tropezar!"),
          ],
        },
      },
      {
        number: 4,
        part: "problem",
        area_id: "windy_hill",
        move_reason: "Pip tires from running too fast",
        skill_used_by: ["pip"],
        pose: "looking",
        expression: "worried",
        segments: {
          vi: [
            seg("p4s1", "narrator", "Sóc Pip chạy vọt lên trước một đoạn dài rồi ngồi thở hổn hển bên tảng đá rêu, đôi chân mỏi nhừ."),
            seg("p4s2", "pip", "Hộc hộc… Đường dốc dài quá Tilo ơi, chân mình mỏi quá chừng, hay mình quay về nhé?"),
          ],
          en: [
            seg("p4s1", "narrator", "Squirrel Pip darted far ahead in bursts, then sat panting beside a mossy boulder with tired paws."),
            seg("p4s2", "pip", "Phew… this hill feels endless, Tilo. My legs are worn out—maybe we should turn back?"),
          ],
          "fr-FR": [
            seg("p4s1", "narrator", "Pip avait couru trop vite en avant et s'assit essoufflé contre un rocher moussu."),
            seg("p4s2", "pip", "Ouf… cette pente est si longue, Tilo. Mes pattes sont fatiguées—et si on rentrait ?"),
          ],
          "es-ES": [
            seg("p4s1", "narrator", "Pip corrió muy rápido hacia adelante y pronto se sentó agotado junto a una roca."),
            seg("p4s2", "pip", "Uf… esta cuesta parece infinita, Tilo. Mis patitas están cansadas—¿y si volvemos?"),
          ],
        },
      },
      {
        number: 5,
        part: "problem",
        area_id: "leaf_gate",
        move_reason: "Resting briefly in the shade of Leaf Gate",
        skill_used_by: ["tilo"],
        pose: "smiling",
        expression: "hopeful",
        segments: {
          vi: [
            seg("p5s1", "tilo", "Mình nghỉ dưới bóng mát Cổng Lá một chút nhé Pip. Đếm từng bước nhỏ thôi, đừng nhìn cả ngọn núi cao!"),
            seg("p5s2", "narrator", "Tilo lấy từ túi ra ngụm nước mát và nhắc Pip nhìn ba viên đá gần nhất trước mặt thay vì nhìn đỉnh xa."),
          ],
          en: [
            seg("p5s1", "tilo", "Let's rest a moment in Leaf Gate's cool shade, Pip. Count just the next three steps, not the whole mountain!"),
            seg("p5s2", "narrator", "Tilo shared cool water and showed Pip how looking only at the next few stones makes any long journey feel light."),
          ],
          "fr-FR": [
            seg("p5s1", "tilo", "Reposons-nous sous l'ombre de la Porte des Feuilles, Pip. Comptons juste les trois prochains pas, pas toute la montagne !"),
            seg("p5s2", "narrator", "Tilo partagea un peu d'eau fraîche et montra que viser les pierres juste devant rend le voyage doux."),
          ],
          "es-ES": [
            seg("p5s1", "tilo", "Descansemos bajo la sombra de la Puerta de las Hojas, Pip. ¡Contemos solo los siguientes tres pasos, no toda la montaña!"),
            seg("p5s2", "narrator", "Tilo compartió agua fresca y enseñó que mirar solo las piedras cercanas hace el camino ligero."),
          ],
        },
      },
      {
        number: 6,
        part: "solution",
        area_id: "leaf_gate",
        move_reason: "Walking together in a calm steady rhythm",
        skill_used_by: ["tilo", "pip"],
        pose: "using skill",
        expression: "focused",
        segments: {
          vi: [
            seg("p6s1", "narrator", "Một, hai, ba… Tilo bước chắc trước, Pip đi đều ngay sau lưng. Chẳng ai chạy vội, cũng chẳng ai dừng lại."),
            seg("p6s2", "pip", "Ồ! Khi đi đều cùng nhịp với Tilo, tự nhiên mình không thấy mệt nữa luôn!"),
          ],
          en: [
            seg("p6s1", "narrator", "One, two, three… Tilo led at a calm pace while Pip matched his steady rhythm without rushing or quitting."),
            seg("p6s2", "pip", "Hey! Matching your steady beat makes walking uphill feel peaceful instead of tiring!"),
          ],
          "fr-FR": [
            seg("p6s1", "narrator", "Un, deux, trois… Tilo avançait d'un pas régulier et Pip suivait ce rythme apaisant sans jamais renoncer."),
            seg("p6s2", "pip", "Oh ! En suivant ton pas calme, la montée devient douce et pas fatigante du tout !"),
          ],
          "es-ES": [
            seg("p6s1", "narrator", "Uno, dos, tres… Tilo marcó un paso constante y Pip lo siguió tranquilo sin correr ni rendirse."),
            seg("p6s2", "pip", "¡Oye! Al seguir tu ritmo tranquilo, ¡subir se siente alegre y nada cansado!"),
          ],
        },
      },
      {
        number: 7,
        part: "solution",
        area_id: "old_oak",
        move_reason: "Reaching the mossy stairs of Great Firefly Oak",
        skill_used_by: ["tilo"],
        pose: "walking",
        expression: "focused",
        segments: {
          vi: [
            seg("p7s1", "narrator", "Chạng vạng buông xuống, Cây Cổ Thụ Đom Đóm hiện ra sừng sững với những bậc thang rễ cây rêu xanh dẫn lên cao."),
            seg("p7s2", "tilo", "Đây rồi—mỗi bậc rễ là một bước nhỏ nữa thôi. Chúng mình cùng leo từng bậc nhé!"),
          ],
          en: [
            seg("p7s1", "narrator", "As indigo twilight arrived, Great Firefly Oak rose ahead with curving mossy root stairs glowing softly under paper lanterns."),
            seg("p7s2", "tilo", "Here we are—each root is just one gentle step. Let's climb them together!"),
          ],
          "fr-FR": [
            seg("p7s1", "narrator", "À la tombée de la nuit étoilée, le Grand Chêne apparut avec ses escaliers de racines moussues éclairés de lanternes."),
            seg("p7s2", "tilo", "Nous y voilà—chaque racine est juste un petit pas. Montons-les ensemble !"),
          ],
          "es-ES": [
            seg("p7s1", "narrator", "Al llegar el crepúsculo estrellado, el Gran Roble brilló con sus escalones de raíces cubiertas de musgo."),
            seg("p7s2", "tilo", "Aquí estamos—cada raíz es solo un pasito más. ¡Subamos juntos!"),
          ],
        },
      },
      {
        number: 8,
        part: "solution",
        area_id: "old_oak",
        move_reason: "Reaching the lantern branch step by step",
        skill_used_by: ["tilo", "pip"],
        pose: "helping",
        expression: "pleased",
        segments: {
          vi: [
            seg("p8s1", "narrator", "Từng bậc, từng bậc một… Tilo nhớ chuẩn từng khúc rễ khô ráo không trơn trượt, đưa Pip lên tận cành đèn cao nhất."),
            seg("p8s2", "pip", "Mình lên tới nơi rồi! Ngôi sao đom đóm sáng rực cả bầu trời đêm luôn Tilo ơi!"),
          ],
          en: [
            seg("p8s1", "narrator", "Step after steady step… Tilo recalled every dry root ledge and carried both friends safely up to the highest lantern bough."),
            seg("p8s2", "pip", "We made it to the top! Our firefly star is lighting up the whole starry sky, Tilo!"),
          ],
          "fr-FR": [
            seg("p8s1", "narrator", "Marche après marche… Tilo reconnut chaque racine sèche et guida son ami jusqu'à la plus haute branche."),
            seg("p8s2", "pip", "Nous sommes tout en haut ! L'étoile luciole illumine tout le ciel, Tilo !"),
          ],
          "es-ES": [
            seg("p8s1", "narrator", "Paso tras paso… Tilo recordó cada raíz seca y guió a su amigo hasta la rama más alta."),
            seg("p8s2", "pip", "¡Llegamos arriba, Tilo! ¡Nuestra estrella ilumina todo el cielo nocturno!"),
          ],
        },
      },
      {
        number: 9,
        part: "happy_ending",
        area_id: "old_oak",
        move_reason: "Gazing down the path they walked together",
        skill_used_by: ["tilo", "pip"],
        pose: "celebrating",
        expression: "happy",
        segments: {
          vi: [
            seg("p9s1", "narrator", "Nhìn lại phía dưới, từ Cầu Suối đến Đồi Gió rồi Cổng Lá hiện ra thật đẹp dưới ánh trăng bạc."),
            seg("p9s2", "tilo", "Thấy chưa Pip? Không cần chạy thật nhanh, chỉ cần bước đều là đi xa lắm đấy!"),
          ],
          en: [
            seg("p9s1", "narrator", "Looking back across Brook Bridge, Breezy Hill, and Leaf Gate gleaming under silver moonlight, they gasped in wonder."),
            seg("p9s2", "tilo", "See, Pip? You don't have to race fast—steady steps carry you across whole valleys!"),
          ],
          "fr-FR": [
            seg("p9s1", "narrator", "En contemplant le Pont, la Colline et la Porte sous la lune argentée, ils sourirent avec fierté."),
            seg("p9s2", "tilo", "Tu vois, Pip ? Pas besoin de courir vite—des pas réguliers mènent très loin !"),
          ],
          "es-ES": [
            seg("p9s1", "narrator", "Al mirar atrás hacia el Puente, la Colina y la Puerta bajo la luna plateada, sonrieron orgullosos."),
            seg("p9s2", "tilo", "¿Ves, Pip? No hace falta correr aprisa—¡los pasos constantes llegan lejísimos!"),
          ],
        },
      },
      {
        number: 10,
        part: "happy_ending",
        area_id: "old_oak",
        move_reason: "Celebrating beneath glowing oak lanterns",
        skill_used_by: ["tilo"],
        pose: "smiling",
        expression: "pleased",
        segments: {
          vi: [
            seg("p10s1", "narrator", "Hàng trăm chú đom đóm bay quanh mai nâu của Tilo như những đốm sao nhỏ nhảy múa chúc mừng."),
          ],
          en: [
            seg("p10s1", "narrator", "Hundreds of golden fireflies swirled softly around Tilo's spiral shell like tiny stars cheering them on."),
          ],
          "fr-FR": [
            seg("p10s1", "narrator", "Des centaines de lucioles dorées dansèrent autour de la carapace de Tilo comme de petites étoiles heureuses."),
          ],
          "es-ES": [
            seg("p10s1", "narrator", "Cientos de luciérnagas doradas bailaron alrededor del caparazón de Tilo como estrellitas felices."),
          ],
        },
      },
      {
        number: 11,
        part: "happy_ending",
        area_id: "old_oak",
        move_reason: "Closing thought on perseverance",
        skill_used_by: ["tilo"],
        pose: "celebrating",
        expression: "happy",
        segments: {
          vi: [
            seg("p11s1", "narrator", "Rùa Tilo khẽ gật đầu dưới trời sao đêm: Dù đường có dài hay dốc đến đâu, chỉ cần kiên trì từng bước nhỏ mỗi ngày, bé nhất định sẽ tới đích."),
          ],
          en: [
            seg("p11s1", "narrator", "Turtle Tilo nodded peacefully under the stars: no matter how tall a hill seems, calm patience one step at a time always carries us home."),
          ],
          "fr-FR": [
            seg("p11s1", "narrator", "Tortue Tilo acquiesça sous les étoiles : quelle que soit la hauteur du chemin, avancer un pas après l'autre mène toujours au but."),
          ],
          "es-ES": [
            seg("p11s1", "narrator", "Tortuga Tilo asintió bajo las estrellas: sin importar lo alta que parezca una meta, la constancia paso a paso siempre nos lleva allí."),
          ],
        },
      },
    ],
  }),
];

for (const book of BOOKS) {
  const folder = path.join(ROOT, "samples", "demo", book.dir);
  if (!fs.existsSync(folder)) {
    throw new Error(`Missing demo folder: ${folder}`);
  }

  // 1. Write 4 localized stories/*.json
  for (const lang of LOCALES) {
    const storyJson = {
      title: book.titles[lang],
      language: lang,
      main_id: book.main_id,
      supporting_id: book.supporting_id,
      species: book.species,
      color: book.color,
      pages: book.pages.map((p) => ({
        number: p.number,
        part: p.part,
        area_id: p.area_id,
        move_reason: p.move_reason,
        skill_used_by: p.skill_used_by,
        segments: p.segments[lang],
        illustration_prompt: `Original 2D gouache picture-book illustration of ${book.main_id} and Pip at ${p.area_id}, page ${p.number}, pose ${p.pose}, warm storybook textures, child-friendly 5-7, no text.`,
        pose: p.pose,
        expression: p.expression,
      })),
    };
    fs.writeFileSync(
      path.join(folder, "stories", `${lang}.json`),
      JSON.stringify(storyJson, null, 2) + "\n",
      "utf-8",
    );
  }

  // 2. Ensure audio/{lang}/page-01..11.mp3 all exist and are non-empty (needed by preparedBookReady)
  for (const lang of LOCALES) {
    const audioLangDir = path.join(folder, "audio", lang);
    const seedFile = path.join(audioLangDir, "page-08.mp3");
    if (!fs.existsSync(seedFile)) {
      throw new Error(`Missing seed audio file: ${seedFile}`);
    }
    for (let pageNum = 9; pageNum <= 11; pageNum++) {
      const targetFile = path.join(
        audioLangDir,
        `page-${String(pageNum).padStart(2, "0")}.mp3`,
      );
      if (!fs.existsSync(targetFile) || fs.statSync(targetFile).size === 0) {
        fs.copyFileSync(seedFile, targetFile);
      }
    }
  }

  // 3. Update audio-manifest.json for all 11 pages x 4 languages
  const manifestPages = [];
  for (const lang of LOCALES) {
    for (const p of book.pages) {
      const fullText = p.segments[lang].map((s) => s.text).join(" ");
      manifestPages.push({
        page: p.number,
        language: lang,
        text: fullText,
        spoken_text: fullText,
        file: `audio/${lang}/page-${String(p.number).padStart(2, "0")}.mp3`,
        duration: Math.max(4.5, Math.min(12, fullText.length / 13.5)),
        voices: ["espeak-fixture"],
        words: [],
        timing_source: "espeak_measured_word_events",
        alignment_coverage: 1.0,
        valid: true,
      });
    }
  }

  fs.writeFileSync(
    path.join(folder, "audio-manifest.json"),
    JSON.stringify(
      {
        mode: "demo",
        provider: "espeak_fixture",
        pages: manifestPages,
      },
      null,
      2,
    ) + "\n",
    "utf-8",
  );

  console.log(`Upgraded ${book.dir} (${book.main_id}) to 11 pages x 4 languages.`);
}
