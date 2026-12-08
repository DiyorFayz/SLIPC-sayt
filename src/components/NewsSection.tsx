'use client';

import React, { useEffect, useState } from 'react';
import { Language } from '@/types/laboratory';
import { TRANSLATIONS } from '@/data/translations';
import { ArrowRight, Edit3 } from 'lucide-react';
import { NewsItem, INITIAL_NEWS_ITEMS, fetchAllNews } from '@/data/newsData';

interface NewsSectionProps {
  currentLang: Language;
}

export const NewsSection: React.FC<NewsSectionProps> = ({ currentLang }) => {
  const t = TRANSLATIONS[currentLang];
  const [newsItems, setNewsItems] = useState<NewsItem[]>(INITIAL_NEWS_ITEMS);

  useEffect(() => {
    fetchAllNews().then((data) => {
      if (data && data.length > 0) {
        setNewsItems(data);
      }
    });
  }, []);

  const editLabel =
    currentLang === 'uz'
      ? 'Tahrirlash'
      : currentLang === 'ru'
      ? 'Редактировать'
      : 'Edit';

  return (
    <section id="news-section" className="py-20 bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-14 gap-4">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-widest text-slate-400 mb-3">{t.sectionNewsTag}</p>
            <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              {t.sectionNewsTitle}
            </h2>
            <p className="text-slate-500 mt-3">
              {t.sectionNewsSubtitle}
            </p>
          </div>

          <div>
            <a
              href="/admin/news"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:text-[#101F52] hover:bg-slate-100 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
              <span>{editLabel}</span>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {newsItems.map((item) => (
            <article
              key={item.id}
              className="aspect-[9/16] w-full rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-lg hover:border-[#108A54]/50 transition-all duration-300 flex flex-col overflow-hidden group"
            >
              {/* 1:1 Image Frame */}
              <div className="aspect-square w-full shrink-0 relative bg-white border-b border-slate-100 overflow-hidden flex items-center justify-center">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.title?.[currentLang] || item.title?.uz || 'Rasm'}
                    className="w-full h-full object-contain p-2.5 group-hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#EEF3FA] via-white to-[#E8F5EF] flex flex-col items-center justify-center p-6 text-center gap-3">
                    <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                      <img
                        src={currentLang === 'uz' ? '/logo-ifbil.webp' : '/logo-slipc.webp'}
                        alt="SLIPC"
                        className="w-16 h-16 object-contain"
                      />
                    </div>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#24356F] bg-white/90 px-3 py-1 rounded-full border border-slate-200">
                      {item.category?.[currentLang] || item.category?.uz || 'SLIPC News'}
                    </span>
                  </div>
                )}

                <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-emerald-50/95 text-emerald-700 border border-emerald-200 font-mono font-bold uppercase text-[10px]">
                  {item.category?.[currentLang] || item.category?.uz || ''}
                </span>
              </div>

              {/* Remaining Area: Text Content */}
              <div className="flex-1 min-h-0 p-4 sm:p-5 flex flex-col justify-between bg-white">
                <div className="flex-1 min-h-0 flex flex-col">
                  <time className="text-xs font-mono text-slate-400 mb-2 tabular-nums shrink-0">
                    {item.date}
                  </time>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug line-clamp-3 shrink-0">
                    {item.title?.[currentLang] || item.title?.uz || ''}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed mt-2 overflow-y-auto pr-1 flex-1">
                    {item.summary?.[currentLang] || item.summary?.uz || ''}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 shrink-0">
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs sm:text-sm font-medium text-[#101F52] hover:text-[#12715A] transition-colors inline-flex items-center gap-1"
                    >
                      {t.newsReadMore}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
