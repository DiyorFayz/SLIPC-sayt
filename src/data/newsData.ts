import { Language } from '@/types/laboratory';
import { supabase } from '@/lib/supabase';

export interface NewsItem {
  id: string;
  date: string;
  category: Record<Language, string>;
  title: Record<Language, string>;
  summary: Record<Language, string>;
  link: string;
  image?: string;
}

export const INITIAL_NEWS_ITEMS: NewsItem[] = [
  {
    id: "news-5-sifatli-talim-2027",
    date: "2026-12-25",
    category: {
      uz: "Muhim Yangilik",
      ru: "Важная новость",
      en: "Featured News",
    },
    title: {
      uz: "Shavkat Mirziyoyev 2027-yilni “Sifatli taʼlim va ilgʻor ilm-fan yili” deb eʼlon qildi",
      ru: "Шавкат Мирзиёев объявил 2027 год «Годом качественного образования и передовой науки»",
      en: "Shavkat Mirziyoyev declared 2027 as the 'Year of Quality Education and Advanced Science'",
    },
    summary: {
      uz: "Prezident Oliy Majlis va O‘zbekiston xalqiga Murojaatnomasida kelasi 2027-yilni “Sifatli taʼlim va ilgʻor ilm-fan yili” deb nomlashni taklif qildi.",
      ru: "В Послании Олий Мажлису и народу Узбекистана Президент объявил название предстоящего 2027 года — «Год качественного образования и передовой науки».",
      en: "In his Address to the Oliy Majlis and the people of Uzbekistan, the President announced 2027 as the 'Year of Quality Education and Advanced Science'.",
    },
    link: "https://daryo.uz/p/731453/",
    image: "/images/news/sifatli-talim-2027.webp",
  },
  {
    id: "news-4-discover-oncology",
    date: "2026-12-07",
    category: {
      uz: "Ilmiy Nashr",
      ru: "Научная публикация",
      en: "Scientific Publication",
    },
    title: {
      uz: "Saraton immunoterapiyasi uchun klinikadan oldingi platformalar bo'yicha tadqiqot Discover Oncology (Q2) jurnalida chop etildi",
      ru: "Исследование доклинических платформ иммунотерапии рака опубликовано в журнале Discover Oncology (Q2)",
      en: "Preclinical platforms for cancer immunotherapy: model fidelity, tumor–immune dynamics, and translational barriers",
    },
    summary: {
      uz: "Laboratoriyamiz olimlari Dr. Shohid Gulyamov, Dilobarxon Raxmonova, Zarina Zoidova, Anna An, Kamal Rizayev va professor Avez Sharipov hammuallifligidagi ilmiy maqola nufuzli Springer Nature nashriyotining Discover Oncology (Q2) jurnalida online chop etildi.",
      ru: "Научная статья сотрудников лаборатории — д-ра Шохида Гулямова, Дилобархон Рахмоновой, Зарины Зоидовой, Анны Ан, Камала Ризаева и профессора Авеза Шарипова — опубликована онлайн в журнале Discover Oncology (Q2, Springer Nature).",
      en: "Co-authored by SLIPC researchers Shokhid Gulyamov, Dilobarkhon Rakhmonova, Zarina Zoidova, Anna An, Kamal Rizaev, and Prof. Avez Sharipov, this article examines model fidelity, tumor–immune dynamics, and translational barriers in Discover Oncology (Q2, Springer Nature).",
    },
    link: "https://link.springer.com/article/10.1007/s12672-026-06350-w",
    image: "/images/news/discover-oncology-2026.webp",
  },
  {
    id: "news-1",
    date: "2024-10-18",
    category: {
      uz: "Ilmiy Nashr",
      ru: "Научная публикация",
      en: "Scientific Publication",
    },
    title: {
      uz: "Ziziphora pedicellata ekstraktlari bo'yicha tadqiqot nufuzli Q1 jurnalida chop etildi",
      ru: "Исследование экстрактов Ziziphora pedicellata опубликовано в журнале квартиля Q1",
      en: "Ziziphora pedicellata cytotoxicity study published in premier Q1 Elsevier journal",
    },
    summary: {
      uz: "Laboratoriyamiz xodimlari tomonidan olib borilgan in vitro sitotoksiklik va apoptoz kaskadlari tahlili Journal of Ethnopharmacology jurnalida e'lon qilindi.",
      ru: "Результаты анализа цитотоксичности и апоптоза опубликованы в Journal of Ethnopharmacology.",
      en: "Collaborative research on apoptotic cascades in HepG2 cells published in Journal of Ethnopharmacology.",
    },
    link: "https://doi.org/10.1016/j.jep.2023.116890",
  },
  {
    id: "news-2",
    date: "2024-09-05",
    category: {
      uz: "Xalqaro Hamkorlik",
      ru: "Международное сотрудничество",
      en: "International Consortium",
    },
    title: {
      uz: "Horizon Europe konsortsiumiga rasmiy hamkor sifatida qabul qilindi",
      ru: "SLIPC вошла в консорциум исследовательской программы Horizon Europe",
      en: "SLIPC onboarded to European Horizon Europe Research Consortium",
    },
    summary: {
      uz: "Yevropa Ittifoqining dori vositalarini tadqiq etish yo'nalishidagi loyihasida laboratoriyamiz PIC 912048192 raqami bilan tasdiqlandi.",
      ru: "Лаборатория утверждена партнером европейского консорциума под идентификатором PIC 912048192.",
      en: "Validated as partner entity under PIC 912048192 for preclinical pharmacology work packages.",
    },
    link: "https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/how-to-participate/participant-register",
  },
  {
    id: "news-3",
    date: "2024-06-22",
    category: {
      uz: "Infratuzilma",
      ru: "Инфраструктура",
      en: "Infrastructure",
    },
    title: {
      uz: "Yangi Agilent 1260 Infinity II xromatografik tizimi muvaffaqiyatli metrologik kalibratsiyadan o'tdi",
      ru: "Система ВЭЖХ Agilent 1260 Infinity II прошла государственную метрологическую калибровку",
      en: "Agilent 1260 Infinity II HPLC System calibrated and standardized for bioequivalence",
    },
    summary: {
      uz: "DAD-detektorli xromatograf farmakokinetik va bioanalitik tadqiqotlar uchun ICH Q2(R1) talablariga to'liq mos holatga keltirildi.",
      ru: "Хроматограф с ДФ-детектором введен в эксплуатацию по протоколам валидации ICH Q2(R1).",
      en: "High-precision quaternary HPLC module with DAD calibrated per ICH Q2(R1) validation protocols.",
    },
    link: "https://www.agilent.com/en/products/liquid-chromatography/hplc-systems/1260-infinity-ii-lc-system",
  },
];

export const LOCAL_STORAGE_NEWS_KEY = 'slipc_laboratory_news_data';
export const DELETED_NEWS_IDS_KEY = 'slipc_laboratory_news_deleted_ids';

function getDeletedNewsIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DELETED_NEWS_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function fetchAllNews(): Promise<NewsItem[]> {
  try {
    // 1. Try Supabase 'news' table
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .order('date', { ascending: false });

    if (!error && data && data.length > 0) {
      if (typeof window !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_NEWS_KEY, JSON.stringify(data));
      }
      return data as NewsItem[];
    }
  } catch (err) {
    console.warn('Supabase fetch failed:', err);
  }

  // 2. Fallback to localStorage if modified locally, merging newly added INITIAL_NEWS_ITEMS
  if (typeof window !== 'undefined') {
    const cached = localStorage.getItem(LOCAL_STORAGE_NEWS_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const deletedIds = new Set(getDeletedNewsIds());
          const existingIds = new Set(parsed.map((item: NewsItem) => item.id));
          const newlyAddedDefaults = INITIAL_NEWS_ITEMS.filter(
            (item) => !existingIds.has(item.id) && !deletedIds.has(item.id)
          );
          const merged = [...newlyAddedDefaults, ...parsed].sort((a, b) =>
            (b.date || '').localeCompare(a.date || '')
          );
          if (newlyAddedDefaults.length > 0) {
            localStorage.setItem(LOCAL_STORAGE_NEWS_KEY, JSON.stringify(merged));
          }
          return merged;
        }
      } catch (e) {}
    }
  }

  return INITIAL_NEWS_ITEMS;
}

export async function saveNewsItem(item: NewsItem): Promise<boolean> {
  let supabaseSuccess = false;

  try {
    const { error } = await supabase.from('news').upsert(item);
    if (!error) supabaseSuccess = true;
  } catch (err) {
    console.warn('Supabase save failed:', err);
  }

  // Always update localStorage cache
  if (typeof window !== 'undefined') {
    const current = await fetchAllNews();
    const idx = current.findIndex((n) => n.id === item.id);
    let updated: NewsItem[];
    if (idx >= 0) {
      updated = [...current];
      updated[idx] = item;
    } else {
      updated = [item, ...current];
    }
    updated.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    localStorage.setItem(LOCAL_STORAGE_NEWS_KEY, JSON.stringify(updated));
    const deletedIds = getDeletedNewsIds().filter((id) => id !== item.id);
    localStorage.setItem(DELETED_NEWS_IDS_KEY, JSON.stringify(deletedIds));
    return true;
  }

  return supabaseSuccess;
}

export async function deleteNewsItem(id: string): Promise<boolean> {
  try {
    await supabase.from('news').delete().eq('id', id);
  } catch (err) {
    console.warn('Supabase delete failed:', err);
  }

  if (typeof window !== 'undefined') {
    const current = await fetchAllNews();
    const updated = current.filter((n) => n.id !== id);
    localStorage.setItem(LOCAL_STORAGE_NEWS_KEY, JSON.stringify(updated));
    const deletedIds = Array.from(new Set([...getDeletedNewsIds(), id]));
    localStorage.setItem(DELETED_NEWS_IDS_KEY, JSON.stringify(deletedIds));
    return true;
  }

  return false;
}
