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
    orcid: "0000-0001-9231-778X",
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
    orcid: "0000-0002-3419-8821",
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
    color: "#24356F"
  },

  // 2. Sifat Tizimi Nazoratchisi
  {
    id: "mamajonova",
    name: "Mamajonova M.N.",
    image: "/staff/mamajonova.svg",
    category: "quality",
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
    orcid: "0000-0001-8874-3392",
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
    orcid: "0000-0002-1980-6218",
    color: "#24356F"
  },
  {
    id: "xayitboyeva",
    name: "Xayitboyeva Sh.X.",
    image: "/staff/xayitboyeva.svg",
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
    color: "#24356F"
  },
  {
    id: "zoitova",
    name: "Zoitova Z.T.",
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
    color: "#12715A"
  },
  {
    id: "mamadaliyeva",
    name: "Mamadaliyeva K.R.",
    image: "/staff/mamadaliyeva.svg",
    category: "technicians",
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
    color: "#12715A"
  }
];
