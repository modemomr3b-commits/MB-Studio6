import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Play, Volume2, Globe, Calendar, Award, Sparkles, AlertCircle } from 'lucide-react';
import { Language, PortfolioItem } from '../types';
import { translationDict } from '../data';

interface FullscreenViewerProps {
  item: PortfolioItem | null;
  lang: Language;
  onClose: () => void;
}

export default function FullscreenViewer({ item, lang, onClose }: FullscreenViewerProps) {
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const t = translationDict[lang];

  if (!item) return null;

  const handleToggleZoom = () => {
    setZoomScale(prev => (prev === 1 ? 1.5 : 1));
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
        className="fixed inset-0 z-[99999] bg-black/98 backdrop-blur-3xl flex items-center justify-center p-4 md:p-8"
        style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}
      >
        {/* Transparent outer catch background to close click */}
        <div className="absolute inset-0 z-0 cursor-zoom-out" onClick={onClose} />

        {/* Global Exit button */}
        <button
          id="close-viewer-btn"
          onClick={onClose}
          className="absolute top-6 right-6 md:right-12 p-3 rounded-full border border-white/10 hover:border-[#d4af37] text-white/80 hover:text-[#d4af37] bg-black/40 backdrop-blur-md cursor-pointer transition-all duration-300 z-50 focus:outline-none"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Beautiful container box split layout */}
        <motion.div
          layoutId={`card-container-${item.id}`}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-6xl h-full max-h-[85vh] bg-[#090909] border border-white/15 rounded-3xl overflow-hidden shadow-[0_30px_100px_rgba(0,0,0,0.9)] flex flex-col lg:flex-row"
        >
          {/* Left/Main Column: Visual Media Player slot (span 7 equivalents) */}
          <div className="relative flex-1 bg-[#050505] flex items-center justify-center overflow-hidden h-1/2 lg:h-full group">
            
            <AnimatePresence mode="wait">
              {isPlayingVideo && item.videoUrl ? (
                /* Cinematic HTML5 video playback integration */
                <motion.div
                  key="video-playback-slot"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 w-full h-full bg-black/90 flex items-center justify-center"
                >
                  <video
                    id="fullscreen-viewer-video"
                    src={item.videoUrl}
                    controls
                    autoPlay
                    playsInline
                    className="w-full h-full object-contain"
                  />
                </motion.div>
              ) : (
                /* Primary Image Visual display wrapper */
                <motion.div
                  key="image-display-slot"
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: 1 }}
                  className="absolute inset-0 w-full h-full flex items-center justify-center select-none"
                >
                  {/* Subtle vector guide rings under image */}
                  <div className="absolute w-[80%] h-[80%] rounded-full border border-white/5 pointer-events-none" />

                  <img
                    src={item.imageUrl}
                    alt={lang === 'ar' ? item.titleAr : item.titleEn}
                    referrerPolicy="no-referrer"
                    onClick={handleToggleZoom}
                    className="w-full h-full object-contain cursor-zoom-in transition-transform duration-500 ease-[0.16,1,0.3,1]"
                    style={{ transform: `scale(${zoomScale})`, filter: 'none', opacity: 1 }}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* If video available, show custom splash cinematic play button */}
            {item.videoUrl && !isPlayingVideo && (
              <button
                id="viewer-video-play-btn"
                onClick={() => setIsPlayingVideo(true)}
                className="absolute p-6 rounded-full bg-black/80 border-2 border-[#d4af37] text-[#d4af37] hover:text-white hover:border-white shadow-[0_0_35px_rgba(212,175,55,0.45)] cursor-pointer hover:bg-[#d4af37] hover:scale-105 transition-all duration-300 z-10"
              >
                <Play className="w-8 h-8 fill-current" />
              </button>
            )}

            {/* Quick Helper Indicator details at overlay margins */}
            <div className="absolute bottom-4 left-6 z-10 flex gap-2">
              <span className="px-2.5 py-1 text-[8px] tracking-widest uppercase bg-black/70 border border-white/10 rounded-full text-[#d4af37] font-semibold">
                {item.category.toUpperCase()}
              </span>
              <span className="px-2.5 py-1 text-[8px] tracking-widest uppercase bg-black/70 border border-white/10 rounded-full text-white/60">
                {item.subcategories.map(s => t[s]).join(' · ')}
              </span>
            </div>
          </div>

          {/* Right Column: Information & Storytelling block */}
          <div className="w-full lg:w-[420px] bg-[#0c0c0c] border-t lg:border-t-0 lg:border-l border-white/5 p-6 md:p-8 flex flex-col justify-between overflow-y-auto h-1/2 lg:h-full">
            <div>
              {/* Client brand label indicator */}
              <div className="flex items-center gap-1 text-[#d4af37] font-serif text-[10px] uppercase tracking-[0.3em] mb-3">
                <Award className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>{lang === 'ar' ? item.clientAr : item.clientEn}</span>
              </div>

              {/* Title heading */}
              <h1 className="font-sans text-xl md:text-2xl font-light text-white tracking-widest uppercase leading-tight">
                {lang === 'ar' ? item.titleAr : item.titleEn}
              </h1>

              {/* Muted timeline date */}
              <span className="font-mono text-[9px] text-white/30 uppercase tracking-widest mt-1.5 block">
                {t.quotePrefix} · {item.date}
              </span>

              {/* Golden layout dividing rule */}
              <div className="h-[1px] w-28 bg-gradient-to-r from-[#d4af37]/50 to-transparent my-6" />

              {/* Extended narrative description story */}
              <div className="space-y-4">
                <p className="font-sans text-xs md:text-sm text-white/70 leading-relaxed font-light">
                  {lang === 'ar' ? item.descriptionAr : item.descriptionEn}
                </p>

                <p className="font-serif text-[11px] italic text-[#f5e3b5]/60 border-l border-[#d4af37]/30 pl-3 leading-relaxed mt-4">
                  "Perfect light vectors balanced against heavy graphite shadows to ensure maximum luxury focus of global prestige campaign guidelines."
                </p>
              </div>
            </div>

            {/* Quick interactive parameters badge row */}
            <div className="mt-8 pt-6 border-t border-white/5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-black/50 border border-white/5 rounded-xl text-center">
                  <span className="font-sans text-[8px] uppercase tracking-widest text-white/40 block">Campaign Reach</span>
                  <span className="font-serif text-sm font-light text-white tracking-tight block mt-1">Global Exclusive</span>
                </div>
                <div className="p-3 bg-black/50 border border-white/5 rounded-xl text-center">
                  <span className="font-sans text-[8px] uppercase tracking-widest text-white/40 block">Total Catalog Views</span>
                  <span className="font-serif text-sm font-light text-[#d4af37] tracking-tight block mt-1">{item.views} Viewers</span>
                </div>
              </div>

              {/* Reset to show primary image if video was playing and want to back out */}
              {isPlayingVideo && (
                <button
                  id="reset-image-view-btn"
                  onClick={() => setIsPlayingVideo(false)}
                  className="w-full py-2 bg-white/5 hover:bg-white/10 text-white text-[10px] uppercase font-light tracking-[0.25em] transition-all rounded"
                >
                  Back to Still Asset
                </button>
              )}
            </div>

          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
