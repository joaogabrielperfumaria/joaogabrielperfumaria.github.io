// Máscaras da foto original em 120 × 120, por arquivo (independentes do estoque).
// [topo, encaixe da tampa, base, meia largura, contorno da tampa, contorno do corpo]
// Coordenadas na foto 120 × 120: topo, encaixe, base, meia largura, tampa e corpo.
// Compartilhamos contornos só quando o enquadramento das fotos também coincide.
const series = (files, shape, prefix = "") => Object.fromEntries(files.split(" ").map(file => [prefix + file, shape]));
const nasomatto = (seam, width, cap) => [18, seam, 101.5, width, cap,
  `M53.8 ${seam}H67.3V63H71Q72.4 63 72.4 64.5V101.5H49.4V64.5Q49.4 63 51 63H53.8Z`];
const ortoParisi = [10.5, 45.4, 110.7, 22,
  "M47.4 15C47.4 9 70.5 9 70.5 15V40C70.5 47 48 47 48 40Z",
  "M51 43.8Q59 46.5 67 43.8L68 47C76 54 81 57 81.3 64V99Q81.3 102 79 103L69 110Q66 111.5 63 110L42 97Q40 96 40 93L38.8 60C38.8 55 44 52 50 47Z"];

const amouage = [5.5, 28.5, 103.5, 21,
  "M49.5 6.8 Q60 4.5 70.4 6.8 V28 Q60 29 49.5 28Z",
  "M52 28H68V31.5Q80.5 37 80.5 52V103Q60 104 39.5 103V52Q39.5 37 52 31.5Z"];
const bdk = [28, 43, 86, 13,
  "M49.5 43V35Q49.5 28.5 60 28.5T70.5 35V43Z",
  "M54 43H66V47L72.5 48.5V78Q72.5 86 69 86H51Q47 86 47 78V48.5L54 47Z"];
const bortnikoff = [4, 28, 111, 31,
  "M44 4H80V28H44Z","M46 28H78V35Q91 34 91 41V106Q91 111 86 111H38Q33 111 33 106V41Q33 35 46 35Z"];
const goldfield = [9.5, 30, 110, 23,
  "M52.5 31V13C52.5 8 73 8 73 13V31Z","M55 30H71V33H82.5V102L73 110H37V45L44 34L55 33Z"];
const hind = [9, 31, 110, 25,
  "M50 31L46.5 15Q45 9.5 50 9.5H70Q75 9.5 73.5 15L70 31Z",
  "M50 30H70V37L84 42Q85 66 79 110H41Q35 66 36 42L50 37Z"];
const house = [9, 42, 109, 22,
  "M38.5 42V32C39 2 81 2 81.5 32V42Z","M53 41H67V46H81.5V106Q81 110 60 109Q39 110 38.5 106V46H53Z"];
// As fotos de 40 ml já têm fundo transparente. Separe só a tampa e o gargalo.
const house40 = (top, seam, bottom, half) => [top, seam, bottom, half,
  `M0 0H120V${seam}H0Z`, `M52 ${seam - .15}H67V57.5H120V120H0V57.5H52Z`];
const loumari = [9.5, 30, 104, 21,
  "M50 30C50 25 44 28 44.5 17C44.5 7 75.5 7 75.5 17C76 28 70 25 70 30Z",
  "M50 30H70V33C71 38 81 39 81 52V98Q81 104 76 104H44Q39 104 39 98V52C39 39 49 38 50 33Z"];
const queen = "M52 43L51 24L48 11L58 14Q60 5 62 14L68 15L69 31L67 43Z";
const grand = "M55 47L54 26L59 24L58 20L60 17.5L62 20L61 24L66 26L65 47Z";
const chessBody = "M55 47H65L73 50L71 88Q60 91 49 88L47 50Z";
const shapes = {
  "amouage-line-618": amouage, "amouage-remain": amouage,
  "oud-abramad": bdk, "vanille-leather": bdk,
  "boadicea-the-victorious-1907": [12, 28, 108.9, 34,
    "M47.5 13.6Q47.6 12.2 60 12Q72.4 12.2 72.6 13.6L72.8 15.8Q74.9 16.6 74.9 18.3Q74.8 19.7 73.7 19.8Q73.4 23.5 71.3 25.7Q69.6 27.4 67.3 28H52.3Q49.8 27.4 48.3 25.7Q46.2 23.5 45.8 19.8Q44.4 19.7 44.4 18.3Q44.4 16.6 47.2 15.8Z",
    "M52.2 27.9H67.3V39.8Q67.5 41 70.4 42.2A33.6 32.7 0 0 1 93.6 73.3A33.6 36 0 0 1 80.6 101.5L80.4 107.3Q80.2 108.8 79 108.8H41.5Q40.3 108.8 40.2 107.3L39.5 101.5A33.6 36 0 0 1 26.4 73.3A33.6 32.7 0 0 1 49.6 42.2Q52.2 41 52.2 39.8Z"],
  "cuir-de-cerise": bortnikoff, "sambac-rouge": bortnikoff,
  "mangostino": [28,49,92,20,"M50 49V30Q60 27 70 30V49Z","M53 49H67V53H79V92H41V53H53Z"],
  "patchouli-noir": [25,47,92,20,"M49 47V26Q60 24 71 26V47Z","M53 47H67V52H80V92H40V52H53Z"],
  "royal-princess-oud": [40,59,108,18,"M53.5 59L52 44Q59 37 67 44L66 59Z","M54 59H66Q65 68 77.5 71V106Q60 110 42.5 106V71Q55 68 54 59Z"],
  "balade-sauvage": [1,28,119,19,"M48 28V3Q60 -1 72 3V28Z","M48 28H72L78.5 30V116Q77 119 60 119T41.3 116V30Z"],
  "purple-oud": [10,33,110,16,"M50 33V11Q60 8.5 70 11V33Z","M50 33H70L75.5 35V108Q60 112 44.5 108V35Z"],
  "goldfield-banks-ingenious-ginger": goldfield, "goldfield-banks-sunset-hour-dark-peach": goldfield,
  "chantilly": [36,52,96,9,"M52 36H69V52H52Z","M53 52H68V55H69V96H52V55H53Z"],
  "hind-al-oud-alifi": hind, "hind-al-oud-patchouli": hind, "hind-al-oud-pink-musk": hind,
  "house-of-bo-cosmos": house, "house-of-bo-el-sireno": house, "house-of-bo-infinitoud": house, "house-of-bo-oro-verde": house,
  "house-of-bo-cosmos-40ml": house40(26, 55.75, 93.9, 27.4),
  "house-of-bo-infinitoud-40ml": house40(27.5, 56.04, 92.8, 25.7),
  "house-of-bo-oro-verde-40ml": house40(26.5, 56.12, 92.8, 26.2),
  "house-of-sillage-love-is-in-the-air": [13,58,106,48,"M13 55C21 0 99 0 107 55Q60 61 13 55Z","M14 55Q60 61 106 55Q94 82 92 104Q60 109 28 104Q26 82 14 55Z"],
  "kajal-homme-iii": [10,24,109,28,"M33 13Q60 8 87 13V23H33Z","M47 23H73V34H78Q84.5 34 84.5 41V102Q84 109 77 109H43Q35.5 109 35.5 102V41Q35.5 34 42 34H47Z"],
  "kilian-angel-s-share-paradis": [9,49,110,39,"M21 49V12Q60 7 99 12V49Z","M21 49H99L98 108Q60 113 22 108Z"],
  "pink-milk": [3,36,117,30,"M52 36C38 32 34 3 59 3C84 3 82 32 67 36Z","M51 36H68L89.5 38V117H30.5V38Z"],
  "summer-hammer": [17,46,119,27,"M52 46C40 41 37 17 60 17C83 17 78 41 68 46Z","M51 46H69L86 49V119H34V49Z"],
  "loumari-maydan": loumari, "loumari-noble-cavale": loumari, "loumari-saja": loumari,
  "mind-games-arabian-mate": [9,49,100,16,"M52 49L52 32L50 12Q75 4 68 32V49Z","M52 49H68L76 51L73 99Q60 102 47 99L44 51Z"],
  "mind-games-check-please": [10,43,96,17,queen,"M52 43H68L76.5 44L74.5 95Q60 97 45.5 95L43.5 44Z"],
  "mind-games-queening": [10,44,108,17,queen,"M52 43H68L77 46L75 108H45L43 46Z"],
  "mind-games-knight-s-tour": [9,53,109,18,"M52 53L52 33L49 12Q77 3 69 33L68 53Z","M52 53H68L78 56L75 108Q60 110 45 108L42 56Z"],
  "mind-games-queenside": [10,41,96,17,"M52 41L50.5 12Q60 9 69.5 12L68 41Z","M52 41H68L77 44L74 95Q60 97 46 95L43 44Z"],
  "checkmate": [18,47,89,13,grand,chessBody], "grand-master": [18,47,89,13,grand,chessBody],
  "kingside": [24,47,89,13,"M55 47L53.5 26Q60 24 66.5 26L65 47Z",chessBody],
  "the-forward": [22,47,90,13,"M54 47L51 23L59 25L60 22L62 25L67 26L66 47Z",chessBody],
  "narcotica-dulce-diablo": [10,20,109,30,"M46 10H73V20H46Z","M50 20H69V32H87Q90 32 90 36V105Q90 109 86 109H34Q30 109 30 105V36Q30 32 34 32H50Z"],

  "black-afgano": nasomatto(55, 15, "M46.2 21Q46.2 18.3 53 18.3H73Q74.4 18.3 74.4 20V52Q74.4 55 72 55H49Q46.2 55 46.2 52Z"),
  blamage: nasomatto(54.5, 24, "M46 22C47 17 78 18 78 22L74.7 54Q58 55 42.5 54L36 37Q37 32 43.5 32Z"),
  duro: nasomatto(55.6, 16, "M46 18.2H75.7V55.6H46Z"),
  sadonaso: nasomatto(54.5, 14, "M47.8 22C47.8 17 74 17 74 22V54.5H47.8Z"),
  "ormonde-jayne-arabesque": [9.5, 23.3, 100.5, 28, "M45 11.5L47 9.5H72L74.2 11.5V21L72 23.3H47L45 21Z",
    "M50 23.2H69V32L87.4 38.4V100Q60 101 32.4 100V38.4L50 32Z"],
  ...series("boccanera brutus seminalis stercus terroni", ortoParisi),
  ...series("dalika elixir-damour zaya", [34.3, 47.8, 87.2, 13.5,
    "M60 34.3Q70.4 39 66.6 47.8H53.4Q49.6 39 60 34.3Z",
    "M54.8 47.7H65.2V52Q73 51.8 73 57V82L69.5 86.3Q60 88 50.5 86.3L46.9 82V57Q46.9 51.8 54.8 52Z"]),
  "parfums-de-marly-althair-exclusif": [9.8, 34.8, 105.5, 27,
    "M46 12C46 9 69.6 9 69.6 12Q69.6 23 68 34.8H47.6Q46 23 46 12Z",
    "M47 34.8H68Q82 34.8 82.3 43V97Q82.3 105.5 74 105.5H42Q33.6 105.5 33.6 97V43Q33.6 34.8 47 34.8Z"],
  ...series("amoral kama luvani masar naki otimo oudian poka tierra vitias", [9.7, 41.5, 110.2, 30,
    "M46 41.5A18.7 18.7 0 1 1 73.8 41.5ZM59 12C48 12 44 25.5 58.8 25.5C73 25.5 70 12 59 12Z",
    "M38 41L83 42Q89 42 89 49L88.3 100Q88.3 105.7 84 106L51 110.2Q49 110.3 47 109.6L35 105Q30.7 104 30.7 98L31 48Q31 41 38 41Z"], "pernoire-"),
  "regalien-hammam": [26.7, 38, 92, 17, "M48.2 27Q60 26.4 72.2 27V37.4Q60 38.4 48.2 37.4Z",
    "M52 37.8H68.6V45.8H75Q76.2 45.8 76.2 48V91.3Q60 92.4 44 91.3V48Q44 45.8 46 45.8H52Z"],
  "rosendo-mateu-5": [9.3, 25.6, 110, 21, "M51.2 9.7Q60 9 68.3 9.7V25.6H51.2Z", "M54 25.5H65.3V31L80.8 32.3L80.1 109.8H39.9L39.4 32.3L54 31Z"],
  "rosendo-mateu-5-elixir": [10, 28.5, 107, 23, "M50.2 10.6Q60 9.8 69 10.6V28.5H50.2Z", "M53.5 28.4H66V31.8H81L82.5 35L81.5 106.8H37.8V32.6L53.5 31.8Z"],
  "bombay-gourmand": [3.5, 16.2, 116.6, 39,
    "M45 4H75.6V15.3L71 16.2H49L45 15.3Z",
    "M49.5 16H71V33.8H86L98.5 45L98 102L87 113Q84 116.6 60 116.6T33 113L22 103L21.4 45L34 33.8H49.5Z"],
  saaqi: [4.7, 17.8, 116.4, 38,
    "M45.7 5H74.5V16.6L71 17.8H49L45.7 16.6Z",
    "M49.4 17.6H70.5L71 36H86L97.3 46L96.7 102L86 113Q82 116.4 60 116.4T34 113L23.6 102L23.1 46L34 36H49Z"],
  "sospiro-dolce-melodia": [18.6, 40.5, 97, 20,
    "M47.7 18.6L53 23.2Q58 22 63 23L68.3 18.6Q68 26 65.2 40.5H51Q48 26 47.7 18.6Z",
    "M51 40.4H65.2Q76.5 42 75.8 54L71 94Q70.5 97 68 97H48Q45.8 97 45.5 94L40.5 54Q40 42 51 40.4Z"],
  "sospiro-mezzo": [16.5, 40.8, 96.3, 18,
    "M49 16.5L54.6 21Q60 19.6 65 21L71 16.5L68 40.8H52.5Z",
    "M52.5 40.7H68Q79 44 77.4 56L72.5 92Q72 96.3 60 96.3T47.8 92L42.8 56Q41 44 52.5 40.7Z"],
  "tauer-l-air-du-desert-marocain-noir": [9.8, 35.7, 110, 38,
    "M47.7 35.7L48 12L50 9.8H70L72 12L72.3 35.7Z",
    "M50.7 35.6H69.3V44L96 64Q97.5 65 97 67L83.5 108Q83 110 81 110H39Q37 110 36.5 108L23 67Q22.5 65 24 64L50.7 44Z"],
  "thameen-opaline": [10, 43.7, 107.3, 31, "M42.4 10.6Q62 9.8 81 10.6L81.6 43.7H42Z", "M48 43.6H75L90.7 46.7V107Q62 107.6 32.8 107V46.7Z"],
  ...series("aphrodisiac-touch beril chypre-toscano crush-on-me hidden-accords izmir kutay mangonifiscent ocean-the-rive", [9.6, 36.7, 110.3, 28,
    "M46.5 12L49 9.6H71L73.5 12V16L69.8 32Q72 36.6 70 36.7H50Q48 36.6 50.2 32L46.5 16Z",
    "M50 36.6H70V38.2H88V75Q88 96 77.2 110.3H42.8Q32 96 32 75V38.2H50Z"], "unique-e-luxury-"),
  "unique-e-luxury-istanbul": [17.7, 40.4, 102, 24,
    "M48.7 20L51 17.7H69L71.3 20V23L68 37L69 40.4H51L52 37L48.7 23Z",
    "M52 40.3H68V41.8H83.5V73Q83.5 90 74 102H46Q36.5 90 36.5 73V41.8H52Z"],
  ...series("xerjoff-40knots xerjoff-alexandria-ii xerjoff-ceylon xerjoff-cruz-del-sur-ii", [9.4, 46.2, 109.5, 22,
    "M57.6 11Q59.7 7.8 61.6 11L69.8 25Q69.8 33 67.9 41Q70 42 69.8 46.2H49.8Q49.3 42 51.6 41Q49.6 33 49.6 25Z",
    "M50.5 46.1H69V48Q81 52 81 66Q81 87 73.4 107L66 109.5H54L47 107Q39.1 87 39.1 66Q39.1 52 50.5 48Z"]),
  ...series("avanguardia fierezza perseveranza", [11, 42, 111.7, 23,
    "M58 12Q59.7 10 61.4 12L68.1 23Q68.1 30 66.6 37L68.4 39V42H51.3V39L53 37Q51.5 30 51.5 23Z",
    "M52 41.9H67.5V44Q82.3 51 82.3 64Q82.3 86 73.6 109.6L66 111.7H54L46 109.6Q37.5 86 37.5 64Q37.5 51 52 44Z"]),
  ...series("xerjoff-blue-hope naxos", [10.5, 42, 109.5, 23,
    "M58 11.6Q59.7 9.2 61.4 11.6L68.2 24Q68.2 30 66.7 36.5L68.4 38.5V42H51V38.5L52.8 36.5Q51.2 30 51.2 24Z",
    "M52 41.9H67.5V44Q82.2 50 82.2 64Q82.2 86 73.6 107L66 109.5H54L46 107Q37.9 86 37.9 64Q37.9 50 52 44Z"]),
  "xerjoff-nero70": [9.6, 43.7, 110.8, 23.7,
    "M58.3 11Q60.2 8.4 62 11L69.4 23.5Q69.6 30 67.9 37L69.5 38.8V41.5L68.9 42V43.7H51.8V42L51.3 41.5V38.8L52.9 37Q51.1 30 50.9 23.5Z",
    "M51.9 43.6H68.9L70.5 44.2Q83.4 50 83.4 64Q83.4 82 75.1 109L70 110.2L66 110.8H54L50 110.2L45.6 109Q36.6 82 36.6 64Q36.6 50 50.6 44.2Z"],
  "xerjoff-p-33": [9.6, 43.7, 110.8, 23.2,
    "M57.9 11Q59.8 8.4 61.6 11L69 23.5Q69.2 30 67.5 37L69.1 38.8V41.5L68.5 42V43.7H51.4V42L50.9 41.5V38.8L52.5 37Q50.7 30 50.5 23.5Z",
    "M51.5 43.6H68.5L70 44.2Q82.7 50 82.7 64Q82.7 82 74.8 108.6L70 110.2L66 110.8H54L50 110.2L45.3 108.6Q37.3 82 37.3 64Q37.3 50 50.2 44.2Z"],
  ...series("erba-gold erba-pura gibeon louis-xv-rose torino21 torino22", [16.8, 51, 109.8, 20,
    "M58 18Q60 15.8 62 18L69 32Q69 39 67 46L69 48V51H51V48L53 46Q51 39 51 32Z",
    "M51.7 50.9H68V53Q79.2 57 79.2 70Q79.2 90 72.5 108.5L66 109.8H54L48 108.5Q41 90 41 70Q41 57 51.7 53Z"]),
};

export function bottleShape(image) {
  return shapes[image?.split("/").pop().replace(/\.webp$/, "")];
}
