import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { nextTeaserIndex, type GameTeaserClip } from '../config/gameTeasers';

interface Props {
  clips: readonly GameTeaserClip[];
  reducedMotion?: boolean;
  fallbackPoster?: string;
  fallback: React.ReactNode;
}

const LABELS = {
  en: { region: 'Gameplay previews', previous: 'Previous preview', next: 'Next preview', pause: 'Pause previews', play: 'Play previews' },
  ru: { region: 'Сцены игры', previous: 'Предыдущая сцена', next: 'Следующая сцена', pause: 'Остановить превью', play: 'Воспроизвести превью' },
  es: { region: 'Vistas del juego', previous: 'Vista anterior', next: 'Vista siguiente', pause: 'Pausar vistas', play: 'Reproducir vistas' },
} as const;

const CONTROL = 'pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-slate-950/70 text-white shadow-sm hover:bg-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

/** Native silent clips, never a second game canvas. Only the visible active clip
 * is loaded. Clip-end changes the scene; there is no background timer. */
export function GameTeaserCarousel({ clips, reducedMotion = false, fallbackPoster, fallback }: Props) {
  const { locale } = useI18n();
  const lang = locale === 'ru' || locale === 'es' ? locale : 'en';
  const labels = LABELS[lang];
  const host = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [index, setIndex] = useState(0);
  const [inView, setInView] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [tabVisible, setTabVisible] = useState(() => typeof document !== 'undefined' && !document.hidden);
  const [systemReduced, setSystemReduced] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [paused, setPaused] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [broken, setBroken] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const [manualSelection, setManualSelection] = useState(false);
  const clip = clips[index];
  const effectiveReduced = reducedMotion || systemReduced;
  const shouldLoad = Boolean(clip && hasLoaded && !effectiveReduced && !broken);
  const shouldPlay = shouldLoad && inView && tabVisible && !paused && !blocked;

  useEffect(() => {
    const el = host.current;
    // Without IntersectionObserver stay on posters instead of background autoplay.
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      const visible = Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.15);
      setInView(visible);
      if (visible && !document.hidden) setHasLoaded(true);
    }, { threshold: [0, 0.15] });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const update = () => setTabVisible(!document.hidden);
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  useEffect(() => {
    if (inView && tabVisible) setHasLoaded(true);
  }, [inView, tabVisible]);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setSystemReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    // Explicitly set the runtime property as well as React's muted attribute.
    el.muted = true;
    if (!shouldPlay) {
      el.pause();
      return;
    }
    let cancelled = false;
    el.play().catch(() => {
      if (!cancelled) setBlocked(true);
    });
    return () => { cancelled = true; el.pause(); };
  }, [shouldPlay, clip?.id]);

  const select = (direction: -1 | 1, manual: boolean) => {
    setIndex(current => nextTeaserIndex(current, direction, clips.length));
    setBlocked(false);
    setBroken(false);
    setPosterFailed(false);
    setManualSelection(manual);
  };

  const toggle = () => {
    if (blocked || paused) {
      setPaused(false);
      setBlocked(false);
      // A direct user gesture can resume when a browser refused autoplay.
      if (inView && tabVisible && video.current) {
        const el = video.current;
        el.muted = true;
        el.play().catch(() => setBlocked(true));
      }
    } else {
      video.current?.pause();
      setPaused(true);
    }
  };

  if (!clip) return <>{fallback}</>;

  return (
    <div
      ref={host}
      className="absolute inset-0 overflow-hidden"
      data-testid="game-teaser-carousel"
      data-active-clip={clip.id}
      data-preview-static={effectiveReduced ? 'true' : 'false'}
      data-preview-blocked={blocked || broken ? 'true' : 'false'}
      role="region"
      aria-label={labels.region}
      aria-roledescription="carousel"
    >
      {!posterFailed ? (
        <img key={clip.poster} src={clip.poster} loading="lazy" decoding="async" alt="" className="absolute inset-0 h-full w-full object-cover" onError={() => setPosterFailed(true)} />
      ) : fallbackPoster && !fallbackFailed ? (
        <img src={fallbackPoster} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" onError={() => setFallbackFailed(true)} />
      ) : fallback}
      {shouldLoad && (
        <video
          key={clip.id}
          ref={video}
          data-testid="game-teaser-video"
          muted
          playsInline
          preload="none"
          poster={clip.poster}
          aria-hidden="true"
          tabIndex={-1}
          disablePictureInPicture
          disableRemotePlayback
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setBroken(true)}
          onEnded={() => { if (shouldPlay && clips.length > 1) select(1, false); }}
        >
          <source src={clip.webm} type="video/webm" />
          <source src={clip.mp4} type="video/mp4" />
        </video>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent px-3 pb-3 pt-8 text-white">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide uppercase text-white/85">{labels.region} · {index + 1}/{clips.length}</p>
          <p className="mt-0.5 text-xs sm:text-sm font-bold leading-tight" aria-live={manualSelection ? 'polite' : 'off'}>{clip.label[lang]}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {clips.length > 1 && <button type="button" className={CONTROL} aria-label={labels.previous} data-testid="game-teaser-prev" onClick={() => select(-1, true)}><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>}
          {!effectiveReduced && !broken && <button type="button" className={CONTROL} aria-label={paused || blocked ? labels.play : labels.pause} data-testid="game-teaser-toggle" onClick={toggle}>{paused || blocked ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}</button>}
          {clips.length > 1 && <button type="button" className={CONTROL} aria-label={labels.next} data-testid="game-teaser-next" onClick={() => select(1, true)}><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>}
        </div>
      </div>
    </div>
  );
}
