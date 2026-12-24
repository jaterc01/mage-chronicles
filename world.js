const data={
  "map": [
    "################################################################",
    "#..............................................................#",
    "#..............................................................#",
    "#..............................................................#",
    "#..............................................................#",
    "#..............................................................#",
    "#...................................##.........................#",
    "#...................................#..........................#",
    "#.......sssssssssssssssss......................................#",
    "#.......sssssssssssssssss......................................#",
    "#.......sssssssssssssssss...##...............#.................#",
    "#.......sssssssssssssssss.....#..............##................#",
    "#.......sssssssssssssssss.........##...........................#",
    "#.......sssssssssssssssss...........#..........................#",
    "#.......sssssssssssssssss......................................#",
    "#.......sssssssssssssssss......................................#",
    "#.......sssssssssssssssss......................................#",
    "#.......sssssssssssssssss......................................#",
    "#.......sssssssssssssssss...........................##.........#",
    "#.......sssssssssssssssss...........................#..........#",
    "#.......sssssssssssssssss.................................##...#",
    "#.......sssssssssssssssss.................................#....#",
    "#.......sssssssssssssssss......................................#",
    "#.......sssssssssssssssss......................................#",
    "#.......sssssssssssssssss......................................#",
    "#..............................................................#",
    "#..............................................................#",
    "#..............................................................#",
    "#.............................##..................##...........#",
    "#.............................#...................#............#",
    "#....##........................................................#",
    "#....#.........................................................#",
    "#..............................................................#",
    "#..............................................................#",
    "#...........#..................................................#",
    "#.........##...................................................#",
    "#...................##.........................................#",
    "#...................#..........................................#",
    "#.............................##.###.######....................#",
    "#.............................#...........#....................#",
    "#.............................#.........########.#.#############",
    "#.............................#...#.#.#.#.#...................##",
    "#.....##................................#.....................##",
    "#.....#.......................#.........#.#...................##",
    "#.........................##..#...#.#.#.#.#...................##",
    "#.........................#...#.........#.#...................##",
    "#...........##................##.###.######...................##",
    "#...........#...........................#.....................##",
    "#.......................................#.......#####.#####...##",
    "#.......................................#.................#...##",
    "#.........................................................#...##",
    "#.......................................#..........#...#..#...##",
    "#..............................................................#",
    "#.......................................#............#........##",
    "#.................##....................#.................#...##",
    "#.................#.....................#..........#...#..#...##",
    "#.......................................#.................#...##",
    "#.......................................#.................#...##",
    "#.......................##..............#.......#####.#####...##",
    "#.......................#...............#.....................##",
    "#.......................................#.....................##",
    "#.......................................#.....................##",
    "#.......................................########.###############",
    "################################################################"
  ],
  "spawn": {
    "x": 16,
    "y": 16
  },
  "spawns": [
    ["skeleton", 30, 17],
    ["slime", 30, 17],
    ["skeleton", 37, 18],
    ["archer", 46, 15],
    ["zombie", 49, 25],
    ["ghoul", 53, 31],
    ["skeleton", 24, 32],
    ["archer", 17, 37],
    ["zombie", 17, 45],
    ["ghoul", 14, 51],
    ["slime", 14, 51],
    ["skeleton", 33, 53],
    ["zombie", 40, 31],
    ["archer", 40, 31],
    ["ghoul", 35, 43],
    ["skeleton", 35, 43],
    ["zombie", 25, 49],
    ["archer", 56, 17],
    ["ghoul", 57, 35],
    ["skeleton", 13, 29],
    ["boss", 54, 55],
    ["ghoul", 38, 43, "warden"],
    ["slime", 30, 17],
    ["wolf", 37, 18],
    ["wolf", 46, 15],
    ["skeleton", 46, 15],
    ["skeleton", 56, 17],
    ["archer", 49, 25],
    ["hound", 53, 31],
    ["skeleton", 13, 29],
    ["wolf", 17, 37],
    ["archer", 17, 45],
    ["spider", 25, 49],
    ["archer", 24, 32],
    ["archer", 33, 53],
    ["hound", 57, 35],
    ["wolf", 34, 8],
    ["wolf", 34, 8],
    ["wolf", 34, 8],
    ["wolf", 20, 29],
    ["spider", 56, 8],
    ["spider", 56, 8],
    ["spider", 10, 57],
    ["hound", 53, 31],
    ["wraith", 33, 47],
    ["wraith", 47, 45],
    ["golem", 30, 57],
    ["golem", 24, 42],
    ["wolf", 48, 5, "alpha"],
    ["spider", 9, 58, "matron"],
    ["drake", 34, 60, "ash"]
  ],
  "monsters": {
    "skeleton": {
      "name": "骷髏",
      "hp": 50,
      "mp": 8,
      "mr": 8,
      "step": 350,
      "damage": 10,
      "cd": 1200,
      "turn": 0.7,
      "xp": 30,
      "respawn": 30000
    },
    "archer": {
      "name": "骷髏弓箭手",
      "hp": 42,
      "mp": 8,
      "mr": 6,
      "step": 400,
      "damage": 9,
      "cd": 1600,
      "turn": 0.65,
      "xp": 40,
      "respawn": 30000
    },
    "zombie": {
      "name": "殭屍",
      "hp": 108,
      "mp": 16,
      "mr": 12,
      "step": 600,
      "damage": 21,
      "cd": 1800,
      "turn": 0.55,
      "xp": 60,
      "respawn": 30000
    },
    "ghoul": {
      "name": "食屍鬼",
      "hp": 86,
      "mp": 12,
      "mr": 14,
      "step": 400,
      "damage": 15,
      "cd": 1400,
      "turn": 0.5,
      "xp": 70,
      "respawn": 30000
    },
    "slime": {
      "name": "史萊姆",
      "hp": 30,
      "mp": 0,
      "mr": 0,
      "step": 650,
      "damage": 6,
      "cd": 1800,
      "turn": 0,
      "xp": 10,
      "respawn": 20000
    },
    "boss": {
      "name": "黑鐵領主",
      "hp": 2700,
      "mp": 120,
      "mr": 30,
      "step": 700,
      "damage": 34, "slam": 64,
      "cd": 2200,
      "turn": 0.2,
      "xp": 800,
      "range": 2, "roam": 3,
      "boss": true,
      "respawn": 300000
    },
    "wolf": {"name": "灰背狼", "hp": 46, "mp": 0, "mr": 4, "step": 270, "damage": 9, "cd": 1000, "turn": 0, "xp": 34, "respawn": 30000, "alive": true},
    "spider": {"name": "幽林蛛", "hp": 74, "mp": 6, "mr": 8, "step": 420, "damage": 11, "cd": 1300, "turn": 0, "xp": 52, "poison": 0.35, "respawn": 30000, "alive": true},
    "hound": {"name": "熔爪犬", "hp": 98, "mp": 10, "mr": 12, "step": 290, "damage": 17, "cd": 1100, "turn": 0, "xp": 80, "respawn": 30000, "alive": true},
    "wraith": {"name": "怨靈", "hp": 80, "mp": 30, "mr": 40, "step": 480, "damage": 15, "cd": 1700, "turn": 0.5, "xp": 84, "range": 4, "bolt": "wraith", "respawn": 35000},
    "golem": {"name": "岩傀儡", "hp": 240, "mp": 0, "mr": 20, "step": 720, "damage": 30, "cd": 2200, "turn": 0, "xp": 150, "windup": true, "respawn": 45000, "alive": true},
    "drake": {"name": "飛龍", "hp": 900, "mp": 60, "mr": 25, "step": 420, "damage": 30, "cd": 2000, "turn": 0, "xp": 640, "range": 4, "bolt": "drake", "respawn": 180000, "alive": true}
  },
  "skills": {
    "light": {
      "name": "光箭",
      "aim": "enemy", "desc": "便宜又快的主力攻擊，專精連擊都靠它。",
      "mp": 3,
      "range": 6,
      "cast": 200,
      "cd": 400
    },
    "fire": {
      "name": "火箭",
      "aim": "enemy", "desc": "單體傷害最高，耗魔也較多。",
      "mp": 7,
      "range": 6,
      "cast": 350,
      "cd": 800
    },
    "ice": {
      "name": "冰錐",
      "aim": "enemy", "desc": "傷害較低，讓敵人走慢 3 秒。",
      "mp": 8,
      "range": 5,
      "cast": 300,
      "cd": 2000
    },
    "turn": {
      "name": "起死回生術",
      "aim": "enemy", "desc": "有機會直接消滅不死系，對史萊姆與首領無效。",
      "mp": 12,
      "range": 5,
      "cast": 500,
      "cd": 2500
    },
    "heal": {
      "name": "初級治癒術",
      "aim": "ally", "desc": "回復自己、守衛或隊友的生命。",
      "mp": 9,
      "range": 4,
      "cast": 300,
      "cd": 1500
    },
    "summon": {
      "name": "召喚術",
      "aim": "self", "desc": "叫出整支召喚隊伍。魅力決定數量，等級與契約決定種類。",
      "mp": 18,
      "range": 1,
      "cast": 600,
      "cd": 8000
    },
    "blaze": {
      "name": "爆炎", "aim": "ground", "area": 2, "level": 5,
      "desc": "在指定地點引爆火焰，燒傷 5×5 格內所有敵人。",
      "mp": 20, "range": 6, "cast": 600, "cd": 7000
    },
    "frost": {
      "name": "霜域", "aim": "ground", "area": 2, "level": 8,
      "desc": "凍結一片地面，5×5 格內的敵人受傷並走慢 3 秒。",
      "mp": 16, "range": 6, "cast": 500, "cd": 9000
    },
    "aegis": {
      "name": "秘紋護盾", "aim": "ally", "level": 3,
      "desc": "自己、守衛或隊友 30 秒內受到的傷害減少 25%。",
      "mp": 16, "range": 5, "cast": 400, "cd": 5000
    },
    "siphon": {"name": "噬魂絲", "aim": "enemy", "book": true, "level": 6, "desc": "抽取敵人的生命，一半傷害化為自己的血量。", "mp": 9, "range": 5, "cast": 350, "cd": 3000},
    "root": {"name": "荊縛術", "aim": "enemy", "book": true, "level": 7, "desc": "荊棘纏住敵人，3 秒內無法移動。首領時間減半，領主無效。", "mp": 10, "range": 6, "cast": 350, "cd": 6000},
    "rally": {"name": "戰號", "aim": "self", "book": true, "level": 9, "desc": "20 秒內，召喚隊伍的傷害提高 30%、攻擊加快。", "mp": 20, "range": 1, "cast": 400, "cd": 30000},
    "chain": {"name": "雷鏈", "aim": "enemy", "book": true, "level": 11, "desc": "閃電打中敵人後，再跳到旁邊兩個敵人身上。", "mp": 14, "range": 6, "cast": 400, "cd": 4000},
    "mend": {"name": "群癒術", "aim": "self", "book": true, "level": 13, "desc": "治療自己和 5 格內的召喚隊伍、隊友。", "mp": 24, "range": 1, "cast": 500, "cd": 8000},
    "meteor": {"name": "隕星", "aim": "ground", "area": 3, "book": true, "level": 18, "desc": "召來隕石，重擊 7×7 格內所有敵人。", "mp": 36, "range": 6, "cast": 1100, "cd": 15000},
    "attack": {
      "name": "敲杖",
      "aim": "enemy", "desc": "不耗魔。裝備瑪那魔杖時可吸取魔力。",
      "mp": 0,
      "range": 1,
      "cast": 100,
      "cd": 1000
    }
  },
  "items": {
    "mana": {
      "name": "瑪那魔杖",
      "weight": 4,
      "slot": "weapon"
    },
    "power": {
      "name": "力量魔杖",
      "weight": 2,
      "slot": "weapon"
    },
    "hat": {
      "name": "法師之帽",
      "weight": 1,
      "slot": "hat",
      "def": 1
    },
    "robe": {
      "name": "法師長袍",
      "weight": 2,
      "slot": "robe",
      "regen": 1,
      "def": 2
    },
    "cape": {
      "name": "魔法斗篷",
      "weight": 1,
      "slot": "cape",
      "mr": 6
    },
    "red": {
      "name": "治癒藥水", "desc": "回復 35 點生命。",
      "weight": 1
    },
    "orange": {
      "name": "強力治癒藥水", "desc": "回復 65 點生命。",
      "weight": 1
    },
    "green": {
      "name": "自我加速藥水", "desc": "60 秒內移動與施法加快。",
      "weight": 1
    },
    "blue": {
      "name": "魔力回復藥水", "desc": "60 秒內回魔加快。",
      "weight": 1
    },
    "antidote": {
      "name": "解毒藥水", "desc": "解除中毒。",
      "weight": 1
    },
    "blink": {
      "name": "瞬間移動卷軸", "desc": "隨機傳送到野外某處。",
      "weight": 1
    },
    "home": {
      "name": "傳送回家的卷軸", "desc": "立刻回到海島村。",
      "weight": 1
    },
    "weaponScroll": {
      "name": "對武器施法的卷軸",
      "weight": 1
    },
    "armorScroll": {
      "name": "對盔甲施法的卷軸",
      "weight": 1
    },
    "book": {
      "name": "魔法書", "desc": "研讀後得到 80 經驗。",
      "weight": 2
    },
    "gold": {
      "name": "金幣",
      "weight": 0
    },
    "gloves": {
      "name": "秘紋手套",
      "slot": "gloves",
      "weight": 1,
      "sp": 1
    },
    "boots": {
      "name": "旅人長靴",
      "slot": "boots",
      "weight": 1,
      "def": 2
    },
    "ring": {
      "name": "星砂戒指",
      "slot": "ring",
      "weight": 0,
      "sp": 1
    },
    "amulet": {
      "name": "月泉墜飾",
      "slot": "amulet",
      "weight": 0,
      "regen": 2
    },
    "belt": {
      "name": "山岩腰帶",
      "slot": "belt",
      "weight": 1,
      "def": 2
    },
    "shield": {
      "name": "符文法典",
      "slot": "shield",
      "weight": 1,
      "mr": 8
    },
    "eclipse": {
      "name": "蝕日權杖",
      "slot": "weapon",
      "weight": 4,
      "sp": 5,
      "rare": true
    },
    "royal": {
      "name": "黑鐵王袍",
      "slot": "robe",
      "weight": 3,
      "def": 5,
      "regen": 3,
      "rare": true
    },
    "crown": {
      "name": "霜城王冠",
      "slot": "hat",
      "weight": 2,
      "sp": 3,
      "mr": 12,
      "rare": true
    },
    "blessedWeapon": {
      "name": "祝福武卷",
      "weight": 1,
      "rare": true
    },
    "blessedArmor": {
      "name": "祝福防卷",
      "weight": 1,
      "rare": true
    },
    "herald": {"name": "號令法杖", "slot": "weapon", "weight": 3, "cha": 3, "sp": 2, "worth": 900, "rare": true},
    "stormrod": {"name": "鳴雷法杖", "slot": "weapon", "weight": 3, "sp": 4, "worth": 900, "rare": true},
    "wolfhood": {"name": "狼皮兜帽", "slot": "hat", "weight": 1, "def": 2, "cha": 1, "worth": 160},
    "veil": {"name": "怨紗頭冠", "slot": "hat", "weight": 1, "sp": 1, "mr": 8, "worth": 220},
    "silkrobe": {"name": "蛛絲長袍", "slot": "robe", "weight": 2, "def": 3, "regen": 2, "worth": 240},
    "emberrobe": {"name": "餘燼戰袍", "slot": "robe", "weight": 3, "def": 4, "sp": 1, "worth": 420, "rare": true},
    "shadecape": {"name": "幽影披風", "slot": "cape", "weight": 1, "def": 1, "mr": 10, "worth": 220},
    "tamer": {"name": "馴獸手套", "slot": "gloves", "weight": 1, "cha": 2, "worth": 260},
    "stoneboots": {"name": "岩紋戰靴", "slot": "boots", "weight": 2, "def": 4, "worth": 260},
    "callring": {"name": "喚靈戒指", "slot": "ring", "weight": 0, "cha": 2, "worth": 320},
    "command": {"name": "統御墜飾", "slot": "amulet", "weight": 0, "cha": 3, "regen": 1, "worth": 700, "rare": true},
    "scalebelt": {"name": "龍鱗腰帶", "slot": "belt", "weight": 1, "def": 4, "mr": 4, "worth": 420, "rare": true},
    "deadtome": {"name": "亡者名冊", "slot": "shield", "weight": 1, "sp": 1, "cha": 1, "worth": 280},
    "tome.siphon": {"name": "法術書：噬魂絲", "desc": "研讀後永久學會「噬魂絲」，需要 Lv.6。", "weight": 1, "teach": "siphon", "worth": 300, "rare": true},
    "tome.root": {"name": "法術書：荊縛術", "desc": "研讀後永久學會「荊縛術」，需要 Lv.7。", "weight": 1, "teach": "root", "worth": 300, "rare": true},
    "tome.rally": {"name": "法術書：戰號", "desc": "研讀後永久學會「戰號」，需要 Lv.9。", "weight": 1, "teach": "rally", "worth": 300, "rare": true},
    "tome.chain": {"name": "法術書：雷鏈", "desc": "研讀後永久學會「雷鏈」，需要 Lv.11。", "weight": 1, "teach": "chain", "worth": 300, "rare": true},
    "tome.mend": {"name": "法術書：群癒術", "desc": "研讀後永久學會「群癒術」，需要 Lv.13。", "weight": 1, "teach": "mend", "worth": 300, "rare": true},
    "tome.meteor": {"name": "法術書：隕星", "desc": "研讀後永久學會「隕星」，需要 Lv.18。", "weight": 1, "teach": "meteor", "worth": 300, "rare": true},
    "pact.archer": {"name": "契約：白骨射手", "desc": "使用後永久可以召喚「白骨射手」，Lv.6 起能召喚。", "weight": 1, "pact": "archer", "worth": 300, "rare": true},
    "pact.hound": {"name": "契約：熔爪犬", "desc": "使用後永久可以召喚「熔爪犬」，Lv.12 起能召喚。", "weight": 1, "pact": "hound", "worth": 300, "rare": true},
    "pact.knight": {"name": "契約：墓園騎士", "desc": "使用後永久可以召喚「墓園騎士」，Lv.18 起能召喚。", "weight": 1, "pact": "knight", "worth": 300, "rare": true},
    "pact.rime": {"name": "契約：霜晶傀儡", "desc": "使用後永久可以召喚「霜晶傀儡」，Lv.22 起能召喚。", "weight": 1, "pact": "rime", "worth": 300, "rare": true},
    "pact.drake": {"name": "契約：灰燼飛龍", "desc": "使用後永久可以召喚「灰燼飛龍」，Lv.25 起能召喚。", "weight": 1, "pact": "drake", "worth": 300, "rare": true}
  },
  "loot": {
    "red": 0.15,
    "blue": 0.22,
    "green": 0.1,
    "antidote": 0.08,
    "orange": 0.05,
    "travel": 0.06,
    "armorScroll": 0.015,
    "weaponScroll": 0.006,
    "gear": 0.016,
    "book": 0.03,
    "blessing": 0.002
  },
  "trove": {"red": 1, "orange": 1, "blue": 1, "green": 0.8, "antidote": 0.6, "travel": 1, "armorScroll": 0.6, "weaponScroll": 0.35, "gear": 0.5, "book": 0.4},
  "hoard": {
    "skeleton": {"deadtome": 0.004},
    "archer": {"pact.archer": 0.008, "callring": 0.004},
    "zombie": {"tome.siphon": 0.01},
    "ghoul": {"tome.siphon": 0.006, "deadtome": 0.006},
    "wolf": {"wolfhood": 0.01, "tamer": 0.005},
    "spider": {"tome.root": 0.012, "silkrobe": 0.008},
    "hound": {"pact.hound": 0.008, "tome.rally": 0.006, "emberrobe": 0.004},
    "wraith": {"tome.mend": 0.01, "veil": 0.01, "shadecape": 0.01},
    "golem": {"stoneboots": 0.012, "pact.rime": 0.008, "tome.chain": 0.006},
    "warden": {"pact.knight": 0.08, "tome.chain": 0.06, "stormrod": 0.04, "blessing": 0.15, "royal": 0.02},
    "alpha": {"tome.rally": 0.12, "tamer": 0.15, "wolfhood": 0.2, "blessing": 0.1},
    "matron": {"tome.root": 0.2, "silkrobe": 0.2, "callring": 0.12, "blessing": 0.15},
    "ash": {"pact.drake": 0.1, "tome.meteor": 0.12, "scalebelt": 0.2, "command": 0.08, "blessing": 0.3, "royal": 0.05},
    "boss": {"tome.meteor": 0.15, "pact.drake": 0.06, "herald": 0.15, "command": 0.12, "blessing": 1, "royal": 0.25}
  },
  "groups": {
    "scroll": [
      "weaponScroll",
      "armorScroll",
      "blink",
      "home"
    ],
    "travel": [
      "blink",
      "home"
    ],
    "gear": [
      "mana",
      "power",
      "hat",
      "robe",
      "cape",
      "gloves",
      "boots",
      "ring",
      "amulet",
      "belt",
      "shield"
    ],
    "blessing": [
      "blessedWeapon",
      "blessedArmor"
    ],
    "royal": [
      "eclipse",
      "royal",
      "crown"
    ]
  },
  "npcs": [
    {
      "id": "n_shop",
      "name": "琳達",
      "title": "雜貨商",
      "x": 14,
      "y": 15,
      "role": "shop"
    },
    {
      "id": "n_store",
      "name": "奧林",
      "title": "倉庫管理員",
      "x": 18,
      "y": 15,
      "role": "storage"
    },
    {
      "id": "n_tp",
      "name": "席琳",
      "title": "傳送師",
      "x": 15,
      "y": 18,
      "role": "teleport"
    },
    {
      "id": "n_smith",
      "name": "莫洛",
      "title": "鐵匠",
      "x": 17,
      "y": 18,
      "role": "smith"
    }
  ],
  "shop": {
    "red": 30,
    "orange": 80,
    "blue": 40,
    "green": 60,
    "antidote": 25,
    "weaponScroll": 180,
    "armorScroll": 115,
    "blink": 120,
    "home": 80,
    "power": 120,
    "hat": 45,
    "robe": 85,
    "cape": 70,
    "gloves": 95,
    "boots": 65,
    "ring": 180,
    "amulet": 200,
    "belt": 125,
    "shield": 165
  },
  "destinations": [
    {
      "name": "海島村",
      "x": 16,
      "y": 16
    },
    {
      "name": "東境林地",
      "x": 32,
      "y": 16
    },
    {
      "name": "荒塚墓園",
      "x": 36,
      "y": 37
    },
    {
      "name": "古堡入口",
      "x": 44,
      "y": 44
    }
  ],
  "slots": {
    "hat": "頭部",
    "weapon": "武器",
    "cape": "披風",
    "robe": "長袍",
    "gloves": "手套",
    "boots": "長靴",
    "ring": "戒指",
    "amulet": "項鍊",
    "belt": "腰帶",
    "shield": "副手"
  },
  "collections": {
    "owl": {
      "name": "雪鴞",
      "slot": "doll",
      "price": 90,
      "desc": "每次自然回魔多 2 MP",
      "regen": 2
    },
    "ember": {
      "name": "焰翼龍",
      "slot": "doll",
      "price": 460,
      "desc": "火箭傷害 +12"
    },
    "knight": {
      "name": "鐵衛",
      "slot": "doll",
      "price": 300,
      "desc": "防禦 +4",
      "def": 4
    },
    "raven": {
      "name": "夜鴉使",
      "slot": "form",
      "price": 180,
      "desc": "移動與施法時間縮短 20%"
    },
    "warden": {
      "name": "城塞衛士",
      "slot": "form",
      "price": 550,
      "desc": "防禦 +5，魔防 +10%",
      "def": 5,
      "mr": 10
    },
    "oracle": {
      "name": "霜星祭司",
      "slot": "form",
      "price": 1100,
      "desc": "魔攻 +3，冰錐額外緩速 2 秒",
      "sp": 3
    }
  },
  "rules": {"pickup": 4,"carry":70,
    "reviveHp": 0.5,
    "reviveMp": 0.3,
    "resetAfter": 10000,
    "crowdHp": 0.6,
    "partyBonus": 0.5,
    "crowdSpawn": 0.4,
    "ward": 5000, "omen": 30000, "roam": 10, "stroll": 2, "aegis": 30000,
    "cha": 8, "chaLevels": 3, "squadCha": [8, 10, 13, 16, 20], "charm": 0.02, "rally": 20000
  },
  "elites": {
    "warden": {"name": "守墓騎士", "title": "墓園首領", "hp": 340, "damage": 23, "xp": 330, "respawn": 75000, "turn": 0, "roam": 3, "step": 500},
    "alpha": {"name": "霜牙狼王", "title": "狼群首領", "look": "alpha", "hp": 300, "damage": 20, "xp": 240, "respawn": 90000, "turn": 0, "roam": 6, "step": 300},
    "matron": {"name": "織骨蛛后", "title": "蛛巢首領", "look": "matron", "hp": 460, "damage": 22, "xp": 390, "respawn": 110000, "turn": 0, "roam": 4, "step": 460, "poison": 0.5},
    "ash": {"name": "灰燼飛龍", "title": "荒原霸主", "hp": 900, "damage": 30, "xp": 640, "respawn": 180000, "turn": 0, "roam": 5, "step": 420}
  },
  "breeds": {
    "guard": {"name": "骷髏守衛", "level": 1, "mp": 18, "hp": 165, "hpLv": 3, "hit": 9, "hitLv": 0.334, "cd": 1200, "step": 250, "role": "前排", "desc": "耐打，替你擋在前面。"},
    "wolf": {"name": "灰背狼", "level": 5, "mp": 16, "hp": 110, "hpLv": 3, "hit": 5, "hitLv": 0.22, "cd": 800, "step": 190, "look": "wolf", "role": "快攻", "desc": "跑得快，咬得也快。"},
    "spider": {"name": "幽林蛛", "level": 10, "mp": 18, "hp": 125, "hpLv": 3.5, "hit": 6, "hitLv": 0.22, "cd": 1300, "step": 250, "look": "spider", "slow": 2000, "role": "牽制", "desc": "咬中後讓敵人走慢 2 秒。"},
    "wraith": {"name": "怨靈", "level": 15, "mp": 22, "hp": 95, "hpLv": 3, "hit": 10, "hitLv": 0.32, "cd": 1800, "step": 280, "range": 4, "bolt": "wraith", "look": "wraith", "role": "遠攻", "desc": "站在後面，用幽火攻擊 4 格內的敵人。"},
    "golem": {"name": "岩傀儡", "level": 20, "mp": 28, "hp": 280, "hpLv": 7, "hit": 10, "hitLv": 0.3, "cd": 2100, "step": 340, "look": "golem", "taunt": 2, "armor": 5, "role": "坦克", "desc": "皮厚動作慢，敵人會優先打牠。"},
    "archer": {"name": "白骨射手", "level": 6, "mp": 18, "hp": 95, "hpLv": 3, "hit": 7, "hitLv": 0.28, "cd": 1500, "step": 260, "range": 5, "bolt": "archer", "look": "archer", "pact": true, "role": "遠攻", "desc": "從 5 格外放箭。"},
    "hound": {"name": "熔爪犬", "level": 12, "mp": 22, "hp": 140, "hpLv": 4, "hit": 9, "hitLv": 0.3, "cd": 900, "step": 190, "look": "hound", "pact": true, "role": "快攻", "desc": "攻擊又快又重。"},
    "knight": {"name": "墓園騎士", "level": 18, "mp": 28, "hp": 250, "hpLv": 6, "hit": 15, "hitLv": 0.38, "cd": 1400, "step": 280, "look": "knight", "armor": 4, "pact": true, "role": "主力", "desc": "攻守兼備的重甲騎士。"},
    "rime": {"name": "霜晶傀儡", "level": 22, "mp": 34, "hp": 360, "hpLv": 8, "hit": 13, "hitLv": 0.38, "cd": 2000, "step": 340, "look": "rime", "taunt": 2, "armor": 7, "slow": 2500, "pact": true, "role": "坦克", "desc": "吸引敵人，並讓打中的敵人走慢。"},
    "drake": {"name": "灰燼飛龍", "level": 25, "mp": 42, "hp": 300, "hpLv": 7, "hit": 21, "hitLv": 0.5, "cd": 1900, "step": 240, "range": 4, "bolt": "drake", "look": "drake", "armor": 3, "pact": true, "role": "主力", "desc": "噴吐火焰，傷害最高。"}
  },
  "siege": {
    "x": 54,
    "y": 55,
    "gold": 200,
    "seals": 1,
    "exchange": 3
  },
  "starterGear": [
    "hat",
    "cape",
    "boots",
    "robe",
    "power",
    "gloves"
  ],
  "starterWorn": [
    "hat",
    "cape",
    "boots"
  ]
}
;
import {schoolList,normalizeSchool,schoolBlock,selectSchool,schoolStrike,chill} from './schools.js';

import {legalStep,routeStep,steerStep,stepTime} from './grid.js';
import {charisma,charm,squadSlots,squadOf,absent,ready} from './squad.js';

const { map, items, skills, monsters, spawns, spawn, breeds, npcs=[], shop={}, destinations=[] } = data;
const dirs = [[1,0],[0,1],[0,-1],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]];
const tile = ({x,y}) => map[y]?.[x] ?? '#';
const safe = p => tile(p) === 's';
const dist = (a,b) => Math.max(Math.abs(a.x-b.x), Math.abs(a.y-b.y));
const near = (p, [dx,dy]) => ({x:p.x+dx, y:p.y+dy});
const key = p => p.y * map[0].length + p.x;
const choice = (arr,rng) => arr[Math.floor(arr.length*rng())];
const cell = p => Number.isInteger(p?.x) && Number.isInteger(p?.y) && tile(p) !== '#';
const point = ({x,y}) => ({x,y});
const sp = p => 8 + Math.floor(p.level/3)+stat(p,'sp');
const haste = (p,time) => p.greenUntil > time || p.form==='raven' ? 0.8 : 1;
const nearest = (p,arr) => arr.length?arr.sort((a,b)=>dist(p,a)-dist(p,b))[0]:null;
const floor = map.flatMap((row,y)=>[...row].flatMap((c,x)=>c==='.'||c==='s'?[{x,y}]:[]));
const walkFloor = map.flatMap((row,y)=>[...row].flatMap((c,x)=>c==='.'?[{x,y}]:[]));
// Monsters walk in the wild only, and keep a little way off the village.
const wild = (x,y)=>map[y]?.[x]==='.';
const outskirts = p=>dirs.some(([x,y])=>map[p.y+y*2]?.[p.x+x*2]==='s');
const clamp = (n,min,max)=>Math.max(min,Math.min(max,n));
const SLOT_KEYS=Object.keys(data.slots);
const statsOf=m=>m.elite?{...monsters[m.kind],...(data.elites[m.elite]||data.elites.warden)}:monsters[m.kind];
const breedOf=g=>breeds[g.breed]||breeds.guard;
const known=(list,ok)=>[...new Set(Array.isArray(list)?list:[])].filter(ok);
function stat(p,k){
  return Object.values(p.gear).reduce((n,item)=>n+(items[item]?.[k]||0),0)
    +(data.collections[p.doll]?.[k]||0)+(data.collections[p.form]?.[k]||0);
}
const LIMIT = 30;
const rules = data.rules;
const DROP_LIFE = 120000;
// 2 for castle treasures, spell books and contracts, 1 for other rare finds.
const rarity=item=>data.groups.royal.includes(item)||items[item].teach||items[item].pact?2:items[item].rare?1:0;

function xpNeed(level){ return Math.floor(80*level*level + 40*level); }
function levelFor(xp){ let l=1; while(l<LIMIT && xp>=xpNeed(l)) l++; return l; }
function bonusOf(p,slot){ return Number(p.bonus?.[slot]||0); }
function weaponAtk(p){ return 6 + Math.floor(p.level/2) + (p.gear.weapon==='power'?4:0) + bonusOf(p,'weapon')*2; }
function armorDef(p){ return stat(p,'def')+SLOT_KEYS.reduce((n,k)=>n+(k==='weapon'?0:bonusOf(p,k)*(k==='robe'?2:1)),0); }
function acOf(p){ return 10 - Math.floor(p.level/4) - armorDef(p); }
function mrOf(p){ return Math.min(60, 10 + p.level*2 + stat(p,'mr') + bonusOf(p,'cape')*2); }
function maxHpFor(level,base=90){ return base + (level-1)*8; }
function maxMpFor(level,base=100){ return base + (level-1)*6; }

// Every spawn entry names the den a monster rises from. Several share one den.
// A leader has one place only, so nobody else may rise there.
const alone=([kind,,,elite])=>elite||kind==='boss';
const thrones=spawns.filter(alone).map(([,x,y])=>({x,y}));
const denTiles=spawns.map(s=>{
  const [,x,y]=s;
  return alone(s)?[{x,y}]:walkFloor.filter(t=>dist(t,{x,y})<=2&&visible({x,y},t)&&thrones.every(b=>dist(b,t)>0));
});

function visible(a,b) {
  let prev=a;
  const n=dist(a,b);
  for(let i=1;i<=n;i++){
    const x=Math.round(a.x+(b.x-a.x)*i/n);
    const y=Math.round(a.y+(b.y-a.y)*i/n);
    if(!cell({x,y}) || !cell({x:prev.x,y}) || !cell({x,y:prev.y})) return false;
    prev={x,y};
  }
  return true;
}

// Half of what a mage can carry stops mana recovery outside the village.
const carry=data.rules.carry,laden=carry/2;
function weight(p) {
  return Object.entries(p.items).reduce((sum,[k,count]) => sum + count*(items[k]?.weight??0),0)-4;
}

function normBonus(b){
  const out={};
  if(b && typeof b==='object') for(const k of SLOT_KEYS){ const v=Number(b[k]); if(Number.isFinite(v)&&v>0) out[k]=Math.min(12,Math.floor(v)); }
  return out;
}

export class World {
  static experiment='off';
  constructor(random=Math.random,experiment=World.experiment) {
    this.soloIce=experiment==='solo';
    this.schools=schoolList(this.soloIce?'ice':experiment);
    this.random=random;
    this.castle=null;
    this.time=0;
    this.serial=0;
    this.players=new Map();
    this.monsters=new Map();
    this.pets=new Map();
    this.drops=[];
    this.events=[];
    this.respawn=new Map();
    this.credits=new Map();
    this.paths=new Map();
    spawns.forEach((_,i)=>this.spawnMonster(i));
  }

  get iceRefund(){ return this.soloIce&&this.players.size===1?6:0; }
  monsterStats(kind){ return monsters[kind]; }
  spawnMonster(i) {
    const def=spawns[i]; if(!def) return;
    const [kind,x,y,elite]=def;
    const stats=statsOf({kind,elite}); if(!stats) return;
    const id='m'+i;
    const people=[...this.players.values(),...this.pets.values()],taken=[...this.monsters.values()];
    const spot=choice(denTiles[i].filter(t=>people.every(a=>dist(a,t)>1)&&taken.every(a=>dist(a,t)>0)),this.random);
    if(!spot) {
      this.respawn.set(i,this.time+2000);
      return;
    }
    if(kind==='boss')this.castle=null;
    this.monsters.set(id,{id,kind,elite,name:stats.name,...spot,hp:stats.hp,maxHp:stats.hp,mp:stats.mp??0,
      dx:-1,dy:0,next:0,slowUntil:0,home:{x,y},rest:this.time+this.random()*2500});
    if(this.time)this.event('rise',this.monsters.get(id));
    this.credits.set(id,new Set());
    this.respawn.delete(i);
  }

  petsOf(id){ const own=[];for(const g of this.pets.values())if(g.owner===id)own.push(g);return own; }
  petOf(p,id){ const g=[...this.pets.values()].find(g=>g.id===id);return g?.owner===p.id?g:undefined; }
  dismiss(g){ for(const [k,v] of this.pets)if(v===g)this.pets.delete(k); }
  disband(id){ for(const g of this.petsOf(id))this.dismiss(g); }
  // Free tiles around a mage, nearest first.
  around(p){
    const taken=new Set(this.actors().map(key)),spots=[];
    for(let r=1;r<=2;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
      const t=near(p,[x,y]);
      if(dist(p,t)===r&&cell(t)&&!taken.has(key(t))&&visible(p,t))spots.push(t);
    }
    return spots;
  }
  // A journey by magic takes the whole squad along.
  gather(p,list=this.petsOf(p.id)){
    const spots=this.around(p);
    for(const g of list){
      const to=spots.shift();
      if(to)Object.assign(g,to,{warp:(g.warp||0)+1,goal:null,target:null,next:this.time+250});
    }
  }

  actors(){ return [...this.players.values(),...this.pets.values(),...this.monsters.values()]; }

  normalizePlayer(p){
    p.xp=Math.max(0,Number(p.xp)||0);
    p.level=levelFor(p.xp);
    normalizeSchool(p,this.schools);
    p.maxHp=Math.max(1,Number(p.maxHp)||maxHpFor(p.level));
    p.maxMp=Math.max(1,Number(p.maxMp)||maxMpFor(p.level));
    p.hp=clamp(Number(p.hp)||p.maxHp,0,p.maxHp);
    p.mp=clamp(Number(p.mp??p.maxMp),0,p.maxMp);
    p.gold=Math.max(0,Number(p.gold)||0);
    p.kills=Math.max(0,Number(p.kills)||0);
    p.items = (p.items&&typeof p.items==='object')?Object.fromEntries(Object.entries(p.items).flatMap(([k,v])=>Object.hasOwn(items,k)&&Number.isFinite(v)&&v>0?[[k,Math.floor(v)]]:[])):{};
    p.gear=Object.fromEntries(SLOT_KEYS.map(slot=>{
      const k=p.gear?.[slot];
      return [slot,items[k]?.slot===slot&&p.items[k]?k:slot==='weapon'?'mana':null];
    }));
    p.items.mana ||= 1;
    p.stored ||= {};
    if(p.reserveBonus){
      p.stored[p.gear.weapon==='mana'?'power':'mana']=p.reserveBonus;
      delete p.reserveBonus;
    }
    p.collection ||= [];
    p.spells=known(p.spells,k=>skills[k]?.book);
    p.pacts=known(p.pacts,k=>breeds[k]?.pact);
    p.squad=p.squad?known(p.squad,k=>Object.hasOwn(breeds,k)):null;
    p.seals ||= 0;
    p.captures ||= 0;
    for(const slot of ['form','doll'])if(!p.collection.includes(p[slot]))p[slot]=null;
    p.bonus=normBonus(p.bonus);
    p.bank = (p.bank&&typeof p.bank==='object')?Object.fromEntries(Object.entries(p.bank).flatMap(([k,v])=>Object.hasOwn(items,k)&&Number.isFinite(v)&&v>0?[[k,Math.floor(v)]]:[])):{};
    p.cd = (p.cd&&typeof p.cd==='object')?p.cd:{};
    for(const k of ['blueUntil','greenUntil','poisonUntil','busy','next']) p[k]=Number(p[k])||0;
    p.casting = (p.casting&&typeof p.casting==='object')?p.casting:null;
    p.dx = Number.isFinite(Number(p.dx))?Number(p.dx):0; p.dy = Number.isFinite(Number(p.dy))?Number(p.dy):0;
    p.weight=weight(p);
    // Migrate active world snapshots as well as individual saves, exactly once.
    if(!p.outfitted){
      const fresh=!p.gear.hat&&!p.gear.robe&&!p.gear.cape&&!p.gear.boots;
      for(const k of data.starterGear){
        const slot=items[k].slot;
        if(p.items[k]||p.bank[k]||slot!=='weapon'&&p.gear[slot])continue;
        // A free item must never turn off an existing character's mana tick.
        if(p.weight+items[k].weight>=laden||!this.giveItem(p,k)){p.bank[k]=1;continue}
        if(fresh&&data.starterWorn.includes(k))p.gear[slot]=k;
      }
      p.outfitted=true;
    }
    return p;
  }

  join(id,name,save) {
    if(this.players.has(id)) return this.players.get(id);
    if(this.players.size>=5) return null;
    const start=this.freeSpawn();
    const p={id,name,kind:'mage',...start,dx:1,dy:0,level:1,xp:0,gold:0,kills:0,
      hp:maxHpFor(1),maxHp:maxHpFor(1),mp:maxMpFor(1),maxMp:maxMpFor(1),
      items:{mana:1,red:2,blue:2,green:1,antidote:1},
      gear:{weapon:'mana',hat:null,robe:null,cape:null},bonus:{},bank:{},
      cd:{},next:0,busy:0,poisonUntil:0,blueUntil:0,greenUntil:0,casting:null};
    if(save && (save.version===1 || save.version===2)) {
      p.school=save.school;p.core=save.core;
      if(Number.isFinite(save.combat)&&save.combat>0)p.combatUntil=this.time+Math.min(10000,save.combat);
      for(const k of ['level','xp','gold','kills','hp','maxHp','mp','maxMp','items','gear','bonus','bank','reserveBonus','stored','form','doll','collection','seals','captures','outfitted','lawful','food','spells','pacts','squad','name'])
        if(save[k]!==undefined) p[k]=structuredClone(save[k]);
      if(save.version===1){
        for(const k of ['blueUntil','greenUntil']) p[k]=this.time+(Number(save[k])||0);
        for(const [k,t] of Object.entries(save.cd||{})) p.cd[k]=this.time+(Number(t)||0);
      } else {
        for(const k of ['blueUntil','greenUntil','poisonUntil']) p[k]=this.time+(Number(save[k])||0);
        for(const [k,t] of Object.entries(save.cd||{})) p.cd[k]=this.time+(Number(t)||0);
      }
    }
    this.normalizePlayer(p);
    this.players.set(id,p);
    return p;
  }

  freeSpawn(){
    const occupied=new Set(this.actors().map(key));
    const candidates=floor.filter(t=>tile(t)==='s' && !occupied.has(key(t)));
    const nearSpawn=candidates.sort((a,b)=>dist(a,spawn)-dist(b,spawn)||a.y-b.y||a.x-b.x);
    return nearSpawn[0] ?? spawn;
  }

  // Puts a returning player back where the connection dropped.
  settle(id,spot){
    const p=this.players.get(id);
    if(!p||!cell(spot))return;
    const occupied=new Set(this.actors().filter(a=>a!==p).map(key));
    const free=floor.filter(t=>dist(t,spot)<=4&&!occupied.has(key(t))&&visible(spot,t));
    if(!free.length)return;
    Object.assign(p,free.sort((a,b)=>dist(a,spot)-dist(b,spot))[0]);
    this.ward(id);
  }
  // Monsters ignore a reconnected player for a moment, or until the first cast.
  ward(id){
    const p=this.players.get(id);
    if(p)p.wardUntil=this.time+rules.ward;
  }

  leave(id) {
    this.players.delete(id);
    this.disband(id);
    this.paths.delete(id);
  }

  save(id) {
    const p=this.players.get(id);
    if(!p) return null;
    const s={version:2,name:p.name,cd:{}};
    if(p.school){s.school=p.school;s.core=p.core}
    if(p.combatUntil>this.time)s.combat=p.combatUntil-this.time;
    for(const k of ['level','xp','gold','kills','hp','maxHp','mp','maxMp','items','gear','bonus','bank','reserveBonus','stored','form','doll','collection','seals','captures','outfitted','lawful','food','spells','pacts','squad'])
      s[k]=structuredClone(p[k]);
    for(const k of ['blueUntil','greenUntil','poisonUntil']) s[k]=Math.max(0,(p[k]||0)-this.time);
    for(const [k,t] of Object.entries(p.cd||{})) if(t>this.time) s.cd[k]=t-this.time;
    return s;
  }

  snapshot(){
    return {
      schools:this.schools,
      iceRefund:this.iceRefund,
      castle:this.castle,
      players:[...this.players.values()].map(p=>({
        id:p.id,name:p.name,kind:p.kind,x:p.x,y:p.y,dx:p.dx,dy:p.dy,
        school:p.school,core:p.core,combo:p.combo?.until>this.time?{...p.combo}:undefined,
        schoolBlock:this.schools.length?schoolBlock(this,p,safe(p)):undefined,
        title:this.castle?.owners?.includes(p.id)?'黑鐵城主':'',form:p.form,doll:p.doll,collection:p.collection,stored:p.stored,seals:p.seals,captures:p.captures,
        warp:p.warp||0,stagger:p.stagger||0,level:p.level,xp:p.xp,xpFloor:p.level<=1?0:xpNeed(p.level-1),
        xpNext:xpNeed(p.level),gold:p.gold,kills:p.kills,
        hp:p.hp,maxHp:p.maxHp,mp:p.mp,maxMp:p.maxMp,
        items:structuredClone(p.items),gear:structuredClone(p.gear),bonus:structuredClone(p.bonus||{}),
        bank:structuredClone(p.bank||{}),weight:p.weight,
        attack:weaponAtk(p),regen:5+stat(p,'regen')+Math.floor(p.level/5),ac:acOf(p),lawful:clamp(Number(p.lawful)||0,-32768,32767),
        food:Math.max(0,Number(p.food??100)),sp:sp(p),mr:mrOf(p),
        blueUntil:Math.max(0,p.blueUntil||0),
        greenUntil:Math.max(0,p.greenUntil||0),
        poisonUntil:Math.max(0,p.poisonUntil||0),
        wardUntil:Math.max(0,p.wardUntil||0),aegisUntil:p.aegisUntil||0,rallyUntil:p.rallyUntil||0,
        spells:[...p.spells],pacts:[...p.pacts],squad:p.squad&&[...p.squad],cha:charisma(data,p),slots:squadSlots(data,p),
        cd:Object.fromEntries(Object.entries(p.cd||{}).flatMap(([k,t])=>t>this.time?[[k,t]]:[])),
        casting:p.casting?{skill:p.casting.skill,target:p.casting.target,end:p.casting.end}:null
      })),
      monsters:[...this.monsters.values()].map(m=>({id:m.id,kind:m.kind,name:m.name,x:m.x,y:m.y,dx:m.dx,dy:m.dy,hp:m.hp,maxHp:m.maxHp,elite:m.elite,look:statsOf(m).look,title:statsOf(m).title,rootUntil:m.rootUntil,casting:m.casting,stagger:m.stagger,slam:m.slam,pace:m.pace,
        slowUntil:Math.max(m.slowUntil||0,m.frostUntil||0),frozenUntil:m.frozenUntil,immuneUntil:m.immuneUntil})),
      pets:[...this.pets.values()].map(g=>({id:g.id,kind:g.kind,breed:g.breed||'guard',look:breedOf(g).look,warp:g.warp||0,pace:g.pace,owner:g.owner,name:g.name,x:g.x,y:g.y,dx:g.dx,dy:g.dy,hp:g.hp,maxHp:g.maxHp,aegisUntil:g.aegisUntil||0,mode:g.mode,rallyUntil:this.players.get(g.owner)?.rallyUntil||0,stagger:g.stagger})),
      drops:this.drops.map(d=>({id:d.id,x:d.x,y:d.y,item:d.item,count:d.count,name:d.name,rare:d.rare,expires:Math.max(0,d.expires-this.time)})),
      events:this.events.map(e=>({...e,age:Math.max(0,this.time-e.time)})),
      time:this.time
    };
  }

  event(type,a,b=a,value=0,extra={}) {
    this.events.push({id:++this.serial,type,time:this.time,source:a?.id??'',target:b?.id??'',
      fromX:a?.x??0,fromY:a?.y??0,x:b?.x??0,y:b?.y??0,value,text:'',...extra});
    if(this.events.length>120) this.events.shift();
  }
  tell(text){ for(const p of this.players.values())this.msg(p,text); }
  msg(p,text){
    if(!p) return;
    if(p.msgAt>this.time&&p.lastMsg===text) return;
    p.lastMsg=text;
    p.msgAt=this.time+450;
    this.event('msg',p,p,0,{text});
  }

  route(a,dest,exact=false,singleStep=false) {
    if(!a||!dest) return;
    const blocked=new Set(this.actors().filter(b=>a!==b&&!(a.kind==='mage'&&b.owner===a.id)).map(key));
    const pass=p=>cell(p) && !blocked.has(key(p)) && (!safe(p)||a.kind==='mage'||a.kind==='pet');
    if(a.kind==='mage'){
      const open=(x,y)=>pass({x,y});
      return singleStep?steerStep(a.x,a.y,dest.x-a.x,dest.y-a.y,open,dest.assist)
        :routeStep(a.x,a.y,dest,open);
    }
    if(singleStep) {
      if(dist(a,dest)!==1||!pass(dest)) return;
      if(a.x!==dest.x && a.y!==dest.y &&
         (!pass({x:a.x,y:dest.y})||!pass({x:dest.x,y:a.y}))) return;
      return dest;
    }
    if(dist(a,dest)>24) {
      // cheap local steering for far targets to avoid full-map flood
      const options=dirs.map(dir=>near(a,dir)).filter(next=>pass(next) && (next.x===a.x||next.y===a.y|| (pass({x:a.x,y:next.y})&&pass({x:next.x,y:a.y}))));
      options.sort((u,v)=>dist(u,dest)-dist(v,dest));
      return options[0];
    }
    const stop=exact&&pass(dest)?0:1;
    const limit=dist(a,dest)+18;
    const queue=[a], seen=new Set([key(a)]);
    for(let i=0;i<queue.length;i++){
      const n=queue[i];
      if(dist(n,dest)<=stop && visible(n,dest)) return n.first;
      if(dist(a,n)>limit) continue;
      const options=dirs.map(dir=>near(n,dir)).sort((u,v)=>dist(u,dest)-dist(v,dest));
      for(const next of options){
        if(!pass(next)||seen.has(key(next))) continue;
        if(next.x!==n.x && next.y!==n.y &&
          (!pass({x:n.x,y:next.y})||!pass({x:next.x,y:n.y}))) continue;
        seen.add(key(next));
        queue.push({...next,first:n.first||next});
      }
    }
  }

  // A mage walks through the squad: whoever stands there changes places.
  swap(a,from,pace){
    const g=a.kind==='mage'&&this.petsOf(a.id).find(g=>dist(g,a)===0);
    if(g)Object.assign(g,from,{dx:from.x-a.x,dy:from.y-a.y,pace,next:this.time+pace});
  }
  move(a,to,delay) {
    if(!to||a.rootUntil>this.time) return false;
    const from=point(a);
    a.dx=to.x-a.x; a.dy=to.y-a.y;
    Object.assign(a,point(to));
    a.next=this.time+(a.kind==='mage'?stepTime(a.dx,a.dy,haste(a,this.time)<1):delay*((a.dx&&a.dy)?1.4:1));
    this.swap(a,from,a.next-this.time);
    // How long this step takes, so that it can be drawn as one even walk.
    if(a.kind!=='mage')a.pace=a.next-this.time;
    return true;
  }

  npcAt(p,role){
    return npcs.find(n=>n.role===role&&dist(p,n)<=1);
  }

  command(id,c) {
    const p=this.players.get(id);
    if(!p||!c||typeof c!=='object') return;
    if(['buy','sell','deposit','withdraw','enhance'].includes(c.type) &&
      (typeof c.item!=='string'||!Object.hasOwn(items,c.item)))return;
    switch(c.type){
      case 'step':
      case 'move': {
        if(c.type==='step' && !dirs.some(([x,y])=>x===c.dx&&y===c.dy)) return;
        const dest=c.type==='step'?near(p,[c.dx,c.dy]):point(c);
        if(c.type==='move'&&!cell(dest))return;
        if(c.type==='step'&&!cell(dest)&&!c.assist){this.paths.delete(id);return}
        if(p.casting && c.type==='step' && c.dx===p.casting.dx&&c.dy===p.casting.dy) return;
        p.casting=null;
        this.paths.set(id,{...dest,step:c.type==='step',assist:c.assist===true});
        break;
      }
      case 'stop': this.paths.delete(id); break;
      case 'cast': this.cast(p,c); break;
      case 'school': selectSchool(this,p,c,safe(p)); break;
      case 'pet': {
        // One creature when named, otherwise the whole squad.
        for(const pet of this.petsOf(id).filter(g=>c.pet===undefined||g.id===c.pet)){
          if(['dismiss','release','disband'].includes(c.mode)) this.dismiss(pet);
          else if(['attack','stay','follow'].includes(c.mode)){
            pet.mode=c.mode;
            pet.target=this.monsters.has(c.target)?c.target:null;
            pet.goal=c.mode==='stay'&&cell(c)?point(c):null;
          }
        }
        break;
      }
      case 'squad': this.choose(p,c.breed); break;
      case 'use':
      case 'discard':
        if(typeof c.item==='string'&&Object.hasOwn(p.items,c.item)&&p.items[c.item]>0)
          this.use(p,c.item,c.type==='discard');
        break;
      case 'pick': this.pick(p); break;
      case 'buy': this.buy(p,c.item); break;
      case 'sell': this.sell(p,c.item); break;
      case 'deposit': this.deposit(p,c.item); break;
      case 'withdraw': this.withdraw(p,c.item); break;
      case 'enhance': this.enhance(p,c.item,c.scroll); break;
      case 'unequip': {
        if(typeof c.item!=='string'||!Object.hasOwn(items,c.item))return;
        const slot=items[c.item].slot;
        if(!slot||slot==='weapon'||p.gear[slot]!==c.item)return;
        if(p.bonus[slot])p.stored[c.item]=p.bonus[slot];
        delete p.bonus[slot];p.gear[slot]=null;
        this.msg(p,'已卸下 '+items[c.item].name);
        break;
      }
      case 'collect': this.collect(p,c.key); break;
      case 'exchange':
        if(typeof c.item==='string'&&data.groups.royal.includes(c.item)&&p.seals>=data.siege.exchange){
          if(!this.giveItem(p,c.item))return this.msg(p,'背包已滿，請先清出空間');
          p.seals-=data.siege.exchange;this.msg(p,'兌換 '+items[c.item].name);
        }
        break;
      case 'teleport': this.teleport(p,c.index); break;
    }
  }

  // Puts a breed in the squad or takes it out. No breed: back to the strongest.
  choose(p,k){
    if(k===undefined||k===null){p.squad=null;return this.msg(p,'自動編隊：召喚最強的怪物')}
    if(typeof k!=='string'||!Object.hasOwn(breeds,k))return;
    const b=breeds[k],now=squadOf(data,p),slots=squadSlots(data,p),leave=[];
    if(now.includes(k)){
      if(now.length===1)return this.msg(p,'至少要留一種召喚怪物');
      p.squad=now.filter(n=>n!==k);leave.push(k);
    }else{
      if(!ready(data,p,k))return this.msg(p,p.level<b.level?'Lv.'+b.level+' 才能召喚'+b.name:'需要「契約：'+b.name+'」');
      if(now.length>=slots&&slots>1)return this.msg(p,'名額已滿，請先取消一種');
      if(now.length>=slots)leave.push(...now.splice(0));
      p.squad=[...now,k];
    }
    for(const g of this.petsOf(p.id))if(leave.includes(g.breed||'guard'))this.dismiss(g);
    this.msg(p,'召喚編隊：'+p.squad.map(n=>breeds[n].name).join('、'));
  }

  spend(p,n){ if(p.gold<n) return false; p.gold-=n; return true; }
  giveItem(p,item,count=1){
    if(!Object.hasOwn(items,item)) return false;
    if(p.weight+(items[item].weight||0)*count>carry||(!p.items[item]&&Object.keys(p.items).length>=32)) return false;
    p.items[item]=(p.items[item]||0)+count; p.weight=weight(p); return true;
  }
  takeItem(p,item,count=1){
    if(!Object.hasOwn(p.items,item)||p.items[item]<count) return false;
    p.items[item]-=count; if(p.items[item]<=0) delete p.items[item]; p.weight=weight(p); return true;
  }

  buy(p,item){
    const npc=this.npcAt(p,'shop'); if(!npc) return this.msg(p,'請靠近雜貨商');
    const price=Number(shop[item]); if(!price) return this.msg(p,'沒有這項商品');
    if(!this.spend(p,price)) return this.msg(p,'金幣不足');
    if(!this.giveItem(p,item,1)){ p.gold+=price; return this.msg(p,'背包已滿'); }
    this.event('buy',p,p,price,{item});
    this.msg(p,`購買 ${items[item].name}`);
  }
  sell(p,item){
    const npc=this.npcAt(p,'shop'); if(!npc) return this.msg(p,'請靠近雜貨商');
    const price=Number(shop[item]||items[item].worth); if(!price) return this.msg(p,'商店不收這項物品');
    if(this.protectedItem(p,item))return this.msg(p,'請先卸下裝備，強化裝備無法出售');
    if(!this.takeItem(p,item,1)) return this.msg(p,'沒有這項物品');
    p.gold+=Math.max(1,Math.floor(price/2));
    this.event('sell',p,p,price,{item});
    this.msg(p,`售出 ${items[item].name}`);
  }
  deposit(p,item){
    const npc=this.npcAt(p,'storage'); if(!npc) return this.msg(p,'請靠近倉庫管理員');
    if(this.protectedItem(p,item))return this.msg(p,'請保留起始武器和已穿戴或強化的裝備');
    if(!this.takeItem(p,item,1)) return this.msg(p,'沒有這項物品');
    p.bank[item]=(p.bank[item]||0)+1;
    this.event('deposit',p,p,1,{item});
    this.msg(p,`存入 ${items[item].name}`);
  }
  withdraw(p,item){
    const npc=this.npcAt(p,'storage'); if(!npc) return this.msg(p,'請靠近倉庫管理員');
    if(!p.bank[item]) return this.msg(p,'倉庫沒有這項物品');
    if(!this.giveItem(p,item,1)) return this.msg(p,'背包已滿');
    p.bank[item]--; if(p.bank[item]<=0) delete p.bank[item];
    this.event('withdraw',p,p,1,{item});
    this.msg(p,`領出 ${items[item].name}`);
  }
  teleport(p,index){
    const npc=this.npcAt(p,'teleport'); if(!npc) return this.msg(p,'請靠近傳送師');
    const dest=destinations[Number(index)]; if(!dest||!cell(dest)) return this.msg(p,'無法抵達');
    const fee=20; if(!this.spend(p,fee)) return this.msg(p,'金幣不足');
    const occupied=new Set(this.actors().filter(a=>a!==p).map(key));
    const spot = [dest,...dirs.map(d=>near(dest,d)),...dirs.flatMap(d=>[near(near(dest,d),[1,0]),near(near(dest,d),[0,1]),near(near(dest,d),[-1,0]),near(near(dest,d),[0,-1])])]
      .find(t=>cell(t)&&!occupied.has(key(t)));
    if(!spot){ p.gold+=fee; return this.msg(p,'傳送點已滿'); }
    Object.assign(p,point(spot),{warp:(p.warp||0)+1}); this.paths.delete(p.id); p.casting=null; this.gather(p);
    this.event('teleport',p,p,fee,{destination:dest.name});
    this.msg(p,`抵達 ${dest.name}`);
  }
  collect(p,key){
    if(typeof key!=='string'||!Object.hasOwn(data.collections,key))return;
    const {name,price,slot}=data.collections[key];
    if(!p.collection.includes(key)){
      if(!this.spend(p,price))return this.msg(p,'金幣不足');
      p.collection.push(key);
    }
    p[slot]=p[slot]===key?null:key;
    this.event('enhance',p,p,0,{success:true});
    this.msg(p,(p[slot]?'啟用 ':'解除 ')+name);
  }

  enhance(p,item,scroll){
    if(scroll===undefined&&!this.npcAt(p,'smith'))return this.msg(p,'請靠近鐵匠或從背包選擇卷軸');
    const slot=SLOT_KEYS.find(s=>p.gear[s]===item);
    if(!slot) return this.msg(p,'請先穿戴這項裝備');
    if(bonusOf(p,slot)>=12)return this.msg(p,'裝備已達 +12');
    const weapon=slot==='weapon';
    const normal=weapon?'weaponScroll':'armorScroll';
    const blessed=scroll===(weapon?'blessedWeapon':'blessedArmor');
    if(scroll===undefined)scroll=normal;
    if(!blessed&&scroll!==normal)return this.msg(p,'卷軸種類不符');
    if(!this.takeItem(p,scroll,1)) return this.msg(p,`需要 ${items[scroll].name}`);
    const cur=bonusOf(p,slot);
    const safeLimit = slot==='weapon'?6:4;
    const chance = cur < safeLimit ? 1 : Math.max(0.1, 0.55-(cur-safeLimit)*0.12);
    if(this.random() < chance+(blessed?.15:0)){
      p.bonus[slot]=cur+1+(blessed&&cur<safeLimit&&this.random()<.5?1:0);
      this.event('enhance',p,p,p.bonus[slot],{item,slot,success:true});
      this.msg(p,`${items[item].name} 強化成功 +${p.bonus[slot]}`);
    }else if(blessed){
      this.event('enhance',p,p,cur,{item,slot,success:false,protected:true});
      this.msg(p,'祝福消散，裝備與強化值保留');
    }else if(item==='mana'){
      p.bonus[slot]=safeLimit;
      this.event('enhance',p,p,safeLimit,{item,slot,success:false,protected:true});
      this.msg(p,`瑪那魔杖受到保護，回到 +${safeLimit}`);
    }else{
      this.takeItem(p,item);
      p.gear[slot]=slot==='weapon'?'mana':null;
      delete p.bonus[slot];
      if(slot==='weapon'){p.bonus.weapon=p.stored.mana||0;delete p.stored.mana}
      this.event('break',p,p,0,{item,slot,success:false});
      this.msg(p,items[item].name+' 化為灰燼');
    }
  }

  cast(p,c) {
    const k=c.skill;
    if(typeof k!=='string'||!Object.hasOwn(skills,k)||p.casting||p.busy>this.time|| (p.cd[k]||0)>this.time) return;
    const s=skills[k];
    if(p.level<(s.level||1)) return this.msg(p,'Lv.'+s.level+' 才能施放'+s.name);
    if(s.book&&!p.spells.includes(k)) return this.msg(p,'還沒學會'+s.name);
    let target;
    if(k==='summon'){
      const missing=this.missing(p,c.breed);
      if(!missing.length) return this.msg(p,'召喚隊伍已到齊');
      if(p.mp<breeds[missing[0]].mp) return this.msg(p,'魔力不足');
      target=p;
    }else if(p.mp<s.mp) return this.msg(p,'魔力不足');
    else if(s.aim==='self'){
      if(k==='rally'&&!this.petsOf(p.id).length) return this.msg(p,'沒有召喚怪物');
      target=p;
    }else if(s.aim==='ally'){
      target=this.players.get(c.target)??this.petOf(p,c.target)??p;
      if(k==='heal'&&target.hp===target.maxHp) return this.msg(p,'生命已滿');
    }else if(s.aim==='ground'){
      if(safe(p)) return this.msg(p,'離開安全區才能攻擊');
      if(!cell(c)) return this.msg(p,'無法在那裡施放');
      target=point(c);
    }else{
      if(safe(p)) return this.msg(p,'離開安全區才能攻擊');
      target=c.target?this.monsters.get(c.target):nearest(p,[...this.monsters.values()].filter(
        m=>m.kind!=='slime'&&dist(p,m)<=s.range&&visible(p,m)));
      if(!target) return this.msg(p,'附近沒有敵人');
      if(k==='turn'&&(target.kind==='slime'||monsters[target.kind].alive&&!target.elite)) return this.msg(p,'只能對不死系施放');
      if(k==='turn'&&(target.kind==='boss'||target.elite)) return this.msg(p,'首領免疫');
    }
    if(dist(p,target)>s.range||!visible(p,target)) return this.msg(p,'距離太遠或遭阻擋');
    this.paths.delete(p.id);
    p.wardUntil=0;
    const end=Math.max(this.time,p.stagger||0)+s.cast*haste(p,this.time);
    p.casting={skill:k,target:target.id,end,dx:p.dx,dy:p.dy};
    if(k==='summon'&&cell(c)&&dist(p,c)===1) p.casting.goal=point(c);
    if(k==='summon'&&typeof c.breed==='string') p.casting.breed=c.breed;
    if(s.aim==='ground') p.casting.goal=target;
    if(dist(p,target)){p.dx=Math.sign(target.x-p.x);p.dy=Math.sign(target.y-p.y);}
    this.event('cast',p,target,0,{skill:k});
  }

  missing(p,only){
    const list=absent(data,p,[...this.pets.values()]);
    return only===undefined?list:list.filter(k=>k===only);
  }
  // Calls everyone who is missing, as far as the mana and the room allow.
  summon(p,only,goal){
    for(const g of this.petsOf(p.id))if(!squadOf(data,p).includes(g.breed||'guard'))this.dismiss(g);
    const spots=this.around(p),first=goal||near(p,[p.dx,p.dy]);
    spots.sort((a,b)=>dist(a,p)-dist(b,p)||dist(a,first)-dist(b,first)||Math.hypot(a.x-first.x,a.y-first.y)-Math.hypot(b.x-first.x,b.y-first.y));
    const power=1+rules.charm*charm(data,p);let spent=0;
    for(const k of this.missing(p,only)){
      const b=breeds[k];
      if(p.mp<spent+b.mp||!spots.length)break;
      const tag=k==='guard'?p.id:p.id+':'+k,hp=Math.round((b.hp+Math.floor(p.level*b.hpLv))*power);
      const g={id:'pet:'+tag,kind:'pet',breed:k,owner:p.id,name:b.name,...spots.shift(),
        dx:p.dx,dy:p.dy,hp,maxHp:hp,mode:'follow',next:0};
      this.pets.set(tag,g);spent+=b.mp;
      this.event('summon',p,g,0,{breed:k,look:b.look});
    }
    return spent;
  }

  release(p) {
    const {skill:k,target,goal,breed}=p.casting||{};
    p.casting=null;
    const s=skills[k]; if(!s) return;
    const m=s.aim==='self'?p:s.aim==='ground'?goal:s.aim==='ally'?(this.players.get(target)??this.petOf(p,target)):this.monsters.get(target);
    if(!m||dist(p,m)>s.range||!visible(p,m)||k!=='summon'&&p.mp<s.mp) return this.msg(p,'目標失效');
    let price=s.mp;
    if(k==='summon'){
      price=this.summon(p,breed,goal);
      if(!price) return this.msg(p,'沒有召喚空間');
    }
    p.mp-=price;
    p.cd[k]=this.time+s.cd;
    p.busy=this.time+250*haste(p,this.time);
    if(k==='summon') return;
    if(s.aim==='ground') return this.blast(p,k,goal);
    if(k==='aegis'){
      m.aegisUntil=this.time+rules.aegis;
      return this.event('aegis',p,m);
    }
    if(k==='rally'){
      p.rallyUntil=this.time+rules.rally;
      return this.event('rally',p);
    }
    if(k==='mend'){
      if(this.schools.length&&p.combatUntil>this.time)p.combatUntil=this.time+10000;
      this.event('mend',p);
      for(const a of [...this.players.values(),...this.petsOf(p.id)]){
        const amount=Math.min(16+Math.floor(1.6*sp(p)),a.maxHp-a.hp);
        if(amount<=0||dist(p,a)>5||!visible(p,a))continue;
        a.hp+=amount;this.event('heal',p,a,amount);
      }
      return;
    }
    if(k==='heal'){
      if(this.schools.length&&this.players.get(m.owner??m.id)?.combatUntil>this.time)p.combatUntil=this.time+10000;
      const amount=Math.min(18+2*sp(p),m.maxHp-m.hp);
      m.hp+=amount;
      return this.event('heal',p,m,amount);
    }
    if(this.schools.length)p.combatUntil=this.time+10000;
    if(m.kind!=='boss') m.aggro=p.id;
    if(k!=='attack'&&this.random()>=this.chance(p,m,k))
      return this.event('miss',p,m,0,{text:k==='turn'?'抵抗':'未命中'});
    const extra=schoolStrike(this,p,m,k,visible);
    let damage;
    if(k==='fire') damage=20+(p.doll==='ember'?12:0)+2*sp(p)+bonusOf(p,'weapon');
    else if(k==='ice') damage=12+sp(p)+Math.floor(bonusOf(p,'weapon')/2);
    else if(k==='light') damage=10+sp(p)+Math.floor(bonusOf(p,'weapon')/2);
    else if(k==='turn') damage=m.hp;
    else if(k==='siphon') damage=12+1.2*sp(p)+Math.floor(bonusOf(p,'weapon')/2);
    else if(k==='root'){
      damage=6+.6*sp(p);
      if(m.kind!=='boss')m.rootUntil=this.time+(m.elite?1500:3000);
    }else if(k==='chain') return this.chain(p,m,16+1.3*sp(p)+bonusOf(p,'weapon'));
    else damage=weaponAtk(p);
    if(k==='attack'&&p.gear.weapon==='mana'){
      const gain=Math.min(m.mp||0,4,p.maxMp-p.mp);
      m.mp=Math.max(0,(m.mp||0)-gain);
      p.mp+=gain;
      if(gain) this.event('drain',m,p,gain);
    }
    const dealt=this.hit(p,m,k,damage+extra);
    if(k==='siphon'){
      const amount=Math.min(Math.ceil(dealt/2),p.maxHp-p.hp);
      if(amount>0){p.hp+=amount;this.event('heal',p,p,amount)}
    }
  }
  // Lightning leaps on to the nearest others, weaker each time.
  chain(p,m,damage){
    const struck=new Set();let from=p;
    for(let hop=0;hop<3&&m;hop++){
      struck.add(m.id);
      if(m.kind!=='boss') m.aggro=p.id;
      const at=point(m);
      this.hit(p,m,'chain',damage*[1,.75,.55][hop],{hop,fromX:from.x,fromY:from.y});
      from=at;
      m=nearest(at,[...this.monsters.values()].filter(o=>!struck.has(o.id)&&(o.kind!=='slime'||o.aggro)&&dist(o,at)<=3&&visible(at,o)));
    }
  }

  chance(p,m,k){
    const stats=statsOf(m);
    return (k==='turn'?(stats.turn??0):.92-(stats.mr||0)*.0025)+(p.gear.hat?.02:0)+bonusOf(p,'hat')*.005;
  }
  // A spell on a place strikes everything standing there, one roll for each.
  blast(p,k,goal){
    this.event('blast',p,goal,0,{skill:k,area:skills[k].area});
    for(const m of [...this.monsters.values()]){
      if(dist(m,goal)>skills[k].area||!visible(goal,m)) continue;
      if(m.kind!=='boss') m.aggro=p.id;
      if(this.random()>=this.chance(p,m,k)){this.event('miss',p,m,0,{text:'未命中'});continue}
      if(k==='frost') chill(this,p,m);
      this.hit(p,m,k==='frost'?'ice':'fire',Math.floor(k==='frost'?6+.8*sp(p):k==='meteor'?26+2.6*sp(p):14+1.5*sp(p)),{area:k});
    }
  }

  hit(a,m,type,damage,extra) {
    if(!m||m.hp<=0||!this.monsters.has(m.id)) return;
    const credit=this.credits.get(m.id) || new Set();
    this.credits.set(m.id,credit);
    const by=a.owner??a.id;
    if(this.schools.length&&this.players.has(by))this.players.get(by).combatUntil=this.time+10000;
    if(!credit.has(by)){
      credit.add(by);
      if(m.kind==='boss'&&credit.size>1){
        const extra=Math.round(statsOf(m).hp*rules.crowdHp);
        m.maxHp+=extra;m.hp+=extra;
      }
    }
    m.foughtAt=this.time;
    const def = (monsters[m.kind]?.mr||0)/10;
    const amount=Math.max(1,Math.min(m.hp, Math.floor(damage - def*0.2 + (type==='attack'?0:1))));
    m.hp-=amount;
    if(m.hp>0)this.stagger(m);
    if(m.kind==='boss'&&m.hp>0&&!m.slam&&m.hp<=m.maxHp*(m.phase===1?.3:m.phase?0:.65)){
      m.phase=(m.phase||0)+1;
      m.slam=this.time+1800;
      this.event('warning',m,m);
    }
    this.event(type,a,m,amount,{kind:m.kind,elite:!!m.elite,heavy:amount>=m.maxHp*.25,lethal:m.hp<=0,...extra});
    if(m.hp<=0)this.killMonster(a,m,credit,type);
    return amount;
  }

  killMonster(a,m,credit,by){
    for(const p of this.players.values())if(p.combo?.target===m.id)delete p.combo;
    // How it died decides how the body falls.
    this.event('kill',a,m,0,{by,kind:m.kind,look:statsOf(m).look,elite:!!m.elite});
    this.monsters.delete(m.id);
    const idx=Number(String(m.id).slice(1));
    const stats=statsOf(m)||{};
    this.respawn.set(idx,this.time+(stats.respawn??30000)/(m.kind==='boss'?1:1+rules.crowdSpawn*Math.max(0,this.players.size-1)));
    const involved=[...this.players.values()].filter(p=>credit.has(p.id));
    for(const p of involved){
      const share = Math.max(1, Math.floor((stats.xp||0)*(m.kind==='boss'?1:(1+rules.partyBonus*(involved.length-1))/Math.max(1,involved.length))));
      const reign=this.castle?.owners?.includes(p.id);
      p.xp+=reign?Math.floor(share*1.25):share;
      p.kills++;p.lawful=Math.min(32767,(p.lawful||0)+(m.kind==='boss'?30:1));
      p.gold += m.kind==='boss' ? 50 : 0;
      this.levelUp(p);
    }
    if(m.kind==='boss'&&involved.length){
      this.castle={owners:involved.map(p=>p.id),names:involved.map(p=>p.name),until:this.respawn.get(idx)};
      for(const p of involved){
        p.captures++;p.seals+=data.siege.seals;p.gold+=data.siege.gold;
        this.event('capture',p,p,data.siege.gold,{text:'攻城成功！取得城印 ×1、金幣 '+data.siege.gold});
      }
    }
    this.credits.delete(m.id);
    this.dropLoot(m, involved);
  }

  levelUp(p){
    while(p.level<LIMIT && p.xp>=xpNeed(p.level)){
      p.level++;
      p.maxHp=maxHpFor(p.level,90);
      p.maxMp=maxMpFor(p.level,100);
      p.hp=p.maxHp; p.mp=p.maxMp;
      this.event('level',p,p,p.level);
      for(const [k,b] of Object.entries(breeds))if(b.level===p.level&&b.level>1&&ready(data,p,k))
        this.event('unlock',p,p,0,{text:'可以召喚新的怪物 · '+b.name});
      const slots=squadSlots(data,p);
      if(p.level%rules.chaLevels===0&&rules.squadCha[slots-1]===charisma(data,p))
        this.event('unlock',p,p,0,{text:'魅力提升 · 可同時召喚 '+slots+' 種怪物'});
    }
  }

  dropLoot(m,involved){
    const isBoss=m.kind==='boss';
    const drop=(item,count=1)=>{
      if(!Object.hasOwn(items,item)) return;
      const d={id:'d'+ ++this.serial,...point(m),item,count,name:items[item].name,rare:rarity(item),expires:this.time+DROP_LIFE};
      this.drops.push(d);
      this.event('loot',m,d,count,{item,count,rare:d.rare});
    };
    drop('gold', isBoss ? 120+Math.floor(this.random()*80) : 10+Math.floor(this.random()*11));
    for(const p of involved){
      if(m.elite)p.gold+=75;
      // Nobody leaves the first hunt without something to wear.
      if(p.kills===10){
        const missing=data.groups.gear.filter(k=>!p.items[k]&&!p.bank[k]);
        if(missing.length)drop(choice(missing,this.random));
      }
      if(p.kills===1&&!p.collection.includes('owl')){
        p.collection.push('owl');
        this.event('unlock',p,p,0,{text:'首戰獎勵 · 雪鴞已加入背包的娃娃變身頁'});
      }else if(isBoss||this.random()<(m.elite?.55:.05)){
        const pool=Object.keys(data.collections).filter(k=>!p.collection.includes(k));
        if(pool.length){
          const key=choice(pool,this.random);
          p.collection.push(key);
          this.event('unlock',p,p,0,{text:'解鎖收藏 · '+data.collections[key].name});
        }
      }
    }
    // What everything may drop, then what only this one carries.
    const own=data.hoard[isBoss?'boss':m.elite?(data.elites[m.elite]?m.elite:'warden'):m.kind]||{};
    for(const [kind,chance] of [...Object.entries(isBoss?data.trove:data.loot),...Object.entries(own)]){
      if(this.random()<chance) {
        if(data.groups[kind]) drop(choice(data.groups[kind],this.random));
        else drop(kind);
      }
    }
    if(isBoss && involved.length){
      for(const p of involved) {
        p.hp=Math.min(p.maxHp,p.hp+40); p.mp=Math.min(p.maxMp,p.mp+40);
        this.event('boss_reward',m,p,1,{xp:0});
      }
    }
  }

  // Everything within reach at once. Loot nearby comes in by itself after it has landed.
  pick(p,auto=false) {
    const found=[]; let full=false;
    this.drops=this.drops.filter(d=>{
      if(dist(p,d)>rules.pickup || !visible(p,d)) return true;
      // A rare find stays in its light long enough to be seen.
      if(auto&&d.expires-this.time>DROP_LIFE-(d.rare?2200:900)) return true;
      if(d.item==='gold') p.gold+=d.count;
      else{
        if(p.weight+(items[d.item]?.weight||0)*d.count>carry||
          (!p.items[d.item]&&Object.keys(p.items).length>=32)){
          full=true; return true;
        }
        p.items[d.item]=(p.items[d.item]??0)+d.count;
        p.weight=weight(p);
      }
      found.push((d.name||d.item)+' x'+d.count);
      this.event('pickup',d,p,d.count,{item:d.item});
      return false;
    });
    if(auto){
      if(full&&!(p.fullAt>this.time)){p.fullAt=this.time+20000;found.push('背包已滿')}
      if(!found.length)return;
      return this.msg(p,found.join('、'));
    }
    this.msg(p,found.join('、')+(full?' 背包已滿':'')||'附近沒有掉落物');
  }

  protectedItem(p,k){
    const slot=items[k].slot;
    return p.items[k]===1&&(k==='mana'||p.gear[slot]===k||p.stored[k]);
  }
  use(p,k,discard) {
    const item=items[k]; if(!item) return;
    if(discard){
      if((p.items[k]||0)<=0) return;
      if(this.protectedItem(p,k))return this.msg(p,'請保留起始武器和已穿戴或強化的裝備');
      if(!--p.items[k]) delete p.items[k];
      p.weight=weight(p);
      return;
    }
    if(item.slot){
      if(!Object.hasOwn(p.items,k)) return this.msg(p,'沒有這項物品');
      const slot=item.slot,old=p.gear[slot];
      if(old!==k){
        if(old&&p.bonus[slot])p.stored[old]=p.bonus[slot];
        p.bonus[slot]=p.stored[k]||0;delete p.stored[k];
        p.gear[slot]=k;
      }
      return this.msg(p,'已裝備 '+item.name);
    }
    if(k==='book'){
      if(!this.takeItem(p,k))return;
      p.xp+=80;this.levelUp(p);
      return this.msg(p,'研讀魔法書，取得 80 經驗');
    }
    if(item.teach){
      const s=skills[item.teach];
      if(p.spells.includes(item.teach))return this.msg(p,'已經學會'+s.name+'，可以賣給雜貨商');
      if(p.level<s.level)return this.msg(p,'Lv.'+s.level+' 才能研讀');
      if(!this.takeItem(p,k))return;
      p.spells.push(item.teach);
      return this.event('unlock',p,p,0,{text:'學會新法術 · '+s.name});
    }
    if(item.pact){
      const b=breeds[item.pact];
      if(p.pacts.includes(item.pact))return this.msg(p,'已經有'+b.name+'的契約，可以賣給雜貨商');
      if(!this.takeItem(p,k))return;
      p.pacts.push(item.pact);
      return this.event('unlock',p,p,0,{text:'締結契約 · '+(p.level<b.level?'Lv.'+b.level+' 起':'')+'可以召喚'+b.name});
    }
    if(k==='blink'||k==='home'){
      const dest=k==='home'?this.freeSpawn():choice(walkFloor.filter(t=>this.actors().every(a=>dist(a,t)>1)&&!safe(t)),this.random);
      if(!dest) return;
      if(!this.takeItem(p,k,1)) return;
      Object.assign(p,dest,{warp:(p.warp||0)+1});
      this.gather(p);
      this.paths.delete(p.id); p.casting=null;
      this.event('teleport',p,p,0,{item:k});
      return;
    }
    if(p.cd.drink>this.time) return;
    let heal=0;
    if(k==='red'||k==='orange'){
      heal=Math.min(p.maxHp-p.hp,k==='red'?35:65);
      if(!heal) return this.msg(p,'生命已滿');
      p.hp+=heal;
    }else if(k==='green'||k==='blue') p[k+'Until']=this.time+60000;
    else if(k==='antidote'){
      if((p.poisonUntil||0)<=this.time) return this.msg(p,'未中毒');
      p.poisonUntil=0;
    }else return this.msg(p,'已收藏，尚未開放使用');
    if(!this.takeItem(p,k,1)) return;
    p.cd.drink=this.time+2000;
    this.event('drink',p,p,heal,{item:k});
  }

  stagger(a){
    // Limit chain stuns even when five players focus the same target.
    if(a.steady>this.time||a.kind==='boss')return;
    a.stagger=this.time+(a.kind==='mage'?100:a.elite?100:150);
    a.steady=this.time+750;
    a.next=Math.max(a.next||0,a.stagger);
    if(a.casting&&a.kind!=='mage'){
      a.casting.end+=100;
      a.next=a.casting.end;
    }
  }

  hurt(m,a,damage,magic=false) {
    // Reconnect protection also covers area hits such as the boss slam. Poison still works.
    if(m!==a&&a.wardUntil>this.time)return;
    const owner=this.players.get(a.owner??a.id);
    if(this.schools.length&&owner)owner.combatUntil=this.time+10000;
    // Magic resistance answers spells. Armour answers blows, and never more than 65% of one,
    // so that a full set still has a reason to dodge.
    const block = a.kind!=='mage' ? Math.min(damage*.5,breedOf(a).armor||0) : magic ? damage*mrOf(a)/100 : Math.min(damage*.65,armorDef(a)*.35);
    const final = Math.max(1, Math.floor((damage - block)*(a.aegisUntil>this.time?.75:1)));
    a.hp=Math.max(0,a.hp-final);
    if(m!==a)a.hurtAt=this.time;
    if(m!==a&&a.hp>0)this.stagger(a);
    this.event('hurt',m,a,final,{arrow:m.kind==='archer',bolt:statsOf(m)?.bolt});
    if(a.hp>0) return;
    if(a.kind==='pet') { this.event('fall',m,a,0,{breed:a.breed||'guard',look:breedOf(a).look}); this.dismiss(a); return; }
    // player death
    delete a.combo;
    Object.assign(a,this.freeSpawn(),{warp:(a.warp||0)+1,hp:Math.ceil(a.maxHp*rules.reviveHp),mp:Math.max(a.mp,Math.floor(a.maxMp*rules.reviveMp)),casting:null,poisonUntil:0,blueUntil:0,greenUntil:0,wardUntil:0,aegisUntil:0});
    this.disband(a.id);
    this.paths.delete(a.id);
    this.msg(a,'已在村莊復活');
  }

  guard(g) {
    const p=this.players.get(g.owner);
    if(!p) return this.dismiss(g);
    if(g.next>this.time) return;
    const b=breedOf(g),own=this.petsOf(p.id),party=new Set([p.id,...own.map(o=>o.id)]);
    // Slow ones hurry when they fall behind, and nobody gets lost.
    const gap=dist(g,p),step=gap>3?Math.min(b.step,220):b.step;
    const go=to=>{if(!this.move(g,to,step))g.next=this.time+400};
    g.next=this.time+250;
    if(g.goal){
      const next=this.route(g,g.goal,true);
      if(next) return this.move(g,next,step);
      g.goal=null;
    }
    if(gap===0){const free=this.around(p)[0];if(free)return go(free)}
    const roused=m=>party.has(m.aggro),prey=m=>m.kind!=='slime'||m.aggro;
    const target=this.monsters.get(g.target);
    if(!safe(g)&&!safe(p)){
      const reach=[...this.monsters.values()].filter(m=>dist(m,g)<=(b.range||1)&&prey(m)&&
        (dist(m,g)<=1||g.mode==='attack'||roused(m))&&visible(g,m));
      const foe=reach.includes(target)?target:nearest(g,reach);
      if(foe) return this.strike(g,p,b,foe);
    }
    if(g.mode==='stay') return;
    if(!safe(p)){
      // On the attack they look for a fight. Following, they meet whoever comes for the party.
      const hunt=g.mode==='attack';
      const enemy=hunt&&target||nearest(g,[...this.monsters.values()].filter(m=>prey(m)&&
        (hunt?dist(m,g)<=6&&m.kind!=='slime':roused(m)&&dist(m,p)<=4)&&visible(g,m)));
      if(enemy&&gap<=9) return go(this.route(g,enemy));
      if(hunt) g.mode='follow';
    }
    if(gap>12) return this.gather(p,[g]);
    if(gap>(own.indexOf(g)<2&&!b.range?1:2)) go(this.route(g,p));
  }
  strike(g,p,b,m){
    const rally=p.rallyUntil>this.time;
    g.next=this.time+b.cd*(rally?.8:1);
    g.dx=Math.sign(m.x-g.x);g.dy=Math.sign(m.y-g.y);
    if(b.slow&&m.kind!=='boss')m.slowUntil=Math.max(m.slowUntil||0,this.time+b.slow);
    const damage=(b.hit+Math.floor(p.level*b.hitLv))*(1+rules.charm*charm(data,p))*(rally?1.3:1);
    this.hit(g,m,b.bolt?'bolt':'attack',damage,b.bolt?{look:b.bolt}:undefined);
  }

  slowFactor(m){
    if(!(m.slowUntil>this.time||m.frostUntil>this.time))return 1;
    if(this.schools.length&&m.kind==='boss')return 1/.8;
    return m.frostUntil>this.time?1/.55:1.5;
  }

  // Nobody around: stroll to a spot in plain sight, stand a while, pick another.
  // Straight lines only, so three dozen of them cost next to nothing.
  roam(m,s,home,speed){
    if(m.rest>this.time)return;
    const ahead=(a,g)=>[Math.sign(g.x-a.x),Math.sign(g.y-a.y)];
    if(m.goal&&dist(m,m.goal)){
      const [dx,dy]=ahead(m,m.goal),to=near(m,[dx,dy]);
      if(legalStep(m.x,m.y,dx,dy,wild)&&!this.actors().some(a=>dist(a,to)===0))
        return this.move(m,to,speed*rules.stroll);
    }
    m.goal=null;
    const range=Math.max(s.roam??rules.roam,dist(m,home)-1),any=()=>Math.floor(this.random()*15)-7;
    for(let i=0;i<6&&!m.goal;i++){
      const g={x:m.x+any(),y:m.y+any()};
      if(dist(g,m)<2||dist(g,home)>range||!wild(g.x,g.y)||outskirts(g))continue;
      let at=m;
      while(dist(at,g)){
        const step=ahead(at,g);
        if(!legalStep(at.x,at.y,...step,wild))break;
        at=near(at,step);
      }
      if(!dist(at,g))m.goal=g;
    }
    m.rest=this.time+800+this.random()*3000;
  }

  enemy(m) {
    if(m.kind!=='boss'&&m.frozenUntil>this.time)return;
    const s=statsOf(m); if(!s) return;
    const spawnDef=spawns[Number(String(m.id).slice(1))] || ['slime',m.x,m.y];
    const home=m.home || {x:spawnDef[1],y:spawnDef[2]};
    if(m.slam){
      if(this.time<m.slam)return;
      delete m.slam;
      for(const t of [...this.players.values(),...this.pets.values()]){
        if(!safe(t)&&dist(m,t)<=3&&visible(m,t))this.hurt(m,t,s.slam,true);
      }
      this.event('boss_slam',m,m);
      m.next=this.time+600;
      return;
    }
    if(m.next>this.time) return;
    const range=s.range ?? (m.kind==='archer'?5:1);
    const actors=[...this.players.values(),...this.pets.values()].filter(a=>!safe(a)&&!(a.wardUntil>this.time));
    if(m.casting){
      const t=actors.find(a=>a.id===m.casting.target);
      m.casting=null;
      if(t&&dist(m,t)<= (m.castingRange||range)+ (m.kind==='boss'?1:0) && visible(m,t)){
        if(s.poison&&t.kind==='mage'&&this.random()<s.poison)this.poison(t);
        this.hurt(m,t,s.damage,!!s.bolt);
      }
      m.next=this.time+(s.cd||1200)-(range===5?450:500);
      return;
    }
    m.next=this.time+250;
    const aggroRange = m.kind==='boss'?10:5;
    const leash = m.kind==='boss'?18:9;
    const targets=actors.filter(a=>dist(m,a)<=aggroRange&&visible(m,a)&&(m.kind!=='slime'||m.aggro));
    // The heavy ones of a squad draw the enemy to themselves.
    const draw=a=>dist(m,a)-(a.kind==='pet'&&breedOf(a).taunt||0);
    const target=targets.sort((a,b)=>draw(a)-draw(b))[0]??actors.find(a=>a.id===m.aggro&&dist(m,a)<=leash);
    const speed=(s.step||500)*this.slowFactor(m);
    // The leash is tied to the place where it noticed someone, wherever it had strolled to.
    if(!target||m.post&&dist(m,m.post)>leash) {
      m.aggro=null;
      if((m.kind==='boss'||m.elite)&&m.hp<m.maxHp&&this.time-(m.foughtAt||0)>=rules.resetAfter){
        for(const p of this.players.values())if(p.combo?.target===m.id)delete p.combo;
        m.hp=m.maxHp=s.hp;delete m.phase;this.credits.set(m.id,new Set());
      }
      if(m.post&&dist(m,m.post)>1&&this.move(m,this.route(m,m.post,true),speed))return;
      m.post=null;
      return this.roam(m,s,home,speed);
    }
    m.aggro=target.id;
    m.post||=point(m);m.goal=null;
    if(dist(m,target)>range||!visible(m,target)){
      this.move(m,this.route(m,target),speed);
      return;
    }
    m.dx=Math.sign(target.x-m.x);
    m.dy=Math.sign(target.y-m.y);
    if(m.kind==='archer'||m.kind==='zombie'||m.kind==='boss'||m.elite||s.windup||s.bolt){
      m.next=this.time+(range>=2?450:500);
      m.casting={target:target.id,skill:'attack',end:m.next};
      m.castingRange=range;
      return;
    }
    if(target.kind==='mage'&&(s.poison||m.kind==='ghoul')&&this.random()<(s.poison||.25)){
      this.poison(target);
    }
    this.hurt(m,target,s.damage);
    m.next=this.time+(s.cd||1200);
  }

  poison(p){ p.poisonUntil=this.time+8000;p.poisonTick=this.time+2000; }

  tick(){
    this.time+=50;
    if(this.castle?.until<=this.time)this.castle=null;
    while(this.events.length&&this.events[0].time<=this.time-1000) this.events.shift();
    while(this.drops.length&&this.drops[0].expires<=this.time) this.drops.shift();
    for(const [i,t] of this.respawn){
      const boss=spawns[i]?.[0]==='boss',left=t-this.time;
      if(boss&&left<=rules.omen&&left>rules.omen-50)this.tell('古堡傳來鐵甲聲，領主約 30 秒後甦醒');
      if(left>0)continue;
      this.spawnMonster(i);
      if(boss&&this.monsters.has('m'+i))this.tell('黑鐵領主已經甦醒');
    }
    for(const p of this.players.values()){
      if(this.time%5000===0&&(p.weight<laden||safe(p))){
        const gain=5+stat(p,'regen')+(p.blueUntil>=this.time?5:0)+Math.floor(p.level/5);
        p.mp=Math.min(p.maxMp,p.mp+gain);
      }
      if((p.poisonUntil||0)>=this.time&& (p.poisonTick||0)<=this.time){
        p.poisonTick=(p.poisonTick||this.time)+2000;
        this.hurt(p,p,2);
      }
      if(this.drops.length&&this.time%200===0)this.pick(p,true);
      if(p.casting&&p.casting.end<=this.time) this.release(p);
      if(p.stagger>this.time)continue;
      const dest=this.paths.get(p.id);
      if(!dest||p.next>this.time||p.busy>this.time||p.casting) continue;
      const next=this.route(p,dest,true,dest.step);
      if(!next||dest.step||dist(next,dest)===0) this.paths.delete(p.id);
      this.move(p,next);
    }
    if(this.time%1000===0)for(const p of this.players.values()){
      // Less charisma, a smaller squad: the last to come is the first to go.
      const own=this.petsOf(p.id);
      while(own.length>squadSlots(data,p)){const g=own.pop();this.dismiss(g);this.msg(p,'魅力不足，'+g.name+'離開了')}
      if(this.time%5000===0)for(const g of own)if(!(g.hurtAt>this.time-8000))g.hp=Math.min(g.maxHp,g.hp+Math.ceil(g.maxHp*.06));
    }
    for(const g of [...this.pets.values()]) this.guard(g);
    for(const m of this.monsters.values()) this.enemy(m);
  }

  serialize() {
    return {version:2,castle:this.castle,time:this.time,serial:this.serial,events:this.events,drops:this.drops,
      players:[...this.players],monsters:[...this.monsters],pets:[...this.pets],
      paths:[...this.paths],respawn:[...this.respawn],credits:[...this.credits].map(([id,ids])=>[id,[...ids]])};
  }

  static restore(state,experiment=World.experiment) {
    if(!state || (state.version!==1 && state.version!==2)) throw new Error('無法讀取世界存檔');
    const w=new World(Math.random,experiment);
    // if old state came from 32x32 map, reset dynamic world but keep player progress
    const oldMapSize = state.mapSize;
    const isOld = state.version===1 || (oldMapSize && (oldMapSize.w!==map[0].length||oldMapSize.h!==map.length));
    if(isOld){
      // preserve players/progress; migrate old 32x32 positions to safe valid spots
      const players = new Map(state.players||[]);
      for(const [id,p0] of players){
        const migrated={...p0, id, name:p0.name||'法師'};
        const pos=w.freeSpawn();
        if(Number.isInteger(pos.x)&&Number.isInteger(pos.y)&&cell(pos)&&tile(pos)!=='#') { migrated.x=pos.x; migrated.y=pos.y; }
        else { migrated.x=spawn.x; migrated.y=spawn.y; }
        migrated.casting=null;
        migrated.bonus=p0.bonus||{}; migrated.bank=p0.bank||{};
        migrated.lawful=p0.lawful??0; migrated.food=p0.food??100;
        w.players.set(id, w.normalizePlayer(migrated));
      }
      w.time=Number(state.time)||0;
      w.serial=Number(state.serial)||0;
      return w;
    }
    for(const k of ['players','monsters','pets','paths','respawn']) w[k]=new Map(state[k]||[]);
    for(const k of ['time','serial','events','drops','castle']) if(state[k]!==undefined) w[k]=state[k];
    w.credits=new Map((state.credits||[]).map(([id,ids])=>[id,new Set(ids)]));
    // migrate player fields
    for(const [id,p] of w.players){ w.players.set(id, w.normalizePlayer({...p,id})); if(!cell(p)||tile(p)==='#'){ p.x=spawn.x; p.y=spawn.y; } }
    // ensure monster defs exist
    for(const [id,m] of [...w.monsters]){
      if(!w.schools.length||m.kind==='boss'){
        delete m.frozenUntil;delete m.immuneUntil;
      }
      if(!w.schools.length)delete m.frostUntil;
      const idx=Number(String(id).slice(1));
      const def=spawns[idx];
      if(!def || !monsters[m.kind]){ w.monsters.delete(id); continue; }
      // Another kind lives in this den now.
      if(m.kind!==def[0]){ w.monsters.delete(id); w.respawn.set(idx,w.time+1000); continue; }
      if(!Number.isFinite(m.hp) || m.hp<=0){ w.monsters.delete(id); w.respawn.set(idx,w.time+1000); }
      if(!cell(m)||tile(m)==='#'){ m.x=def[1]; m.y=def[2]; }
      // Dens may have moved since the save was made. The monster strolls over by itself.
      m.home={x:def[1],y:def[2]};
    }
    for(let i=0;i<spawns.length;i++){ if(!w.monsters.has('m'+i) && !w.respawn.has(i)) w.respawn.set(i,w.time+1000); }
    return w;
  }
}

World.experiment="solo";