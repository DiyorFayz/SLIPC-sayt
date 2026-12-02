'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Language } from '@/types/laboratory';
import { ArrowRight } from 'lucide-react';

interface IntroSplashProps {
  currentLang: Language;
  onLogoLanded?: () => void;
}

type IntroPhase = 'idle' | 'playing' | 'flying' | 'done';

interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

const INTRO_STORAGE_KEY = 'slipc_intro_tab_played_v1';
const LEGACY_INTRO_LOCAL_KEY = 'slipc_intro_played_v1';

export function markIntroSkipped(): void {
  try {
    sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
  } catch {
    // Ignore storage restrictions
  }
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// Exact normalized bounding box of the hexagon emblem in the 16:9 desktop end frame
const DESKTOP_EMBLEM_BOUNDS = {
  leftPct: 0.191146,
  topPct: 0.301852,
  widthPct: 0.209896,
  heightPct: 0.394444,
};

// Exact normalized bounding box of the hexagon emblem in the 9:16 mobile end frame
const MOBILE_EMBLEM_BOUNDS = {
  leftPct: 0.311111,
  topPct: 0.227083,
  widthPct: 0.374074,
  heightPct: 0.221875,
};

function isAndroidOrIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isAndroid || isIOS;
}

export const IntroSplash: React.FC<IntroSplashProps> = ({
  currentLang,
  onLogoLanded,
}) => {
  const [phase, setPhase] = useState<IntroPhase>('idle');
  const [isMobileDevice, setIsMobileDevice] = useState(false);
  const [isWhiteStage, setIsWhiteStage] = useState(false);
  const [needsManualPlay, setNeedsManualPlay] = useState(false);
  const [flightCoords, setFlightCoords] = useState<{
    from: RectBox;
    to: RectBox;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoBoxRef = useRef<HTMLDivElement | null>(null);
  const flightTriggeredRef = useRef(false);

  const markPlayed = useCallback(() => {
    markIntroSkipped();
  }, []);

  // Decide synchronously before first paint whether this visit should show the intro
  useIsomorphicLayoutEffect(() => {
    try {
      // Clear any leftover localStorage flag so fresh tab/link entries always show intro
      localStorage.removeItem(LEGACY_INTRO_LOCAL_KEY);

      const params = new URLSearchParams(window.location.search);
      const forceReplay = params.get('intro') === '1';
      const alreadyPlayedInTab =
        sessionStorage.getItem(INTRO_STORAGE_KEY) === '1';
      const cameFromInternalPage =
        Boolean(document.referrer) &&
        document.referrer.startsWith(window.location.origin);

      if ((alreadyPlayedInTab || cameFromInternalPage) && !forceReplay) {
        markIntroSkipped();
        setPhase('done');
        return;
      }

      setIsMobileDevice(isAndroidOrIosDevice());
    } catch {
      // Fall through to play intro if sessionStorage is unavailable
    }

    setPhase('playing');
  }, []);

  // Lock body scroll only while fullscreen video is playing
  useEffect(() => {
    if (phase !== 'playing') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  const finishImmediately = useCallback(() => {
    markPlayed();
    setPhase('done');
  }, [markPlayed]);

  const triggerFlyToHeader = useCallback(() => {
    if (flightTriggeredRef.current) return;
    flightTriggeredRef.current = true;
    markPlayed();

    const frameRect = videoBoxRef.current?.getBoundingClientRect();
    const headerLogoEl = document.getElementById('header-brand-logo');
    const targetRect = headerLogoEl?.getBoundingClientRect();

    if (!frameRect || !targetRect || frameRect.width === 0 || targetRect.width === 0) {
      setPhase('done');
      onLogoLanded?.();
      return;
    }

    const activeBounds = isMobileDevice
      ? MOBILE_EMBLEM_BOUNDS
      : DESKTOP_EMBLEM_BOUNDS;

    const from: RectBox = {
      left: frameRect.left + frameRect.width * activeBounds.leftPct,
      top: frameRect.top + frameRect.height * activeBounds.topPct,
      width: frameRect.width * activeBounds.widthPct,
      height: frameRect.height * activeBounds.heightPct,
    };

    const paddingOffset = 4;
    const to: RectBox = {
      left: targetRect.left + paddingOffset,
      top: targetRect.top + paddingOffset,
      width: Math.max(24, targetRect.width - paddingOffset * 2),
      height: Math.max(24, targetRect.height - paddingOffset * 2),
    };

    setIsWhiteStage(true);
    setFlightCoords({ from, to });
    setPhase('flying');
  }, [isMobileDevice, markPlayed, onLogoLanded]);

  // Ensure smooth muted autoplay & safety fallback timer
  useEffect(() => {
    if (phase !== 'playing') return;

    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.muted = true;
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setNeedsManualPlay(true);
        });
      }
    }

    // Safety fallback in case video stalls or autoplay never progresses
    const fallbackTimer = setTimeout(() => {
      triggerFlyToHeader();
    }, 13500);

    return () => clearTimeout(fallbackTimer);
  }, [phase, triggerFlyToHeader]);

  const handleTimeUpdate = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    if (!isWhiteStage && videoEl.currentTime >= 4.2) {
      setIsWhiteStage(true);
    }

    if (
      videoEl.duration &&
      videoEl.currentTime >= videoEl.duration - 0.14
    ) {
      videoEl.pause();
      triggerFlyToHeader();
    }
  };

  if (phase === 'idle' || phase === 'done') {
    return null;
  }

  const skipLabel =
    currentLang === 'uz'
      ? "O'tkazib yuborish"
      : currentLang === 'ru'
      ? 'Пропустить'
      : 'Skip';

  const startLabel =
    currentLang === 'uz'
      ? 'Boshlash'
      : currentLang === 'ru'
      ? 'Запустить'
      : 'Play Intro';

  return (
    <div
      className={`fixed inset-0 z-[100] ${
        phase === 'flying' ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      {/* Fullscreen backdrop matching video background & fading out cleanly during flight */}
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: phase === 'flying' ? 0 : 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className={`absolute inset-0 flex items-center justify-center transition-colors duration-500 ${
          isWhiteStage ? 'bg-white' : 'bg-[#081E3B]'
        }`}
      >
        {phase === 'playing' && (
          <>
            {/* Maintain exact 16:9 desktop or 9:16 mobile container so end-frame emblem coordinates align 1:1 */}
            <div
              ref={videoBoxRef}
              className={
                isMobileDevice
                  ? 'relative h-full max-h-[100dvh] w-full max-w-[56.25dvh] aspect-[9/16] flex items-center justify-center'
                  : 'relative w-full max-w-[177.78vh] aspect-video flex items-center justify-center'
              }
            >
              <video
                ref={videoRef}
                src={isMobileDevice ? '/intro-mobile.webm' : '/intro.webm'}
                autoPlay
                muted
                playsInline
                preload="auto"
                onTimeUpdate={handleTimeUpdate}
                onEnded={triggerFlyToHeader}
                onError={finishImmediately}
                className="w-full h-full object-contain block select-none"
              />
            </div>

            {needsManualPlay && (
              <button
                type="button"
                onClick={() => {
                  setNeedsManualPlay(false);
                  videoRef.current?.play().catch(() => triggerFlyToHeader());
                }}
                className="absolute bottom-8 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-full bg-[#0F2942] hover:bg-[#108A54] text-white text-xs sm:text-sm font-semibold shadow-lg transition-colors cursor-pointer"
              >
                {startLabel}
              </button>
            )}

            <button
              type="button"
              onClick={triggerFlyToHeader}
              className={`fixed top-5 right-5 z-[105] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold backdrop-blur-md border transition-all cursor-pointer ${
                isWhiteStage
                  ? 'bg-[#0F2942]/10 hover:bg-[#0F2942] text-[#0F2942] hover:text-white border-[#0F2942]/20'
                  : 'bg-white/15 hover:bg-white/25 text-white border-white/25'
              }`}
            >
              <span>{skipLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </motion.div>

      {/* Animated logo flying from video end position directly into Header's top-left logo slot */}
      {phase === 'flying' && flightCoords && (
        <motion.div
          initial={{
            position: 'fixed',
            left: flightCoords.from.left,
            top: flightCoords.from.top,
            width: flightCoords.from.width,
            height: flightCoords.from.height,
            opacity: 1,
            borderRadius: 16,
          }}
          animate={{
            left: flightCoords.to.left,
            top: flightCoords.to.top,
            width: flightCoords.to.width,
            height: flightCoords.to.height,
            opacity: [1, 1, 1, 0],
            borderRadius: 6,
          }}
          transition={{
            duration: 0.9,
            times: [0, 0.7, 0.9, 1],
            ease: [0.22, 1, 0.36, 1],
          }}
          onAnimationComplete={() => {
            onLogoLanded?.();
            setPhase('done');
          }}
          className="pointer-events-none z-[110] flex items-center justify-center overflow-hidden"
        >
          <img
            src="/intro-emblem.webp"
            alt="SLIPC Logo"
            className="w-full h-full object-contain drop-shadow-md"
          />
        </motion.div>
      )}
    </div>
  );
};
