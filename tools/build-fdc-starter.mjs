// Builds the USDA FoodData Central starter set (M3d plan §5, Q7, Q69, Q70).
//
// Usage: node tools/build-fdc-starter.mjs <sr-legacy-dir> <foundation-dir> <YYYY-MM-DD> [out.json]
//
// The two folders hold the unpacked CSV files of these downloads from
// https://fdc.nal.usda.gov/download-datasets; the date is the day they were
// downloaded:
//   FoodData_Central_sr_legacy_food_csv_2018-04.zip
//     sha256 b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0
//   FoodData_Central_foundation_food_csv_2026-10-29.zip
//     sha256 c3158a5d1b758f56ef20ec76d93603d2bf872e739d51f5f3079e3ef46181351a
// One of USDA's servers still sent an older, broken copy of the second file on
// 2026-12-22 (1.1 MB, without food.csv). Download it again if that happens.
//
// The data is in the public domain (CC0); USDA asks to be cited. Czech names
// are our own translations. Nothing here comes from NutriDatabáze.
//
// SR Legacy is the main source: its foods have energy, fibre and saturated
// fat, which many Foundation foods lack. Foundation fills gaps in SR Legacy.
// Left out on purpose (Q69): Czech dishes, bread and common dairy.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import Papa from 'papaparse';

/** FDC id → Czech name. Raw weight unless the name says otherwise. */
const FOODS = {
  // ---- Poultry
  171077: 'Kuřecí prsa bez kůže, syrová',
  171477: 'Kuřecí prsa bez kůže, pečená',
  171534: 'Kuřecí prsa bez kůže, grilovaná',
  173627: 'Kuřecí horní stehno bez kůže, syrové',
  172388: 'Kuřecí horní stehno bez kůže, pečené',
  172385: 'Kuřecí horní stehno s kůží, syrové',
  173625: 'Kuřecí horní stehno s kůží, pečené',
  172373: 'Kuřecí palička s kůží, syrová',
  173612: 'Kuřecí palička s kůží, pečená',
  172378: 'Kuřecí stehno celé s kůží, syrové',
  173617: 'Kuřecí stehno celé s kůží, pečené',
  172390: 'Kuřecí křídla s kůží, syrová',
  173630: 'Kuřecí křídla s kůží, pečená',
  171447: 'Kuře celé s kůží, syrové',
  171450: 'Kuře celé s kůží, pečené',
  171116: 'Kuřecí mleté maso, syrové',
  171117: 'Kuřecí mleté maso, opečené',
  171060: 'Kuřecí játra, syrová',
  171061: 'Kuřecí játra, vařená',
  171098: 'Krůtí prsa bez kůže, syrová',
  171496: 'Krůtí prsa bez kůže, pečená',
  171090: 'Krůtí tmavé maso bez kůže, syrové',
  171091: 'Krůtí tmavé maso bez kůže, pečené',
  171505: 'Krůtí mleté maso, syrové',
  171506: 'Krůtí mleté maso, opečené',
  172408: 'Kachna s kůží, syrová',
  172409: 'Kachna s kůží, pečená',
  174470: 'Husa s kůží, syrová',
  172412: 'Husa s kůží, pečená',

  // ---- Beef and veal
  174760: 'Hovězí libové maso (průměr), syrové',
  170208: 'Hovězí libové maso (průměr), tepelně upravené',
  171765: 'Hovězí svíčková, libová, syrová',
  174004: 'Hovězí svíčková, libová, pečená',
  171760: 'Hovězí vrchní šál, libový, syrový',
  174007: 'Hovězí vrchní šál, libový, pečený',
  173998: 'Hovězí váleček, libový, syrový',
  170633: 'Hovězí váleček, libový, pečený',
  168607: 'Hovězí hrudí, libové, syrové',
  170612: 'Hovězí hrudí, libové, dušené',
  169480: 'Hovězí plec, libová, syrová',
  171200: 'Hovězí plec, libová, dušená',
  174036: 'Hovězí mleté maso, 20 % tuku, syrové',
  171799: 'Hovězí mleté maso, 20 % tuku, opečené',
  174030: 'Hovězí mleté maso, 10 % tuku, syrové',
  171794: 'Hovězí mleté maso, 10 % tuku, opečené',
  171790: 'Hovězí mleté maso, 5 % tuku, syrové',
  174028: 'Hovězí mleté maso, 5 % tuku, opečené',
  169451: 'Hovězí játra, syrová',
  168626: 'Hovězí játra, dušená',
  175268: 'Telecí kýta, syrová',
  173821: 'Telecí kýta, pečená',
  175290: 'Telecí mleté maso, syrové',

  // ---- Pork
  168249: 'Vepřová panenka, libová, syrová',
  168250: 'Vepřová panenka, libová, pečená',
  168230: 'Vepřová pečeně, libová, syrová',
  168233: 'Vepřová pečeně, libová, pečená',
  168286: 'Vepřová kotleta bez kosti, syrová',
  168298: 'Vepřová kotleta bez kosti, opečená',
  168224: 'Vepřová kýta, libová, syrová',
  168225: 'Vepřová kýta, libová, pečená',
  167843: 'Vepřová plec, syrová',
  167844: 'Vepřová plec, pečená',
  168259: 'Vepřová krkovice, pečená',
  167812: 'Vepřový bok, syrový',
  167853: 'Vepřová žebra, syrová',
  169178: 'Vepřová žebra, pečená',
  168372: 'Vepřové mleté maso, 16 % tuku, syrové',
  169192: 'Vepřové mleté maso, 16 % tuku, opečené',
  169190: 'Vepřové mleté maso, 4 % tuku, syrové',
  167862: 'Vepřová játra, syrová',
  168277: 'Slanina (bacon), syrová',
  168322: 'Slanina (bacon), opečená',

  // ---- Lamb, game, rabbit
  174370: 'Jehněčí mleté maso, syrové',
  172521: 'Králík, syrový',
  174346: 'Králík, dušený',
  173855: 'Srnčí nebo jelení maso, syrové',
  175085: 'Srnčí nebo jelení maso, pečené',
  175297: 'Divočák, syrový',
  175298: 'Divočák, pečený',

  // ---- Fish and seafood
  175167: 'Losos atlantský, farmový, syrový',
  175168: 'Losos atlantský, farmový, pečený',
  173687: 'Losos uzený',
  173717: 'Pstruh duhový, farmový, syrový',
  173718: 'Pstruh duhový, farmový, pečený',
  171952: 'Kapr, syrový',
  171955: 'Treska obecná, syrová',
  171956: 'Treska obecná, pečená',
  175130: 'Treska aljašská (pollock), syrová',
  173681: 'Treska aljašská (pollock), pečená',
  174200: 'Halibut, syrový',
  175116: 'Sleď, syrový',
  175119: 'Makrela, syrová',
  175120: 'Makrela, pečená',
  175139: 'Sardinky v oleji, okapané',
  174183: 'Ančovičky v oleji, okapané',
  175159: 'Tuňák žlutoploutvý, syrový',
  172006: 'Tuňák žlutoploutvý, pečený',
  173709: 'Tuňák ve vlastní šťávě, okapaný',
  173708: 'Tuňák v oleji, okapaný',
  173680: 'Štika, syrová',
  175128: 'Candát, syrový',
  175176: 'Tilápie, syrová',
  175177: 'Tilápie, pečená',
  174210: 'Krevety, syrové',
  171971: 'Krevety, vařené',
  174216: 'Slávky, syrové',
  174223: 'Kalamáry, syrové',

  // ---- Eggs and less common cheeses
  171287: 'Vejce slepičí, syrové',
  173424: 'Vejce slepičí, vařené natvrdo',
  172183: 'Vaječný bílek, syrový',
  172184: 'Vaječný žloutek, syrový',
  172191: 'Vejce křepelčí, syrové',
  170848: 'Parmazán',
  173420: 'Feta',
  170851: 'Ricotta z plnotučného mléka',
  173435: 'Kozí sýr, měkký',

  // ---- Cereals, flours, pasta, rice
  173904: 'Ovesné vločky, suché',
  173905: 'Ovesné vločky, vařené ve vodě',
  168872: 'Ovesné otruby',
  168877: 'Rýže bílá dlouhozrnná, syrová',
  168878: 'Rýže bílá dlouhozrnná, vařená',
  169707: 'Rýže parboiled, syrová',
  169708: 'Rýže parboiled, vařená',
  169703: 'Rýže natural (hnědá), syrová',
  169704: 'Rýže natural (hnědá), vařená',
  2710825: 'Rýže černá, syrová',
  169742: 'Rýžové nudle, suché',
  168914: 'Rýžové nudle, vařené',
  169736: 'Těstoviny, suché',
  169737: 'Těstoviny, vařené',
  169738: 'Těstoviny celozrnné, suché',
  168910: 'Těstoviny celozrnné, vařené',
  169731: 'Vaječné nudle, suché',
  169732: 'Vaječné nudle, vařené',
  169699: 'Kuskus, suchý',
  169700: 'Kuskus, vařený',
  170688: 'Bulgur, suchý',
  170287: 'Bulgur, vařený',
  168874: 'Quinoa, suchá',
  168917: 'Quinoa, vařená',
  170685: 'Pohanka loupaná pražená, suchá',
  170686: 'Pohanka loupaná pražená, vařená',
  169702: 'Jáhly, suché',
  168871: 'Jáhly, vařené',
  170284: 'Ječné kroupy, suché',
  170285: 'Ječné kroupy, vařené',
  169745: 'Špalda, zrno, suchá',
  169697: 'Kukuřičná mouka hrubá (polenta), suchá',
  168936: 'Pšeničná mouka hladká',
  168893: 'Pšeničná mouka celozrnná',
  169715: 'Pšeničná krupice (semolina)',
  2003587: 'Špaldová mouka celozrnná',
  168885: 'Žitná mouka tmavá',
  170687: 'Pohanková mouka',
  168898: 'Rýžová mouka hnědá',
  169698: 'Kukuřičný škrob',
  169722: 'Pšeničné otruby',
  168892: 'Pšeničné klíčky',
  168147: 'Pšeničný lepek (seitan, suchý)',

  // ---- Legumes and soya
  172420: 'Čočka, suchá',
  172421: 'Čočka, vařená',
  174284: 'Čočka červená, suchá',
  173756: 'Cizrna, suchá',
  173757: 'Cizrna, vařená',
  173744: 'Fazole červené, suché',
  175194: 'Fazole červené, vařené',
  175202: 'Fazole bílé, suché',
  175203: 'Fazole bílé, vařené',
  173734: 'Fazole černé, suché',
  173735: 'Fazole černé, vařené',
  172428: 'Hrách půlený, suchý',
  172429: 'Hrách půlený, vařený',
  174270: 'Sójové boby, suché',
  174271: 'Sójové boby, vařené',
  172448: 'Tofu, tuhé',
  174289: 'Hummus',
  172442: 'Miso',
  174288: 'Cizrnová mouka',

  // ---- Vegetables
  170438: 'Brambory vařené ve slupce',
  170440: 'Brambory vařené bez slupky',
  170026: 'Brambory, syrové',
  170093: 'Brambory pečené se slupkou',
  168482: 'Batáty, syrové',
  168483: 'Batáty, pečené',
  168484: 'Batáty, vařené',
  170393: 'Mrkev, syrová',
  170394: 'Mrkev, vařená',
  170417: 'Pastinák, syrový',
  170400: 'Celer bulvový, syrový',
  169988: 'Celer řapíkatý, syrový',
  169145: 'Červená řepa, syrová',
  169146: 'Červená řepa, vařená',
  169276: 'Ředkvičky, syrové',
  168451: 'Ředkev bílá (daikon), syrová',
  168424: 'Kedlubna, syrová',
  170000: 'Cibule, syrová',
  170005: 'Jarní cibulka, syrová',
  169230: 'Česnek, syrový',
  169246: 'Pórek, syrový',
  169994: 'Pažitka, čerstvá',
  170416: 'Petrželová nať, čerstvá',
  169997: 'Koriandr, čerstvý',
  169231: 'Zázvor, čerstvý',
  169975: 'Zelí bílé, syrové',
  169976: 'Zelí bílé, vařené',
  169977: 'Zelí červené, syrové',
  169279: 'Kysané zelí',
  170392: 'Kimchi',
  170388: 'Kapusta hlávková, syrová',
  168421: 'Kadeřávek (kale), syrový',
  169979: 'Čínské zelí, syrové',
  170390: 'Pak choi, syrový',
  170383: 'Růžičková kapusta, syrová',
  169971: 'Růžičková kapusta, vařená',
  170379: 'Brokolice, syrová',
  169967: 'Brokolice, vařená',
  169986: 'Květák, syrový',
  170397: 'Květák, vařený',
  168462: 'Špenát, syrový',
  168463: 'Špenát, vařený',
  169387: 'Rukola',
  168429: 'Salát hlávkový',
  169248: 'Salát ledový',
  169247: 'Salát římský',
  168409: 'Okurka salátová se slupkou',
  170457: 'Rajčata, syrová',
  170501: 'Rajčata drcená v konzervě',
  170459: 'Rajčatový protlak',
  168567: 'Rajčata sušená',
  170108: 'Paprika červená, syrová',
  170427: 'Paprika zelená, syrová',
  170106: 'Chilli papričky červené, syrové',
  169291: 'Cuketa, syrová',
  169292: 'Cuketa, vařená',
  169228: 'Lilek, syrový',
  168448: 'Dýně, syrová',
  169295: 'Dýně máslová, syrová',
  169296: 'Dýně máslová, pečená',
  169998: 'Kukuřice cukrová, syrová',
  169999: 'Kukuřice cukrová, vařená',
  169214: 'Kukuřice v konzervě, okapaná',
  170419: 'Hrášek zelený, syrový',
  170420: 'Hrášek zelený, vařený',
  169961: 'Fazolové lusky, syrové',
  169141: 'Fazolové lusky, vařené',
  168389: 'Chřest, syrový',
  168390: 'Chřest, vařený',
  169385: 'Fenykl, syrový',
  169251: 'Žampiony, syrové',
  169252: 'Žampiony, vařené',
  168580: 'Hlíva ústřičná, syrová',
  169242: 'Houby shiitake, syrové',
  168422: 'Lišky, syrové',

  // ---- Fruit
  171688: 'Jablko se slupkou',
  169118: 'Hruška',
  173944: 'Banán',
  169097: 'Pomeranč',
  169105: 'Mandarinka',
  173033: 'Grapefruit',
  167746: 'Citron bez kůry',
  168155: 'Limetka',
  168153: 'Kiwi zelené',
  168211: 'Kiwi zlaté',
  169124: 'Ananas',
  169910: 'Mango',
  169134: 'Granátové jablko',
  169941: 'Kaki (persimon)',
  174683: 'Hroznové víno',
  167762: 'Jahody',
  167755: 'Maliny',
  173946: 'Ostružiny',
  171711: 'Borůvky',
  171722: 'Brusinky (klikva)',
  173964: 'Rybíz červený a bílý',
  173030: 'Angrešt',
  171719: 'Třešně',
  173954: 'Višně',
  171697: 'Meruňky',
  169928: 'Broskev',
  169914: 'Nektarinka',
  169949: 'Švestky a slívy',
  173021: 'Fíky, čerstvé',
  167765: 'Meloun vodní',
  169911: 'Meloun cukrový (honeydew)',
  167758: 'Rebarbora, syrová',
  171705: 'Avokádo',
  168162: 'Švestky sušené',
  168165: 'Rozinky',
  173941: 'Meruňky sušené',
  174665: 'Fíky sušené',
  171726: 'Datle sušené',
  171691: 'Jablka sušená',
  169094: 'Olivy černé v konzervě',
  169096: 'Olivy zelené nakládané',

  // ---- Nuts and seeds
  170567: 'Mandle',
  170187: 'Vlašské ořechy',
  170581: 'Lískové ořechy',
  170162: 'Kešu ořechy',
  170184: 'Pistácie',
  170182: 'Pekanové ořechy',
  170569: 'Para ořechy',
  170178: 'Makadamové ořechy',
  170591: 'Piniové oříšky',
  172430: 'Arašídy',
  173806: 'Arašídy pražené, nesolené',
  172470: 'Arašídové máslo bez soli',
  168588: 'Mandlové máslo',
  170169: 'Kokos, čerstvá dužina',
  170170: 'Kokos strouhaný, neslazený',
  170190: 'Jedlé kaštany, pečené',
  2261420: 'Mandlová mouka',
  170554: 'Chia semínka',
  169414: 'Lněná semínka',
  170148: 'Konopná semínka, loupaná',
  170556: 'Dýňová semínka',
  170562: 'Slunečnicová semínka',
  170150: 'Sezamová semínka',
  170189: 'Tahini (sezamová pasta)',

  // ---- Oils and fats
  171413: 'Olivový olej',
  172336: 'Řepkový olej',
  171025: 'Slunečnicový olej',
  167702: 'Lněný olej',
  171412: 'Kokosový olej',
  171016: 'Sezamový olej',
  173573: 'Avokádový olej',
  171030: 'Olej z vlašských ořechů',
  171401: 'Sádlo vepřové',

  // ---- Sugar, honey, cocoa (Q70)
  169655: 'Cukr krystal',
  169656: 'Cukr moučkový (moučka)',
  168833: 'Cukr hnědý',
  169640: 'Med',
  169593: 'Kakao, neslazené',

  // ---- Salt and spices (Q70)
  173468: 'Sůl',
  170931: 'Pepř černý mletý',
  171329: 'Paprika mletá',
  170918: 'Kmín',
  170923: 'Římský kmín',
  170928: 'Majoránka sušená',
  171328: 'Oregano sušené',
  171317: 'Bazalka sušená',
  170938: 'Tymián sušený',
  171333: 'Rozmarýn sušený',
  170917: 'Bobkový list',
  171315: 'Nové koření mleté',
  171321: 'Hřebíček mletý',
  171326: 'Muškátový oříšek (ořech) mletý',
  171320: 'Skořice mletá',
  170926: 'Zázvor mletý',
  172231: 'Kurkuma mletá',
  170924: 'Kari koření',
  171325: 'Česnek sušený mletý',
  171330: 'Mák',
};

const DATASETS = [
  { name: 'SR Legacy, April 2018', dataType: 'sr_legacy_food' },
  { name: 'Foundation Foods, October 2026', dataType: 'foundation_food' },
];

/** FDC nutrient ids. */
const PROTEIN = 1003;
const FAT = 1004;
const CARBS_BY_DIFFERENCE = 1005;
const FIBRE = 1079;
const SUGARS = 2000;
const SATURATED_FAT = 1258;
const SODIUM_MG = 1093;
const CAFFEINE_MG = 1057;
/** kcal, best first: as published, then from specific Atwater factors, then from general ones. */
const ENERGY_KCAL = [1008, 2048, 2047];

/** Salt = sodium × 2.5 (Reg. (EU) 1169/2011 Annex I). */
const SALT_PER_SODIUM = 2.5;
/** USDA's note on its food aid programme says nothing about the food. */
const PROGRAMME_NOTE = / \(Includes foods for USDA's Food Distribution Program\)/;

const [, , srDir, foundationDir, retrievedOn, outPath = 'src/data/fdc-starter.json'] = process.argv;
if (!srDir || !foundationDir || !/^\d{4}-\d{2}-\d{2}$/.test(retrievedOn ?? '')) {
  console.error('Usage: node tools/build-fdc-starter.mjs <sr-legacy-dir> <foundation-dir> <YYYY-MM-DD> [out.json]');
  process.exit(1);
}

/** Calls `onRow` with each data row, as an object by column name. */
function readCsv(dir, file, onRow) {
  Papa.parse(readFileSync(join(dir, file), 'utf8'), {
    header: true,
    skipEmptyLines: true,
    step: ({ data, errors }) => {
      if (errors.length > 0) throw new Error(`${file}: ${errors[0].message}`);
      onRow(data);
    },
  });
}

const round = (value, decimals) => Number(value.toFixed(decimals));

/** Per 100 g; a value FDC does not have stays null (AGENTS rule 3). */
function nutrientsOf(name, amounts) {
  const get = (id) => amounts.get(id) ?? null;
  const required = (label, value) => {
    if (value === null) throw new Error(`${name}: FDC has no ${label}; pick another food`);
    return value;
  };
  const optional = (value, decimals) => (value === null ? null : round(value, decimals));

  const fibreG = required('fibre', get(FIBRE));
  // The app counts available carbohydrate, as EU labels do; FDC's includes fibre.
  const carbsG = required('carbohydrate', get(CARBS_BY_DIFFERENCE)) - fibreG;
  if (carbsG < -1) throw new Error(`${name}: more fibre than carbohydrate`);
  const sodiumMg = get(SODIUM_MG);
  const caffeineMg = get(CAFFEINE_MG);
  return {
    kcal: round(required('energy', ENERGY_KCAL.map(get).find((v) => v !== null) ?? null), 1),
    proteinG: round(required('protein', get(PROTEIN)), 2),
    fatG: round(required('fat', get(FAT)), 2),
    carbsG: round(Math.max(0, carbsG), 2),
    fibreG: round(fibreG, 2),
    sugarsG: optional(get(SUGARS), 2),
    saturatedFatG: optional(get(SATURATED_FAT), 2),
    saltG: sodiumMg === null ? null : round((sodiumMg * SALT_PER_SODIUM) / 1000, 3),
    // USDA's stated 0 too (Q78). Absent, so not known, where USDA has no value.
    ...(caffeineMg === null ? {} : { caffeineMg: round(caffeineMg, 1) }),
  };
}

const found = new Map();
[srDir, foundationDir].forEach((dir, i) => {
  const { dataType } = DATASETS[i];
  const amounts = new Map();
  readCsv(dir, 'food.csv', (row) => {
    if (row.data_type !== dataType || !(row.fdc_id in FOODS)) return;
    amounts.set(row.fdc_id, new Map());
    found.set(row.fdc_id, { nameEn: row.description.replace(PROGRAMME_NOTE, '').trim(), amounts: amounts.get(row.fdc_id) });
  });
  readCsv(dir, 'food_nutrient.csv', (row) => {
    if (row.amount !== '') amounts.get(row.fdc_id)?.set(Number(row.nutrient_id), Number(row.amount));
  });
});

const problems = [];
const foods = [];
for (const [id, name] of Object.entries(FOODS)) {
  const food = found.get(id);
  if (food === undefined) {
    problems.push(`${name}: no food ${id} in the downloads`);
    continue;
  }
  try {
    foods.push({ fdcId: Number(id), name, nameEn: food.nameEn, nutrients: nutrientsOf(name, food.amounts) });
  } catch (e) {
    problems.push(e.message);
  }
}
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const header = {
  citation: `U.S. Department of Agriculture, Agricultural Research Service. FoodData Central (${DATASETS.map((d) => d.name).join('; ')}). fdc.nal.usda.gov.`,
  licence: 'Public domain (CC0 1.0)',
  retrievedOn,
};
// One food per line, so a change shows as one line in a diff.
const lines = foods.map((f) => `    ${JSON.stringify(f)}`).join(',\n');
writeFileSync(outPath, `${JSON.stringify(header, null, 2).slice(0, -2)},\n  "foods": [\n${lines}\n  ]\n}\n`);
console.log(`Wrote ${foods.length} foods to ${outPath}`);
