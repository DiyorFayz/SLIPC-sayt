import { StaffMember } from '@/types/laboratory';

export const STAFF_MEMBERS: StaffMember[] = [
  // 1. Mudir & Ilmiy rahbarlar
  {
    id: "sharipov",
    name: "Professor Avez Sharipov, DSc",
    image: "/staff/sharipov.jpg",
    category: "leadership",
    hasCabinet: true,
    title: {
      uz: "SLIPC laboratoriya mudiri, professor",
      ru: "Заведующий лабораторией SLIPC, профессор",
      en: "Head of SLIPC Laboratory, Professor"
    },
    room: {
      uz: "In Vivo & Farmakologiya",
      ru: "In Vivo & Фармакология",
      en: "In Vivo & Pharmacology"
    },
    roomCode: "LAB-PH-102",
    quote: {
      uz: "Har bir aniq tajriba — inson salomatligi sari tashlangan ishonchli qadamdir.",
      ru: "Каждый точный эксперимент — уверенный шаг к здоровью человека.",
      en: "Every precise experiment is a confident step toward human health."
    },
    orcid: "0000-0003-1738-0145",
    telegram: "https://t.me/atsharipov",
    color: "#24356F"
  },
  {
    id: "tulyaganov",
    name: "Tulyaganov Bobir Sobirovich, PhD",
    image: "/staff/tulyaganov.svg",
    category: "leadership",
    hasCabinet: true,
    title: {
      uz: "Katta ilmiy xodim, PhD",
      ru: "Старший научный сотрудник, PhD",
      en: "Senior Research Scientist, PhD"
    },
    room: {
      uz: "HPLC & Bioanaliz",
      ru: "ВЭЖХ & Биоанализ",
      en: "HPLC & Bioanalysis"
    },
    roomCode: "LAB-HP-201",
    quote: {
      uz: "Xromatografiya aniqligi — dori xavfsizligi va samaradorligining mustahkam poydevoridir.",
      ru: "Точность хроматографии — надёжный фундамент безопасности и эффективности лекарств.",
      en: "Chromatographic precision is the solid foundation of drug safety and efficacy."
    },
    orcid: "0009-0003-4861-1425",
    color: "#12715A"
  },
  {
    id: "gulyamov",
    name: "Gulyamov Shohid Sharofutdin o'g'li, PhD",
    image: "/staff/gulyamov.svg",
    category: "leadership",
    hasCabinet: true,
    title: {
      uz: "Katta ilmiy xodim, PhD",
      ru: "Старший научный сотрудник, PhD",
      en: "Senior Research Scientist, PhD"
    },
    room: {
      uz: "In Vitro & Kletka",
      ru: "In Vitro & Клетки",
      en: "In Vitro & Cell Biology"
    },
    roomCode: "LAB-IV-101",
    quote: {
      uz: "Hujayra darajasidagi kuzatuv ertangi kun davolash usullarini belgilab beradi.",
      ru: "Наблюдения на клеточном уровне определяют методы лечения завтрашнего дня.",
      en: "Observations at the cellular level shape the therapies of tomorrow."
    },
    orcid: "0000-0003-4512-7104",
    color: "#24356F"
  },
  {
    id: "zakirova",
    name: "Zakirova Ruxsona Yunusovna, PhD",
    image: "/staff/zakirova.svg",
    category: "leadership",
    hasCabinet: true,
    title: {
      uz: "Katta ilmiy xodim, PhD",
      ru: "Старший научный сотрудник, PhD",
      en: "Senior Research Scientist, PhD"
    },
    room: {
      uz: "In Vitro & Hujayra Biologiyasi",
      ru: "In Vitro & Клеточная биология",
      en: "In Vitro & Cell Biology"
    },
    roomCode: "LAB-IV-101",
    quote: {
      uz: "Ilm-fanda sabr va aniqlik biologik jarayonlar sirining eshigini ochadi.",
      ru: "В науке терпение и точность открывают дверь к тайнам биологических процессов.",
      en: "In science, patience and precision unlock the mysteries of biological processes."
    },
    color: "#24356F"
  },

  // 2. Sifat Tizimi Nazoratchisi
  {
    id: "mamajonova",
    name: "Mamajonova M.N.",
    image: "/staff/mamajonova.webp",
    category: "quality",
    hasCabinet: true,
    title: {
      uz: "Sifat tizimi nazoratchisi",
      ru: "Контролер системы качества",
      en: "Quality System Controller"
    },
    room: {
      uz: "Sifat Menejmenti & GLP",
      ru: "Менеджмент качества & GLP",
      en: "Quality Management & GLP"
    },
    roomCode: "LAB-QA-01",
    quote: {
      uz: "GLP standartlari — har bir laboratoriya natijasiga bo'lgan mutlaq ishonch kafolatidir.",
      ru: "Стандарты GLP — гарантия абсолютного доверия к каждому результату лаборатории.",
      en: "GLP standards guarantee absolute confidence in every laboratory result."
    },
    color: "#12715A"
  },

  // 3. Kichik Ilmiy Xodimlar
  {
    id: "fayzullayev",
    name: "Fayzullayev D.T.",
    image: "/staff/fayzullayev.svg",
    category: "researchers",
    hasCabinet: true,
    title: {
      uz: "Kichik ilmiy xodim",
      ru: "Младший научный сотрудник",
      en: "Junior Research Scientist"
    },
    room: {
      uz: "Fitokimyo & Farm Tech",
      ru: "Фитохимия & Фармтех",
      en: "Phytochemistry & Pharm Tech"
    },
    roomCode: "LAB-PC-301",
    quote: {
      uz: "Tabiat xazinasidagi har bir molekula zamonaviy farmakologiya bilan shifoga aylanadi.",
      ru: "Каждая молекула из сокровищницы природы становится лекарством через фармакологию.",
      en: "Every molecule from nature's treasury becomes healing through modern pharmacology."
    },
    orcid: "0009-0002-8668-1478",
    color: "#12715A"
  },
  {
    id: "sulaymonova",
    name: "Sulaymonova N.J.",
    image: "/staff/sulaymonova.svg",
    category: "researchers",
    hasCabinet: true,
    title: {
      uz: "Kichik ilmiy xodim",
      ru: "Младший научный сотрудник",
      en: "Junior Research Scientist"
    },
    room: {
      uz: "Biokimyo & Enzimologiya",
      ru: "Биохимия & Энзимология",
      en: "Biochemistry & Enzymology"
    },
    roomCode: "LAB-BC-202",
    quote: {
      uz: "Biokimyoviy muvozanatni anglash — kasallik ildizini chuqur tushunish demakdir.",
      ru: "Понимание биохимического баланса — ключ к глубокому пониманию природы болезни.",
      en: "Understanding biochemical balance is the key to understanding the root of disease."
    },
    orcid: "0000-0002-1980-6218",
    color: "#24356F"
  },
  {
    id: "xayitboyeva",
    name: "Xayitboyeva Sh.X.",
    image: "/staff/xayitboyeva.webp",
    category: "researchers",
    hasCabinet: true,
    title: {
      uz: "Kichik ilmiy xodim",
      ru: "Младший научный сотрудник",
      en: "Junior Research Scientist"
    },
    room: {
      uz: "Fitokimyo & Farm Tech",
      ru: "Фитохимия & Фармтех",
      en: "Phytochemistry & Pharm Tech"
    },
    roomCode: "LAB-PC-301",
    quote: {
      uz: "Sifatli fitopreparat — ilmiy izlanish, tozalik va qat'iy sinovlar samarasidir.",
      ru: "Качественный фитопрепарат — плод научного поиска, чистоты и строгих испытаний.",
      en: "A quality phytopharmaceutical is the fruit of scientific inquiry, purity, and rigorous testing."
    },
    color: "#12715A"
  },
  {
    id: "xolboyeva",
    name: "Xolboyeva M.O’.",
    image: "/staff/xolboyeva.svg",
    category: "researchers",
    hasCabinet: true,
    title: {
      uz: "Kichik ilmiy xodim",
      ru: "Младший научный сотрудник",
      en: "Junior Research Scientist"
    },
    room: {
      uz: "In Silico & Doking",
      ru: "In Silico & Докинг",
      en: "In Silico & Molecular Docking"
    },
    roomCode: "LAB-IS-101",
    quote: {
      uz: "Kompyuter modellashtirish minglab molekulalar orasidan eng umidli dori nomzodini topadi.",
      ru: "Компьютерное моделирование находит самого перспективного кандидата среди тысяч молекул.",
      en: "Computational modeling discovers the most promising drug candidate among thousands of molecules."
    },
    color: "#24356F"
  },
  {
    id: "yusupova",
    name: "Yusupova N.M.",
    image: "/staff/yusupova.svg",
    category: "researchers",
    hasCabinet: true,
    title: {
      uz: "Kichik ilmiy xodim",
      ru: "Младший научный сотрудник",
      en: "Junior Research Scientist"
    },
    room: {
      uz: "In Vitro & Kletka",
      ru: "In Vitro & Клетки",
      en: "In Vitro & Cell Biology"
    },
    roomCode: "LAB-IV-101",
    quote: {
      uz: "Laboratoriyadagi har bir muvaffaqiyatli tahlil klinik amaliyotga ishonchli yo'l ochadi.",
      ru: "Каждый успешный анализ в лаборатории открывает надёжный путь к клинической практике.",
      en: "Every successful assay in the laboratory paves a reliable way to clinical practice."
    },
    color: "#24356F"
  },
  {
    id: "abdumajidova",
    name: "Abdumajidova D.A.",
    image: "/staff/abdumajidova.svg",
    category: "researchers",
    hasCabinet: true,
    title: {
      uz: "Kichik ilmiy xodim",
      ru: "Младший научный сотрудник",
      en: "Junior Research Scientist"
    },
    room: {
      uz: "HPLC & Bioanaliz",
      ru: "ВЭЖХ & Биоанализ",
      en: "HPLC & Bioanalysis"
    },
    roomCode: "LAB-HP-201",
    quote: {
      uz: "Bioanalitik o'lchovdagi bir mikron aniqlik butun tadqiqot qiymatini belgilaydi.",
      ru: "Высочайшая точность биоанализа определяет научную ценность всего исследования.",
      en: "Precision in bioanalytical measurement defines the value of the entire study."
    },
    color: "#12715A"
  },
  {
    id: "abdushukurova",
    name: "Abdushukurova D.A.",
    image: "/staff/abdushukurova.svg",
    category: "researchers",
    hasCabinet: true,
    title: {
      uz: "Kichik ilmiy xodim",
      ru: "Младший научный сотрудник",
      en: "Junior Research Scientist"
    },
    room: {
      uz: "In Vivo & Farmakologiya",
      ru: "In Vivo & Фармакология",
      en: "In Vivo & Pharmacology"
    },
    roomCode: "LAB-PH-102",
    quote: {
      uz: "Farmakologik tadqiqot — nazariyani real shifobaxsh natijaga aylantiruvchi ko'prikdir.",
      ru: "Фармакологическое исследование — мост, превращающий теорию в реальное исцеление.",
      en: "Pharmacological research is the bridge turning theory into real therapeutic impact."
    },
    color: "#24356F"
  },
  {
    id: "zoitova",
    name: "Zoidova Z.T.",
    image: "/staff/zoitova.svg",
    category: "researchers",
    hasCabinet: true,
    title: {
      uz: "Kichik ilmiy xodim",
      ru: "Младший научный сотрудник",
      en: "Junior Research Scientist"
    },
    room: {
      uz: "In Vivo & Farmakologiya",
      ru: "In Vivo & Фармакология",
      en: "In Vivo & Pharmacology"
    },
    roomCode: "LAB-PH-102",
    quote: {
      uz: "Haqiqiy fan savol berishdan qo'rqmaslik va dalillar bilan javob izlashdir.",
      ru: "Настоящая наука — это смелость задавать вопросы и искать ответы в фактах.",
      en: "True science is the courage to ask questions and seek answers through evidence."
    },
    color: "#24356F"
  },

  // 4. Laborantlar
  {
    id: "almuratova",
    name: "Almuratova S.O.",
    image: "/staff/almuratova.svg",
    category: "technicians",
    title: {
      uz: "Laborant",
      ru: "Лаборант",
      en: "Laboratory Technician"
    },
    room: {
      uz: "HPLC & Bioanaliz",
      ru: "ВЭЖХ & Биоанализ",
      en: "HPLC & Bioanalysis"
    },
    roomCode: "LAB-HP-201",
    quote: {
      uz: "Mukammal tahlil natijasi puxta tayyorlangan namunadan boshlanadi.",
      ru: "Безупречный результат анализа начинается с тщательно подготовленного образца.",
      en: "A flawless analytical result begins with a carefully prepared sample."
    },
    color: "#12715A"
  },
  {
    id: "mamadaliyeva",
    name: "Mamadaliyeva K.R.",
    image: "/staff/mamadaliyeva.svg",
    category: "technicians",
    hasCabinet: true,
    title: {
      uz: "Laborant",
      ru: "Лаборант",
      en: "Laboratory Technician"
    },
    room: {
      uz: "Fitokimyo & Farm Tech",
      ru: "Фитохимия & Фармтех",
      en: "Phytochemistry & Pharm Tech"
    },
    roomCode: "LAB-PC-301",
    quote: {
      uz: "Laboratoriya intizomi va mas'uliyat — ilmiy kashfiyotning ko'rinmas qanotidir.",
      ru: "Лабораторная дисциплина и ответственность — невидимые крылья научного открытия.",
      en: "Laboratory discipline and responsibility are the unseen wings of scientific discovery."
    },
    color: "#12715A"
  },
  {
    id: "bozorboyeva",
    name: "Bozorboyeva D.B.",
    image: "/staff/bozorboyeva.svg",
    category: "technicians",
    title: {
      uz: "Laborant",
      ru: "Лаборант",
      en: "Laboratory Technician"
    },
    room: {
      uz: "Biokimyo & Enzimologiya",
      ru: "Биохимия & Энзимология",
      en: "Biochemistry & Enzymology"
    },
    roomCode: "LAB-BC-202",
    quote: {
      uz: "Fermentativ jarayonlardagi aniqlik har bir tomchida yashiringan haqiqatni ochadi.",
      ru: "Точность ферментативных реакций раскрывает истину, скрытую в каждой капле.",
      en: "Precision in enzymatic reactions reveals the truth hidden in every drop."
    },
    color: "#24356F"
  },
  {
    id: "murodillayev",
    name: "Murodillayev A.",
    image: "/staff/murodillayev.svg",
    category: "technicians",
    title: {
      uz: "Laborant",
      ru: "Лаборант",
      en: "Laboratory Technician"
    },
    room: {
      uz: "In Vivo & Vivariy",
      ru: "In Vivo & Виварий",
      en: "In Vivo & Vivarium"
    },
    roomCode: "LAB-PH-102",
    quote: {
      uz: "Bioetika va mas'uliyat bilan olib borilgan tajriba eng ishonchli natijani beradi.",
      ru: "Эксперимент с соблюдением биоэтики и заботы даёт самые надёжные научные данные.",
      en: "Experiments conducted with bioethics and care yield the most reliable scientific data."
    },
    color: "#24356F"
  },
  {
    id: "an",
    name: "An A.D.",
    image: "/staff/an.svg",
    category: "technicians",
    title: {
      uz: "Laborant",
      ru: "Лаборант",
      en: "Laboratory Technician"
    },
    room: {
      uz: "In Vitro & Kletka",
      ru: "In Vitro & Клетки",
      en: "In Vitro & Cell Biology"
    },
    roomCode: "LAB-IV-101",
    quote: {
      uz: "Sterillik va aniqlik — hujayra tadqiqotlarining oltin qoidasidir.",
      ru: "Стерильность и точность — золотое правило клеточных исследований.",
      en: "Sterility and precision are the golden rule of cellular research."
    },
    color: "#24356F"
  },
  {
    id: "razzakova",
    name: "Razzakova R.G.",
    image: "/staff/razzakova.svg",
    category: "technicians",
    title: {
      uz: "Laborant",
      ru: "Лаборант",
      en: "Laboratory Technician"
    },
    room: {
      uz: "Sifat Menejmenti & Reaktivlar",
      ru: "Менеджмент качества & Реактивы",
      en: "Quality Management & Reagents"
    },
    roomCode: "LAB-QA-01",
    quote: {
      uz: "Har bir reaktivning sifati — laboratoriya obro'si va ilm pokligidir.",
      ru: "Качество каждого реактива — это репутация лаборатории и чистота науки.",
      en: "The quality of every reagent reflects the reputation of the lab and the integrity of science."
    },
    color: "#12715A"
  }
];
