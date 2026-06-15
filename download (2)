import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Eye, X, Maximize2, Sparkles, Film } from 'lucide-react';
import { Language, PortfolioItem, Quote } from '../types';
import { translationDict } from '../data';

interface ShowcaseSectionProps {
  category: PortfolioItem['category'];
  lang: Language;
  items: PortfolioItem[];
  quotes: Quote[];
  onOpenViewer: (item: PortfolioItem) => void;
}

export default function ShowcaseSection({ category, lang, items, quotes, onOpenViewer }: ShowcaseSectionProps) {
  const t = translationDict[lang];
  const [activeSubcat, setActiveSubcat] = useState<'all' | 'men' | 'women' | 'kids'>('all');

  // Filter items based on category, subcategory, and skip hidden ones
  const categoryItems = items.filter(item => item.category === category && !item.hidden);
  
  const filteredItems = categoryItems.filter(item => {
    if (activeSubcat === 'all') return true;
    return item.subcategories.includes(activeSubcat);
  });

  // Find the exact quote for this category
  const categoryQuote = quotes.find(q => q.key === category);
  const quoteText = lang === 'ar' ? categoryQuote?.quoteAr : categoryQuote?.quoteEn;

  // Title translation maps
  const categoryTitles: Record<PortfolioItem['category'], string> = {
    bags: t.bags,
    footwear: t.footwear,
    perfumes: t.perfumes,
    fashion: t.fashion,
    jewelry: t.jewelry,
    videos: t.videos
  };

  return (
    <section 
      id={category} 
      className="py-16 md:py-24 border-b border-white/5 relative overflow-hidden"
      style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}
    >
      {/* Decorative side guidelines */}
      <div className={`absolute top-0 w-[1px] h-full bg-gradient-to-b from-white/5 via-[#d4af37]/5 to-transparent hidden md:block ${
        lang === 'ar' ? 'right-24' : 'left-24'
      }`} />

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        
        {/* Section Header with Quote formulation */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div className="max-w-2xl">
            {/* Category title tag */}
            <span className="font-serif text-[#d4af37] text-xs uppercase tracking-[0.4em] font-light block mb-2">
              / COLLECTION {category.toUpperCase()}
            </span>
            <h2 className="font-sans text-3xl md:text-4xl font-light text-white tracking-widest uppercase">
              {categoryTitles[category]}
            </h2>
            
            {/* Fine line divider */}
            <div className="h-[1px] w-20 bg-[#d4af37]/35 my-4" />

            {/* Premium, poetic quote */}
            <p className="font-serif text-sm md:text-base italic text-white/70 font-light leading-relaxed tracking-wider">
              "{quoteText}"
            </p>
          </div>

          {/* Subcategory selectors tabs: MEN / WOMEN / KIDS / ALL */}
          <div className="flex bg-[#0d0d0d]/80 border border-white/5 rounded-full p-1.5 backdrop-blur-md self-start md:self-end">
            {(['all', 'men', 'women', 'kids'] as const).map((sub) => {
              const isActive = activeSubcat === sub;
              // Translations for tabs
              const tabLabels = {
                all: t.all,
                men: t.men,
                women: t.women,
                kids: t.kids
              };

              return (
                <button
                  key={sub}
                  id={`subcat-btn-${category}-${sub}`}
                  onClick={() => setActiveSubcat(sub)}
                  className={`px-4 py-2 rounded-full text-[10px] uppercase font-light tracking-[0.18em] transition-all duration-300 focus:outline-none cursor-pointer ${
                    isActive 
                      ? 'bg-[#d4af37] text-black font-semibold shadow-[0_5px_15px_rgba(212,175,55,0.2)]' 
                      : 'text-white/50 hover:text-white'
                  }`}
                >
                  {tabLabels[sub]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Bento-style grid */}
        <AnimatePresence mode="popLayout">
          {filteredItems.length === 0 ? (
            <motion.div
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-20 border border-white/5 bg-[#080808]/40 rounded-2xl"
            >
              <div className="text-white/30 text-xs uppercase tracking-widest">
                {t.noResults}
              </div>
            </motion.div>
          ) : (
            <motion.div
              layout
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8"
            >
              {filteredItems.map((item, index) => {
                const isVideoCat = item.category === 'videos' || item.videoUrl;
                
                return (
                  <motion.div
                    key={item.id}
                    layoutId={`card-container-${item.id}`}
                    initial={{ opacity: 0, y: 35 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-50px' }}
                    transition={{ duration: 0.8, delay: (index % 3) * 0.1, ease: [0.16, 1, 0.3, 1] }}
                    onClick={() => onOpenViewer(item)}
                    className="group relative h-[360px] md:h-[420px] rounded-2xl overflow-hidden border border-white/10 bg-[#0e0e0e] shadow-[0_15px_40px_rgba(0,0,0,0.4)] cursor-pointer drop-shadow-xl flex flex-col justify-between"
                  >
                    {/* Primary Image Asset (high density rendering) - 100% natural and clean */}
                    <div className="relative flex-grow overflow-hidden bg-zinc-950">
                      <img
                        src={item.imageUrl}
                        alt={lang === 'ar' ? item.titleAr : item.titleEn}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover transform scale-100 group-hover:scale-105 transition-transform duration-1000 ease-[0.16,1,0.3,1]"
                        style={{ filter: 'none', opacity: 1 }}
                      />

                      {/* Live Video Indicator badging */}
                      {item.videoUrl && (
                        <div className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-black/60 border border-white/15 flex items-center justify-center text-[#d4af37] backdrop-blur-md">
                          <Play className="w-3.5 h-3.5 fill-[#d4af37]" />
                        </div>
                      )}

                      {/* Absolute client brand label */}
                      <div className={`absolute top-4 z-20 font-sans text-[9px] uppercase tracking-[0.25em] text-white/90 px-3 py-1.5 rounded bg-black/80 border border-white/10 backdrop-blur-sm ${
                        lang === 'ar' ? 'right-4' : 'left-4'
                      }`}>
                        {lang === 'ar' ? item.clientAr : item.clientEn}
                      </div>
                    </div>

                    {/* Content Detail Cluster (solid elegant black card block beneath image for crisp text contrast) */}
                    <div className="p-5 bg-[#0b0b0b] border-t border-white/5 relative z-20 flex flex-col justify-end">
                      
                      {/* Audited tags */}
                      <span className="font-mono text-[9px] text-[#d4af37] uppercase tracking-[0.2em] mb-1">
                        {item.subcategories.map(s => t[s]).join(' · ')}
                      </span>

                      {/* Item title */}
                      <h3 className="font-sans text-sm md:text-base font-light text-white tracking-widest uppercase mb-1.5 group-hover:text-[#d4af37] transition-all duration-300">
                        {lang === 'ar' ? item.titleAr : item.titleEn}
                      </h3>

                      {/* Description showing cleanly with high contrast */}
                      <p className="font-sans text-[11px] text-white/60 leading-relaxed font-light line-clamp-1">
                        {lang === 'ar' ? item.descriptionAr : item.descriptionEn}
                      </p>

                      {/* Interaction trigger details */}
                      <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
                        <span className="text-[9px] uppercase font-light tracking-[0.15em] text-white/40 flex items-center gap-1.5">
                          <Eye className="w-3 h-3 text-[#d4af37]" />
                          <span>{item.views} VIEWS</span>
                        </span>

                        <span className="text-[9px] uppercase tracking-widest text-[#d4af37]/90 font-medium flex items-center gap-1">
                          {isVideoCat ? 'PLAY' : 'VIEW'}
                          <Maximize2 className="w-2.5 h-2.5 ml-0.5" />
                        </span>
                      </div>

                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
