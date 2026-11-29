export const NAMES = "Robin & Annami";
export const WEDDING_DATE_LABEL = "5 December 2026";
export const VENUE = "Bona Bona Game Reserve";
// UTC ms for the ceremony start, used by the countdown.
export const TARGET_MS = Date.UTC(2026, 11, 5, 14, 0, 0);
export const MAP_QUERY = "Bona Bona Game Reserve";

export const STORY = [
  {
    year: "2019",
    title: { en: "How We Met", af: "Hoe Ons Ontmoet Het" },
    text: "A mutual friend's braai, a borrowed jersey when the evening turned cold, and a conversation that ran until 2am. Neither of us went home thinking about anyone else.",
    image: "",
  },
  {
    year: "2020",
    title: { en: "Our First Date", af: "Ons Eerste Afspraak" },
    text: "Coffee that turned into lunch that turned into a sunset walk along the promenade. Robin still says he knew right then.",
    image: "/images/story-1.jpg",
  },
  {
    year: "2023",
    title: { en: "The Adventures", af: "Die Avonture" },
    text: "Two passports, far too many road trips, and a shared spreadsheet of every restaurant we want to try. Life simply got better together.",
    image: "",
  },
  {
    year: "2025",
    title: { en: "The Proposal", af: "Die Aansoek" },
    text: "On a quiet stretch of coastline at golden hour, with both our families hiding behind the dunes. She said yes before he finished the sentence.",
    image: "",
  },
];

export const BANKING = [
  { k: "Account Name", af: "Rekeningnaam", v: "A Marx" },
  { k: "Bank", af: "Bank", v: "Discovery Bank" },
  { k: "Account Number", af: "Rekeningnommer", v: "16223059273" },
  { k: "Branch Code", af: "Takkode", v: "679000" },
  { k: "Reference", af: "Verwysing", v: "Your Name & Surname" },
];

export const DAY_TIMELINE = [
  { time: "15:30", title: { en: "Guests arrive", af: "Gaste arriveer" }, note: { en: "Welcome to Bona Bona", af: "Welkom by Bona Bona" }, icon: "arrive" },
  { time: "16:00", title: { en: "Ceremony begins", af: "Seremonie begin" }, note: { en: "Please be seated by 15:45", af: "Neem asb. plaas teen 15:45" }, icon: "rings" },
  { time: "16:45", title: { en: "Family & group photos", af: "Familie- & groepfoto's" }, note: { en: "Photos with the couple", af: "Foto's met die paartjie" }, icon: "camera" },
  { time: "17:00", title: { en: "Canapés & welcome drinks", af: "Kanapees & welkomsdrankies" }, note: { en: "Relax and enjoy", af: "Ontspan en geniet" }, icon: "drinks" },
  { time: "19:00", title: { en: "Reception & dinner", af: "Onthaal" }, note: { en: "Dinner & speeches", af: "Ete & toesprake" }, icon: "dinner" },
  { time: "21:00", title: { en: "Dance floor opens", af: "Dansvloer open" }, note: { en: "Come dance with us", af: "Kom dans saam" }, icon: "dance" },
  { time: "02:00", title: { en: "Venue closes", af: "Venue sluit" }, note: { en: "Travel safely", af: "Ry veilig" }, icon: "moon" },
  { time: { en: "Sun 09:00", af: "So 09:00" }, title: { en: "Sunday breakfast", af: "Sondag-ontbyt" }, note: { en: "Jakkals Restaurant at Bona Bona", af: "Jakkals Restaurant by Bona Bona" }, icon: "sun" },
];

export const ACCOMMODATION = [
  {
    tier: { en: "At the venue", af: "By die venue" },
    note: { en: "Reserved for wedding guests", af: "Vir trougaste gereserveer" },
    items: [
      {
        name: "Bona Bona Game Lodge ⭐",
        desc: {
          en: "All lodging at Bona Bona is reserved exclusively for our wedding guests. If the lodge shows as fully booked online, don't worry — please phone reception directly to make your booking.",
          af: "Alle verblyf by Bona Bona is uitsluitlik vir ons trougaste gereserveer. As die lodge aanlyn as vol wys, moenie bekommerd wees nie — skakel asseblief die ontvangs direk om te bespreek.",
        },
        dist: { en: "The wedding venue", af: "Die trouvenue" },
        price: "bonabona.co.za",
        url: "https://bonabona.co.za",
      },
    ],
  },
  {
    tier: { en: "Nearby", af: "Naby" },
    note: { en: "Book early to avoid disappointment", af: "Bespreek vroeg om teleurstelling te voorkom" },
    items: [
      {
        name: "Motswedi Gasteplaas",
        desc: { en: "Comfortable guest farm a short drive from the reserve.", af: "Gemaklike gasteplaas 'n kort ent van die reservaat." },
        dist: { en: "± 5 km from Bona Bona", af: "± 5 km van Bona Bona" },
        price: "LekkeSlaap ↗",
        url: "https://www.lekkeslaap.co.za/accommodation/motswedi-gaste-plaas",
      },
      {
        name: "Grootbosch Lodge",
        desc: { en: "Relaxed lodge with easy access to the venue.", af: "Ontspanne lodge met maklike toegang tot die venue." },
        dist: { en: "± 10 km from Bona Bona", af: "± 10 km van Bona Bona" },
        price: "grootbosch.co.za",
        url: "https://www.grootbosch.co.za/",
      },
    ],
  },
];

export const TRAVEL_EXTRAS = [
  {
    k: { en: "Getting there", af: "Hoe om daar te kom" },
    lines: {
      en: ["Bona Bona Game Reserve, North West", "± 2 hrs from Johannesburg", "Ample parking at the venue"],
      af: ["Bona Bona Game Reserve, Noordwes", "± 2 uur vanaf Johannesburg", "Volop parkering by die venue"],
    },
  },
  {
    k: { en: "Good to know", af: "Goed om te weet" },
    lines: {
      en: ["Book accommodation as early as possible", "Phone reception if the lodge shows full", "Bring layers — bushveld evenings cool down"],
      af: ["Bespreek verblyf so vroeg moontlik", "Skakel ontvangs as die lodge vol wys", "Bring lae aan — bosveldaande koel af"],
    },
  },
  {
    k: { en: "Sunday send-off", af: "Sondag-afskeid" },
    lines: {
      en: ["Breakfast at Jakkals Restaurant", "On the reserve · from 09:00", "A relaxed farewell before you travel"],
      af: ["Ontbyt by Jakkals Restaurant", "Op die reservaat · vanaf 09:00", "Ontspanne afskeid voor jy ry"],
    },
  },
];

export const GROOMSMEN = [
  { name: "Matt Brooks", role: "role_bestman" as const },
  { name: "PJ Marx", role: "role_groomsman" as const },
  { name: "Duan Steenkamp", role: "role_groomsman" as const },
  { name: "Stefan Pretorius", role: "role_groomsman" as const },
  { name: "MD Laubscher", role: "role_groomsman" as const },
  { name: "Evan Roos", role: "role_groomsman" as const },
  { name: "Marnus Aucamp", role: "role_groomsman" as const },
];

export const BRIDESMAIDS = [
  { name: "Marica Marx", role: "role_moh" as const },
  { name: "Mila Brooks", role: "role_bridesmaid" as const },
  { name: "Jessi Brooks", role: "role_bridesmaid" as const },
  { name: "Nicole Steenkamp", role: "role_bridesmaid" as const },
  { name: "Kara Pretorius", role: "role_bridesmaid" as const },
  { name: "Nicola Gouws", role: "role_bridesmaid" as const },
  { name: "Danielle Brink", role: "role_bridesmaid" as const },
];

export const FAQ = [
  {
    en: ["What time should I arrive?", "Please arrive by 15:30 so we can begin the ceremony promptly at 16:00."],
    af: ["Hoe laat moet ek daar wees?", "Kom gerus teen 15:30 aan, sodat ons stiptelik om 16:00 kan begin."],
  },
  {
    en: ["Is parking available?", "Yes — free, secure parking is available on-site with attendants to guide you."],
    af: ["Is daar parkering?", "Ja — gratis, veilige parkering is by die venue beskikbaar met helpers om jou te lei."],
  },
  {
    en: ["Is the ceremony indoors or outdoors?", "The ceremony is outdoors in the bushveld, with a covered area on standby should the weather turn."],
    af: ["Is die seremonie binne of buite?", "Die seremonie is buite in die bosveld, met 'n oordekte area gereed indien die weer draai."],
  },
  {
    en: ["Can children attend?", "We love your little ones. Children are welcome at the celebration."],
    af: ["Mag kinders bywoon?", "Absoluut — ons is mal oor jul kleintjies. Kinders is baie welkom."],
  },
  {
    en: ["What is the dress code?", "Formal, in earthy chocolate tones. Think elegant — and bring something warm for the evening, it cools down."],
    af: ["Wat is die kleredrag?", "Formeel in aardse sjokoladebruin. Dink elegant — en bring iets warms vir die aand, dit koel af."],
  },
  {
    en: ["What happens if it rains?", "We have a beautiful covered area, so the celebration continues rain or shine."],
    af: ["Wat gebeur as dit reën?", "Ons het 'n pragtige oordekte area, so die fees gaan voort reën of skyn."],
  },
  {
    en: ["Can I take photos?", "During the ceremony we ask for an unplugged moment — after that, snap away and tag us so we can relive every moment!"],
    af: ["Mag ek foto's neem?", "Tydens die seremonie vra ons 'n \"unplugged\" oomblik — daarna, neem gerus foto's en merk ons!"],
  },
  {
    en: ["Who do I contact with questions?", "See the Contact page — our coordinators are happy to help with anything."],
    af: ["Wie kontak ek met vrae?", "Kyk op die Kontak-bladsy — ons help jou graag met enigiets."],
  },
];

export const CONTACTS = [
  { role: { en: "The Bride", af: "Die Bruid" }, name: "Annami", phone: "071 895 5303", email: "annamimarx@gmail.com" },
  { role: { en: "The Groom", af: "Die Bruidegom" }, name: "Robin", phone: "079 483 1902", email: "robinbrooksone@gmail.com" },
  { role: { en: "Maid of Honour", af: "Strooimeisie" }, name: "Marica Marx", phone: "076 990 8732", email: "maricamarx@gmail.com" },
  { role: { en: "Accommodation & Transport", af: "Verblyf & Vervoer" }, name: "Bona Bona", phone: "071 674 9969", email: "info@bonabona.co.za" },
];

function bl(en: string, af: string) {
  return { en, af };
}

// Bump BW_QUESTIONS_VERSION whenever this list changes, so the live site
// swaps it in (see upgradeBwQuestions) for any round nobody has entered yet.
export const BW_QUESTIONS_VERSION = 2;

export const BW_QUESTIONS = {
  ceremony: [
    {
      q: bl("How many bridesmaids will cry?", "Hoeveel bridesmaids gaan huil?"),
      options: [bl("Over 4.5", "Oor 4.5"), bl("Under 4.5", "Onder 4.5")],
    },
    {
      q: bl("How many groomsmen will cry?", "Hoeveel groomsmen gaan huil?"),
      options: [bl("Over 1.5", "Oor 1.5"), bl("Under 1.5", "Onder 1.5")],
    },
    {
      q: bl("Will Togo make it down the aisle on his own?", "Gaan Togo alleen by die aisle kan afstap?"),
      options: [bl("Yes", "Ja"), bl("No", "Nee")],
    },
    {
      q: bl("Will Robin cry before Annami reaches him?", "Gaan Robin huil voor Annami by hom aankom?"),
      options: [bl("Yes", "Ja"), bl("No", "Nee")],
    },
    {
      q: bl("How long is the minister's sermon?", "Hoe lank is die dominee se preek?"),
      options: [bl("Under 15 min", "Onder 15 min"), bl("Over 15 min", "Oor 15 min")],
    },
    {
      q: bl("How many babies will cry during the ceremony?", "Hoeveel babas gaan huil tydens die seremonie?"),
      options: [bl("Over 4.5", "Oor 4.5"), bl("Under 4.5", "Onder 4.5")],
    },
    {
      q: bl("Will the bride be late?", "Gaan die bruid laat wees?"),
      options: [bl("Yes", "Ja"), bl("No", "Nee")],
    },
    {
      q: bl("Will Annami's hair be up or down?", "Gaan Annami se hare vas of los wees?"),
      options: [bl("Up", "Vas"), bl("Down", "Los")],
    },
    {
      q: bl("Will Oom Pieter shake Robin's hand or give him a hug?", "Gaan oom Pieter Robin se hand skud of hom 'n druk gee?"),
      options: [bl("Handshake", "Hand skud"), bl("Hug", "Druk")],
    },
    {
      q: bl("Will anyone walk in after Annami?", "Gaan iemand na Annami instap?"),
      options: [bl("Yes", "Ja"), bl("No", "Nee")],
    },
  ],
  reception: [
    {
      q: bl("When will the first shot be downed?", "Wanneer gaan die eerste shot gedrink word?"),
      options: [bl("Before 20:00", "Voor 20:00"), bl("After 20:00", "Na 20:00")],
    },
    {
      q: bl("Who will cry more during the speeches?", "Wie gaan meer huil tydens die speeches?"),
      options: [bl("Pieter & Paula", "Pieter en Paula"), bl("Jannie & Adri", "Jannie en Adri")],
    },
    {
      q: bl("When was the first dance song released?", "Wanneer het die first dance liedjie uitgekom?"),
      options: [bl("Before 2000", "Voor 2000"), bl("After 2000", "Na 2000")],
    },
    {
      q: bl("Will Togo make an appearance at the reception?", "Gaan Togo 'n appearance maak by die onthaal?"),
      options: [bl("Yes", "Ja"), bl("No", "Nee")],
    },
    {
      q: bl("Will the MCs do the safety briefing introduction?", "Gaan die MCs die safety briefing introduction doen?"),
      options: [bl("Yes", "Ja"), bl("No", "Nee")],
    },
    {
      q: bl("How long will the first speech be?", "Hoe lank gaan die eerste speech wees?"),
      options: [bl("Over 4:30 min", "Oor 4:30 min"), bl("Under 4:30 min", "Onder 4:30 min")],
    },
    {
      q: bl("When will the first woman take off her heels?", "Hoe laat gaan die eerste vrou haar hakke uittrek?"),
      options: [bl("Before 20:00", "Voor 20:00"), bl("After 20:00", "Na 20:00")],
    },
    {
      q: bl("Will more groomsmen or bridesmaids give a speech?", "Gaan meer groomsmen of bridesmaids 'n speech gee?"),
      options: [bl("Groomsmen", "Groomsmen"), bl("Bridesmaids", "Bridesmaids")],
    },
    {
      q: bl("How many people had to fly in for the wedding?", "Hoeveel mense moes vlieg om by die troue uit te kom?"),
      options: [bl("Over 25.5", "Oor 25.5"), bl("Under 25.5", "Onder 25.5")],
    },
  ],
};

export type BwGame = keyof typeof BW_QUESTIONS;
