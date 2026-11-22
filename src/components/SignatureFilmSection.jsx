import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getProducts } from '../services/api';
import Reveal from './Reveal';

// The signature film is one fixed video where six bottles appear in sequence.
// Only the timing + accent colour per slot lives here; ALL text and images come from the real catalog.
const FILM_SLOTS = [
  { slug: 'crush', videoTime: 1.5, accent: '#FF9D00' },
  { slug: 'crown', videoTime: 5.2, accent: '#D4A853' },
  { slug: 'bloom', videoTime: 8.2, accent: '#D68C9B' },
  { slug: 'night', videoTime: 11.2, accent: '#3A7BD5' },
  { slug: 'cloud', videoTime: 14.0, accent: '#C4B59B' },
  { slug: 'cherry', videoTime: 16.5, accent: '#9B2C3E' },
];

const productImage = (p) =>
  p?.mainImage?.url || p?.images?.find((i) => i.role === 'main')?.url || p?.images?.[0]?.url || '/img/product.png';

const notesLine = (p) =>
  ['top', 'heart', 'base']
    .flatMap((k) => (Array.isArray(p?.notes?.[k]) ? p.notes[k] : []))
    .filter(Boolean)
    .slice(0, 4)
    .join(' • ');

/**
 * Editorial Signature Film Section showcasing the custom 3D cinematic film
 * where all 6 M20 perfumes transform sequentially in a luxury studio setting.
 */
const SignatureFilmSection = () => {
  const { lang, isRTL, translateProduct } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [catalog, setCatalog] = useState([]);
  const videoRef = useRef(null);

  useEffect(() => {
    let alive = true;
    getProducts()
      .then((list) => alive && setCatalog(Array.isArray(list) ? list : []))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Only products that really exist (and are active) appear in the film section
  const FRAGRANCES = FILM_SLOTS.map((slot, slotIdx) => {
    const raw = catalog.find((p) => String(p.slug || '').toLowerCase() === slot.slug && p.active !== false);
    if (!raw) return null;
    const p = translateProduct(raw);
    return {
      id: slot.slug,
      slotIdx,
      name: p.name,
      slug: raw.slug,
      image: productImage(raw),
      accent: slot.accent,
      videoTime: slot.videoTime,
      headline: (raw.shortDescription || '').trim(),
      desc: (raw.description || '').trim(),
      notes: notesLine(p),
    };
  }).filter(Boolean);

  const total = FRAGRANCES.length;
  const activeItem = FRAGRANCES[Math.min(activeIndex, Math.max(total - 1, 0))];

  // Track video playback time to sync the active perfume with the film
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || total === 0) return;
    const t = video.currentTime;

    let slot = 5;
    if (t < 3.8) slot = 0;
    else if (t < 6.8) slot = 1;
    else if (t < 9.8) slot = 2;
    else if (t < 12.8) slot = 3;
    else if (t < 15.2) slot = 4;

    const idx = FRAGRANCES.findIndex((f) => f.slotIdx === slot);
    if (idx !== -1 && idx !== activeIndex) {
      setActiveIndex(idx);
    }
  };

  const jumpToFragrance = (idx) => {
    setActiveIndex(idx);
    if (videoRef.current) {
      videoRef.current.currentTime = FRAGRANCES[idx].videoTime;
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
      }
    }
  };

  if (total === 0 || !activeItem) return null;

  return (
    <section className="bg-[#FFFFFF] border-y border-slate-200/80 py-14 md:py-20 overflow-hidden">
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Narrative Column */}
          <Reveal
            direction={isRTL ? 'left' : 'right'}
            className={`lg:col-span-5 space-y-5 ${isRTL ? 'text-right' : 'text-left'}`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className="h-[2px] w-7 transition-colors duration-500"
                  style={{ backgroundColor: activeItem.accent }}
                />
                <span className="text-[11px] uppercase tracking-[0.24em] text-[#FF9D00] font-semibold">
                  {lang === 'ar'
                    ? `فيلم الدار الحصري • ${activeItem.name}`
                    : `SIGNATURE FILM • ${activeItem.name}`}
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-400 tracking-widest">
                {String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
              </span>
            </div>

            {/* Dynamic Headline & Description */}
            <div key={activeItem.id} className="space-y-3 min-h-[125px] transition-opacity duration-500">
              <h2 className="text-2xl sm:text-3xl lg:text-[2.1rem] font-serif text-[#174F43] leading-snug tracking-tight">
                {activeItem.headline || activeItem.name}
              </h2>

              {activeItem.desc && activeItem.desc !== activeItem.headline && (
                <p className="text-sm text-slate-600 font-light leading-relaxed line-clamp-4">
                  {activeItem.desc}
                </p>
              )}

              {activeItem.notes && (
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#174F43]/75 font-medium pt-0.5">
                  {activeItem.notes}
                </p>
              )}
            </div>

            {/* 6 Fragrance Stepper Tabs (Clicking any tab jumps the 3D film to that perfume) */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
              {FRAGRANCES.map((frag, idx) => {
                const isCurrent = idx === activeIndex;
                return (
                  <button
                    key={frag.id}
                    type="button"
                    onClick={() => jumpToFragrance(idx)}
                    className={`group/tab relative text-center py-2 px-1 border transition-all duration-300 cursor-pointer overflow-hidden ${
                      isCurrent
                        ? 'border-[#174F43] bg-[#F4F3EF] text-[#174F43]'
                        : 'border-slate-200/90 bg-white text-slate-500 hover:border-slate-300 hover:text-[#174F43]'
                    }`}
                  >
                    <span className="block text-[9px] font-mono text-slate-400 leading-none mb-1">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="block text-[10px] font-semibold tracking-[0.14em] uppercase">
                      {frag.name}
                    </span>
                    {isCurrent && (
                      <span
                        className="absolute bottom-0 inset-x-0 h-[2px] transition-colors duration-300"
                        style={{ backgroundColor: frag.accent }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* CTA */}
            <div className="pt-2">
              <Link
                to={`/product/${activeItem.slug}`}
                className="inline-flex items-center gap-2.5 bg-[#174F43] hover:bg-[#0F3830] text-white text-xs font-medium uppercase tracking-[0.2em] px-7 py-3.5 transition-all duration-300 group"
              >
                <span>
                  {lang === 'ar' ? `اكتشف ${activeItem.name}` : `DISCOVER ${activeItem.name}`}
                </span>
                {isRTL ? (
                  <ArrowLeft size={15} className="transition-transform duration-300 group-hover:-translate-x-1" />
                ) : (
                  <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
                )}
              </Link>
            </div>
          </Reveal>

          {/* 3D Commercial Video Visual Stage */}
          <Reveal
            direction={isRTL ? 'right' : 'left'}
            delay={120}
            className="lg:col-span-7"
          >
            <div className="space-y-3">
              <div className="relative rounded-sm overflow-hidden bg-[#F4F3EF] border border-slate-200/90 shadow-sm aspect-video group">
                <video
                  ref={videoRef}
                  src="/videos/m20-collection-showcase.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="auto"
                  onTimeUpdate={handleTimeUpdate}
                  className="w-full h-full object-cover block"
                />

                {/* Subtle active fragrance floating tag */}
                <div className="pointer-events-none absolute top-4 start-4 z-10 flex items-center gap-2 bg-white/85 backdrop-blur-xs border border-slate-200/80 px-3 py-1.5 rounded-xs">
                  <span
                    className="w-2 h-2 rounded-full transition-colors duration-500"
                    style={{ backgroundColor: activeItem.accent }}
                  />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#174F43]">
                    M20 • {activeItem.name}
                  </span>
                </div>

                <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/5" />
              </div>

              {/* 6 Fragrance Synchronized Thumbnails */}
              <div className="grid grid-cols-6 gap-2">
                {FRAGRANCES.map((frag, idx) => {
                  const isCurrent = idx === activeIndex;
                  return (
                    <button
                      key={frag.id}
                      type="button"
                      onClick={() => jumpToFragrance(idx)}
                      aria-label={`Jump to ${frag.name}`}
                      className={`group/thumb relative aspect-square overflow-hidden border transition-all duration-300 cursor-pointer bg-[#EFEFEE] ${
                        isCurrent
                          ? 'border-[#FF9D00] ring-1 ring-[#FF9D00] -translate-y-0.5 shadow-xs'
                          : 'border-slate-200/80 opacity-65 hover:opacity-100 hover:border-[#174F43]'
                      }`}
                    >
                      <img
                        src={frag.image}
                        alt={frag.name}
                        className="w-full h-full object-cover block transition-transform duration-500 group-hover/thumb:scale-105"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

export default SignatureFilmSection;
