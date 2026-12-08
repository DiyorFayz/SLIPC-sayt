'use client';

import React, { useState, useEffect } from 'react';
import { Language } from '@/types/laboratory';
import { ExternalLink, Play, PlayCircle, Loader2 } from 'lucide-react';

interface YouTubeEmbedCardProps {
  videoId: string;
  youtubeUrl: string;
  posterSrc: string;
  currentLang: Language;
  isActive?: boolean;
  variant?: 'modal' | 'section';
}

export const YouTubeEmbedCard: React.FC<YouTubeEmbedCardProps> = ({
  videoId,
  youtubeUrl,
  posterSrc,
  currentLang,
  isActive = true,
  variant = 'modal',
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [preconnected, setPreconnected] = useState(false);

  const warmYouTubeConnection = () => {
    if (preconnected || typeof document === 'undefined') return;
    setPreconnected(true);
    ['https://www.youtube.com', 'https://www.google.com', 'https://i.ytimg.com'].forEach(
      (href) => {
        if (!document.querySelector(`link[rel="preconnect"][href="${href}"]`)) {
          const link = document.createElement('link');
          link.rel = 'preconnect';
          link.href = href;
          document.head.appendChild(link);
        }
      }
    );
  };

  // Reset player back to lightweight poster when modal closes
  useEffect(() => {
    if (!isActive) {
      setIsPlaying(false);
      setIframeLoaded(false);
    }
  }, [isActive]);

  const headerTitle =
    currentLang === 'uz'
      ? 'Laboratoriya haqida video taqdimot'
      : currentLang === 'ru'
      ? 'Видеопрезентация лаборатории'
      : 'Laboratory Video Presentation';

  const watchLabel =
    currentLang === 'uz'
      ? 'Videoni ko‘rish'
      : currentLang === 'ru'
      ? 'Смотреть видео'
      : 'Watch Video';

  const containerClass =
    variant === 'modal'
      ? 'rounded-2xl bg-white/95 border border-[#DDE2EF] shadow-sm overflow-hidden'
      : 'mb-8 max-w-4xl rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden';

  const headerClass =
    variant === 'modal'
      ? 'px-4 sm:px-5 py-3 border-b border-[#E2E8F0] flex items-center justify-between gap-2 bg-slate-50/70'
      : 'px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50';

  return (
    <div className={containerClass}>
      <div className={headerClass}>
        <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#0F2942]">
          <PlayCircle className="w-4 h-4 text-[#108A54] shrink-0" />
          <span>{headerTitle}</span>
        </div>
        <a
          href={youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] font-mono font-semibold text-[#24356F] hover:text-[#108A54] inline-flex items-center gap-1 shrink-0"
        >
          <span>YouTube</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      <div className="aspect-video w-full relative bg-slate-950 overflow-hidden">
        {!isPlaying ? (
          <button
            type="button"
            onMouseEnter={warmYouTubeConnection}
            onTouchStart={warmYouTubeConnection}
            onFocus={warmYouTubeConnection}
            onClick={() => {
              warmYouTubeConnection();
              setIframeLoaded(false);
              setIsPlaying(true);
            }}
            aria-label={watchLabel}
            className="w-full h-full relative group cursor-pointer focus:outline-none block text-left"
          >
            <img
              src={posterSrc}
              alt={headerTitle}
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F2942]/55 via-[#0F2942]/15 to-transparent group-hover:via-[#0F2942]/25 transition-colors" />

            {/* Center YouTube-style Play Button */}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5">
              <div className="w-16 h-12 sm:w-20 sm:h-14 rounded-2xl bg-[#FF0000]/95 group-hover:bg-[#FF0000] group-hover:scale-110 transition-all duration-200 shadow-xl flex items-center justify-center">
                <Play className="w-7 h-7 sm:w-8 sm:h-8 text-white fill-white ml-0.5" />
              </div>
              <span className="px-3 py-1 rounded-full bg-black/65 backdrop-blur-xs text-white text-xs font-semibold tracking-wide shadow-md border border-white/15">
                {watchLabel}
              </span>
            </div>
          </button>
        ) : (
          <>
            {!iframeLoaded && (
              <div className="absolute inset-0 z-10 flex items-center justify-center">
                <img
                  src={posterSrc}
                  alt={headerTitle}
                  className="w-full h-full object-cover opacity-50"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                  <Loader2 className="w-9 h-9 text-white animate-spin" />
                </div>
              </div>
            )}
            <iframe
              src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`}
              title="SLIPC Laboratory Video"
              className="w-full h-full border-0 relative z-20"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              onLoad={() => setIframeLoaded(true)}
            />
          </>
        )}
      </div>
    </div>
  );
};
