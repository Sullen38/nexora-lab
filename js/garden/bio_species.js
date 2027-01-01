/* ============================================================================
 * garden/bio_species.js — БІОСФЕРА: КОЛЕКЦІЯ, 49 УРЯТОВАНИХ ЇСТІВНИХ ВИДІВ (NX.bioSpecies) — файл даних
 * ----------------------------------------------------------------------------
 * Власник (25.12): рівно 42 види (01.01 — плюс 7 грибів: разом 49), по 1–3 рослини на вид, кожен — зі своїм місцем і табличкою; «це має вразити навіть
 * найпедантичнішого ботаніка». Тому про кожен вид тут записано те, з чого потім будуються табличка, малюнок і догляд:
 *   id, sec       — вид і його сектор (назви 4 мовами — js/i18n/*.js, garden.crop.<id>);
 *   latin, family — латина й родина (одні на всі мови); king: 'fungi' — гриби, окреме царство, не рослини;
 *   origin        — центр походження (код; назви центрів — пізніше, разом із картками);
 *   life          — життєвий цикл: annual однорічний (пересівається: поруч дорослий і сіянець), biennial дворічний
 *                   (цвіте на другий рік — один зразок лишають на насіння), perennial багаторічний, fungus гриб;
 *   poll          — запилення: self сам, wind вітер (вентилятори), bee бджоли, buzz джмелі (вібрація), cross — потрібен
 *                   другий сорт поруч, dioecious — окремі чоловіча й жіноча рослини, midge — мікродрони замість мошок,
 *                   none — не запилюється (гриби; банан без насіння);
 *   keep          — як вид зберігається: seed насіння в холодному сховищі, vitro живцями / бульбами в пробірках
 *                   (насінням сорт не передається), live лише живими рослинами (насіння не терпить висушування), spawn
 *                   культура міцелію, host — міцелій живе лише разом із деревом-господарем (мікориза);
 *   chill         — потрібна зимова прохолода (сектор проводить власну «зиму»);
 *   bed           — яке ложе: звичайна грядка або особливе (compost, straw, logs, paddy, gravel, acid, trellis, arch…).
 *   origin — коди центрів: eu Європа, nt помірні ліси Півн. півкулі, ea Сх. Азія, ca Центр. Азія, wa Зах. Азія, med
 *   Середземномор'я, fc Родючий півмісяць, cauc Закавказзя, and Анди, mes Мезоамерика, amz Амазонія, na Півн. Америка,
 *   sa Півд. Азія, sea Півд.-Сх. Азія, af Африка, dis — спірне (редиска: джерела розходяться між Європою й Азією).
 * Звірено 25.12 перед картками: диня — азійського походження, дикий предок в Індії (Sebastian et al., PNAS 2010), не Африка;
 * редиска — спірно. Звірено 25.12 за джерелами: чилі C. chinense — Амазонія; гречка — південний захід Китаю (Nature Plants
 * 2023), перехресне запилення через два типи квіток; полуниця — гібрид, що виник у Бретані у 1750-х; фінік — район
 * Перської затоки (тому «Західна Азія», не Родючий півмісяць); баклажан — два центри: Індія й Півд.-Сх. Азія (Plant J.
 * 2023); кава — насіння «проміжного» типу: звичайного сховища не витримує, колекції тримають живими деревами.
 * Решта — загальновідомі центри походження, окремо не звірялися. Розповіді про види — js/i18n, garden.bio.story.<id>.
 * ========================================================================== */
NX.bioSpecies = (() => {
  const S = (id, sec, latin, family, origin, life, poll, keep, bed, x) => Object.assign({ id, sec, latin, family, origin, life, poll, keep, bed }, x);
  const LIST = [
    // 1 · гриби
    S('champignon', 'mush', 'Agaricus bisporus', 'Agaricaceae', 'eu', 'fungus', 'none', 'spawn', 'compost', { king: 'fungi' }),
    S('oyster', 'mush', 'Pleurotus ostreatus', 'Pleurotaceae', 'nt', 'fungus', 'none', 'spawn', 'straw', { king: 'fungi' }),
    S('shiitake', 'mush', 'Lentinula edodes', 'Omphalotaceae', 'ea', 'fungus', 'none', 'spawn', 'logs', { king: 'fungi' }),
    /* 01.01 (власник: під куполом — 6 грибів, поза куполом — гриби просто на землі; «все має відповідати дійсності»). Колекція — їстівні види,
     * тому замість рейші (лікарський, не їжа) — ерінгі, замість мухомора (отруйний) — підберезник. Культурні ростуть на своєму субстраті:
     * енокі й ерінгі — у пляшках із тирсою, їжовик — на блоці тирси. Дикі (wild: true) — без горщика: білий гриб, підберезник і лисичка
     * мікоризні — живуть лише в парі з деревом, тому keep: 'host' і стоять біля дерев гаю; опеньок росте на пні й розводиться культурою.
     * Культурний енокі — східноазійський Flammulina filiformis (відокремлений від європейського F. velutipes 2018 року, Wang et al.). */
    S('enoki', 'mush', 'Flammulina filiformis', 'Physalacriaceae', 'ea', 'fungus', 'none', 'spawn', 'bottle', { king: 'fungi' }),
    S('hericium', 'mush', 'Hericium erinaceus', 'Hericiaceae', 'nt', 'fungus', 'none', 'spawn', 'block', { king: 'fungi' }),
    S('eryngii', 'mush', 'Pleurotus eryngii', 'Pleurotaceae', 'med', 'fungus', 'none', 'spawn', 'bottle', { king: 'fungi' }),
    S('birchbolete', 'mush', 'Leccinum scabrum', 'Boletaceae', 'nt', 'fungus', 'none', 'host', 'wild', { king: 'fungi', wild: true }),
    S('chanterelle', 'mush', 'Cantharellus cibarius', 'Cantharellaceae', 'eu', 'fungus', 'none', 'host', 'wild', { king: 'fungi', wild: true }),
    S('porcini', 'mush', 'Boletus edulis', 'Boletaceae', 'nt', 'fungus', 'none', 'host', 'wild', { king: 'fungi', wild: true }),
    S('honeyfungus', 'mush', 'Armillaria mellea', 'Physalacriaceae', 'nt', 'fungus', 'none', 'spawn', 'wild', { king: 'fungi', wild: true }),
    // 2 · коренеплоди й цибулини
    S('carrot', 'roots', 'Daucus carota', 'Apiaceae', 'ca', 'biennial', 'bee', 'seed', 'soil'),
    S('beet', 'roots', 'Beta vulgaris', 'Amaranthaceae', 'med', 'biennial', 'wind', 'seed', 'soil'),
    S('radish', 'roots', 'Raphanus sativus', 'Brassicaceae', 'dis', 'annual', 'bee', 'seed', 'soil'),
    S('potato', 'roots', 'Solanum tuberosum', 'Solanaceae', 'and', 'perennial', 'buzz', 'vitro', 'ridge'),
    S('onion', 'roots', 'Allium cepa', 'Amaryllidaceae', 'ca', 'biennial', 'bee', 'seed', 'soil'),
    S('garlic', 'roots', 'Allium sativum', 'Amaryllidaceae', 'ca', 'perennial', 'none', 'vitro', 'soil', { chill: true }),
    // 3 · зернові й насіння
    S('wheat', 'grain', 'Triticum aestivum', 'Poaceae', 'fc', 'annual', 'self', 'seed', 'dry'),
    S('barley', 'grain', 'Hordeum vulgare', 'Poaceae', 'fc', 'annual', 'self', 'seed', 'dry'),
    S('buckwheat', 'grain', 'Fagopyrum esculentum', 'Polygonaceae', 'ea', 'annual', 'bee', 'seed', 'dry'),
    S('maize', 'grain', 'Zea mays', 'Poaceae', 'mes', 'annual', 'wind', 'seed', 'dry'),
    S('pea', 'grain', 'Pisum sativum', 'Fabaceae', 'fc', 'annual', 'self', 'seed', 'trellis'),
    S('sunflower', 'grain', 'Helianthus annuus', 'Asteraceae', 'na', 'annual', 'bee', 'seed', 'dry'),
    S('rice', 'grain', 'Oryza sativa', 'Poaceae', 'ea', 'annual', 'self', 'seed', 'paddy'),
    // 4 · зелень і трави
    S('lettuce', 'greens', 'Lactuca sativa', 'Asteraceae', 'med', 'annual', 'self', 'seed', 'soil'),
    S('spinach', 'greens', 'Spinacia oleracea', 'Amaranthaceae', 'wa', 'annual', 'wind', 'seed', 'soil'),
    S('kale', 'greens', 'Brassica oleracea var. sabellica', 'Brassicaceae', 'med', 'biennial', 'bee', 'seed', 'soil'),
    S('arugula', 'greens', 'Eruca vesicaria', 'Brassicaceae', 'med', 'annual', 'bee', 'seed', 'soil'),
    S('basil', 'greens', 'Ocimum basilicum', 'Lamiaceae', 'sa', 'annual', 'bee', 'seed', 'soil'),
    S('mint', 'greens', 'Mentha spicata', 'Lamiaceae', 'med', 'perennial', 'bee', 'vitro', 'pot'),
    S('dill', 'greens', 'Anethum graveolens', 'Apiaceae', 'med', 'annual', 'bee', 'seed', 'soil'),
    S('parsley', 'greens', 'Petroselinum crispum', 'Apiaceae', 'med', 'biennial', 'bee', 'seed', 'soil'),
    S('lavender', 'greens', 'Lavandula angustifolia', 'Lamiaceae', 'med', 'perennial', 'bee', 'seed', 'gravel'),
    // 5 · плодові овочі
    S('tomato', 'fruitveg', 'Solanum lycopersicum', 'Solanaceae', 'and', 'annual', 'buzz', 'seed', 'string'),
    S('cucumber', 'fruitveg', 'Cucumis sativus', 'Cucurbitaceae', 'sa', 'annual', 'bee', 'seed', 'trellis'),
    S('pepper', 'fruitveg', 'Capsicum annuum', 'Solanaceae', 'mes', 'annual', 'self', 'seed', 'stake'),
    S('chili', 'fruitveg', 'Capsicum chinense', 'Solanaceae', 'amz', 'perennial', 'self', 'seed', 'stake'),   // окремий вид від солодкого перцю (C. annuum); плоди-ліхтарики звисають
    S('eggplant', 'fruitveg', 'Solanum melongena', 'Solanaceae', 'sa', 'annual', 'buzz', 'seed', 'stake'),
    S('melon', 'fruitveg', 'Cucumis melo', 'Cucurbitaceae', 'sa', 'annual', 'bee', 'seed', 'ground'),
    // 6 · сад і ягідник
    S('apple', 'orchard', 'Malus domestica', 'Rosaceae', 'ca', 'perennial', 'cross', 'vitro', 'tree', { chill: true }),
    S('pear', 'orchard', 'Pyrus communis', 'Rosaceae', 'eu', 'perennial', 'cross', 'vitro', 'tree', { chill: true }),
    S('grape', 'orchard', 'Vitis vinifera', 'Vitaceae', 'cauc', 'perennial', 'self', 'vitro', 'arch', { chill: true }),
    S('strawberry', 'orchard', 'Fragaria × ananassa', 'Rosaceae', 'eu', 'perennial', 'bee', 'vitro', 'soil', { chill: true }),
    S('blueberry', 'orchard', 'Vaccinium corymbosum', 'Ericaceae', 'na', 'perennial', 'cross', 'vitro', 'acid', { chill: true }),
    // 7 · сухий клімат
    S('date', 'dry', 'Phoenix dactylifera', 'Arecaceae', 'wa', 'perennial', 'dioecious', 'vitro', 'sand'),
    S('fig', 'dry', 'Ficus carica', 'Moraceae', 'med', 'perennial', 'none', 'vitro', 'sand'),
    S('pomegranate', 'dry', 'Punica granatum', 'Lythraceae', 'wa', 'perennial', 'bee', 'vitro', 'sand'),
    // 8 · тропіки
    S('banana', 'tropic', 'Musa acuminata', 'Musaceae', 'sea', 'perennial', 'none', 'vitro', 'humus'),
    S('cacao', 'tropic', 'Theobroma cacao', 'Malvaceae', 'amz', 'perennial', 'midge', 'live', 'humus'),
    S('coffee', 'tropic', 'Coffea arabica', 'Rubiaceae', 'af', 'perennial', 'self', 'live', 'humus'),
  ];
  LIST.forEach((s, n) => { s.no = n + 1; });
  return { LIST, get: id => LIST.find(s => s.id === id), of: sec => LIST.filter(s => s.sec === sec) };
})();
