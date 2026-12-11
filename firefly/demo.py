"""Hand-authored fixtures. Not an AI generation, species prediction or benchmark."""

from __future__ import annotations

from .config import character
from .models import Page, Segment, Story

COLORS = {
    "white": ["white", "blanche", "blanco", "trắng"],
    "black": ["black", "noire", "negro", "đen"],
    "brown": ["brown", "brune", "marrón", "nâu"],
    "orange": ["orange", "rousse", "naranja", "cam"],
    "yellow": ["yellow", "jaune", "amarillo", "vàng"],
}
LANGS = ["en", "fr-FR", "es-ES", "vi"]

SKILLS = {
    "mimi": [
        "jumped onto a low stump and reached the ribbon",
        "a sauté sur une souche basse pour atteindre le ruban",
        "saltó a un tocón bajito y alcanzó la cinta",
        "nhảy lên gốc cây thấp và lấy được dải ruy băng",
    ],
    "nori": [
        "looked closely and spotted the ribbon beneath a leaf",
        "a regardé attentivement et repéré le ruban sous une feuille",
        "miró con atención y encontró la cinta bajo una hoja",
        "nhìn kỹ và tìm thấy dải ruy băng dưới chiếc lá",
    ],
    "bobo": [
        "listened carefully and followed the ribbon's soft rustle",
        "a écouté le bruissement du ruban pour le retrouver",
        "escuchó el suave susurro de la cinta y lo siguió",
        "lắng nghe tiếng sột soạt và tìm được dải ruy băng",
    ],
    "lulu": [
        "joined two fallen leaves into a scoop and lifted the ribbon",
        "a assemblé deux feuilles pour soulever le ruban",
        "unió dos hojas caídas y levantó la cinta con ellas",
        "ghép hai chiếc lá thành chiếc muỗng nhỏ để nhấc dải ruy băng",
    ],
    "tilo": [
        "remembered a dry path and reached the ribbon step by step",
        "a retrouvé le chemin sec pour atteindre le ruban",
        "recordó un camino seco y llegó hasta la cinta paso a paso",
        "nhớ lối đi khô ráo và từng bước đến chỗ dải ruy băng",
    ],
}


def fixture_story(main_id: str, color: str, language: str, world: dict) -> Story:
    idx = LANGS.index(language)
    main = character(main_id, world)
    support = character("pip", world)
    m = main["locales"][language]["name"]
    s = support["locales"][language]["name"]
    meadow = next(a for a in world["areas"] if a["id"] == "flower_meadow")["locales"][language]["name"]
    bridge = next(a for a in world["areas"] if a["id"] == "brook_bridge")["locales"][language]["name"]
    skill = SKILLS[main_id][idx]
    color_word = COLORS[color][idx]
    if language == "en":
        title = "The Little Ribbon Adventure"
        texts = [
            [
                (
                    "narrator",
                    f"At {meadow}, {m} admired a bright ribbon. {m} was {color_word}. {s} brought a tiny bell.",
                )
            ],
            [
                (main_id, main["locales"][language]["slogan"]),
                ("narrator", f"{m} and {s} wanted to hang the bell from the ribbon."),
            ],
            [
                (
                    "narrator",
                    f"Whoosh! A breeze carried the ribbon toward {bridge}. The two friends followed it to bring their ribbon back.",
                )
            ],
            [
                (
                    "narrator",
                    f"At {bridge}, the ribbon lay just out of reach. {s} found a fallen vine. Together, they thought of a gentle plan.",
                )
            ],
            [("narrator", f"{m} {skill}. Now the friends could bring their ribbon home.")],
            [
                ("pip", support["locales"][language]["slogan"]),
                (
                    "narrator",
                    f"{s} tied a secure vine loop around the ribbon and bell. Nothing could slip away now.",
                ),
            ],
            [
                (
                    "narrator",
                    f"They returned to {meadow} to hang their little bell. {m} held the ribbon while {s} fastened the loop.",
                )
            ],
            [
                (
                    "narrator",
                    f"Ting, ting! The little bell sang in the breeze. {m} and {s} smiled. Their different talents had made one lovely thing together.",
                )
            ],
        ]
    elif language == "vi":
        title = "Cuộc phiêu lưu của dải ruy băng"
        texts = [
            [
                (
                    "narrator",
                    f"Ở {meadow}, {m} ngắm dải ruy băng xinh xắn. {m} có màu {color_word}. {s} mang đến một chiếc chuông bé xíu.",
                )
            ],
            [
                (main_id, main["locales"][language]["slogan"]),
                ("narrator", f"{m} và {s} muốn treo chuông lên dải ruy băng."),
            ],
            [
                (
                    "narrator",
                    f"Vù! Một cơn gió cuốn dải ruy băng về phía {bridge}. Hai bạn đi theo để mang dải ruy băng về.",
                )
            ],
            [
                (
                    "narrator",
                    f"Ở {bridge}, dải ruy băng nằm ngoài tầm với. {s} tìm được một sợi dây leo đã rụng. Hai bạn cùng nghĩ cách lấy lại dải ruy băng.",
                )
            ],
            [("narrator", f"{m} {skill}. Giờ hai bạn đã có thể mang dải ruy băng về nhà.")],
            [
                ("pip", support["locales"][language]["slogan"]),
                (
                    "narrator",
                    f"{s} dùng dây leo thắt một vòng chắc chắn quanh dải ruy băng và chiếc chuông. Chúng sẽ không tuột nữa.",
                ),
            ],
            [
                (
                    "narrator",
                    f"Hai bạn trở về {meadow} để treo chiếc chuông nhỏ. {m} giữ dải ruy băng còn {s} buộc vòng dây.",
                )
            ],
            [
                (
                    "narrator",
                    f"Leng keng! Chiếc chuông nhỏ ngân trong gió. {m} và {s} mỉm cười. Mỗi bạn góp một tài năng, cùng làm nên điều thật đẹp.",
                )
            ],
        ]
    elif language == "fr-FR":
        title = "L’aventure du petit ruban"
        texts = [
            [
                (
                    "narrator",
                    f"À {meadow}, {m} admirait un joli ruban. Sa couleur était {color_word}. {s} apportait une toute petite clochette.",
                )
            ],
            [
                (main_id, main["locales"][language]["slogan"]),
                ("narrator", f"{m} et {s} voulaient accrocher la clochette au ruban."),
            ],
            [
                (
                    "narrator",
                    f"Hou\u00a0! Une brise emporta le ruban vers {bridge}. Les deux amis le suivirent pour le rapporter.",
                )
            ],
            [
                (
                    "narrator",
                    f"À {bridge}, le ruban était hors de portée. {s} trouva une liane tombée. Ensemble, les deux amis cherchèrent une solution toute douce.",
                )
            ],
            [("narrator", f"{m} {skill}. Les deux amis pouvaient maintenant rapporter leur ruban.")],
            [
                ("pip", support["locales"][language]["slogan"]),
                (
                    "narrator",
                    f"{s} fit une boucle solide avec la liane autour du ruban et de la clochette. Plus rien ne pouvait glisser.",
                ),
            ],
            [
                (
                    "narrator",
                    f"Les deux amis revinrent à {meadow} pour accrocher leur clochette. {m} tenait le ruban pendant que {s} attachait la boucle.",
                )
            ],
            [
                (
                    "narrator",
                    f"Ding, ding\u00a0! La clochette chantait dans la brise. {m} et {s} souriaient. Leurs talents différents avaient créé une jolie chose, ensemble.",
                )
            ],
        ]
    else:
        title = "La aventura de la cinta"
        texts = [
            [
                (
                    "narrator",
                    f"En {meadow}, {m} miraba una bonita cinta. Su color era {color_word}. {s} traía una campanita.",
                )
            ],
            [
                (main_id, main["locales"][language]["slogan"]),
                ("narrator", f"{m} y {s} querían colgar la campanita de la cinta."),
            ],
            [
                (
                    "narrator",
                    f"¡Fuuu! Una brisa llevó la cinta hacia {bridge}. Los dos amigos la siguieron para traerla de vuelta.",
                )
            ],
            [
                (
                    "narrator",
                    f"En {bridge}, la cinta estaba fuera de su alcance. {s} encontró una enredadera caída. Juntos pensaron una solución tranquila.",
                )
            ],
            [("narrator", f"{m} {skill}. Ahora los amigos podían llevar su cinta a casa.")],
            [
                ("pip", support["locales"][language]["slogan"]),
                (
                    "narrator",
                    f"{s} hizo un lazo firme con la enredadera alrededor de la cinta y la campanita. Ya no podían soltarse.",
                ),
            ],
            [
                (
                    "narrator",
                    f"Volvieron a {meadow} para colgar la campanita. {m} sujetó la cinta mientras {s} ataba el lazo.",
                )
            ],
            [
                (
                    "narrator",
                    f"¡Tilín, tilín! La campanita sonó con la brisa. {m} y {s} sonrieron. Sus talentos diferentes habían creado algo bonito juntos.",
                )
            ],
        ]
    pages = []
    for i, segments in enumerate(texts):
        area = "flower_meadow" if i < 2 or i >= 6 else "brook_bridge"
        pages.append(
            Page(
                number=i + 1,
                part=["beginning", "problem", "solution", "happy_ending"][i // 2],
                area_id=area,
                move_reason=(
                    "Follow the ribbon to retrieve it"
                    if i == 2
                    else "Return to hang the repaired bell"
                    if i == 6
                    else ""
                ),
                skill_used_by=[main_id] if i == 4 else ["pip"] if i == 5 else [],
                segments=[
                    Segment(id=f"p{i + 1}s{j + 1}", speaker=speaker, text=text)
                    for j, (speaker, text) in enumerate(segments)
                ],
                illustration_prompt=f"Original 2D gouache, page {i + 1}, {color} {main['species']} {main['given_name']} ({main['visual']}) and Squirrel Pip only, {area}, small ribbon and bell, warm cream paper, no text, consistent reference identity.",
                pose=[
                    "greeting",
                    "smiling",
                    "walking",
                    "looking",
                    "using skill",
                    "helping",
                    "walking home",
                    "celebrating",
                ][i],
                expression=[
                    "curious",
                    "hopeful",
                    "surprised",
                    "thoughtful",
                    "focused",
                    "pleased",
                    "relieved",
                    "happy",
                ][i],
            )
        )
    return Story(
        title=title,
        language=language,
        main_id=main_id,
        supporting_id="pip",
        species=main["species"],
        color=color,
        pages=pages,
    )
