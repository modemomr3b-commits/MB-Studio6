import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X, Globe } from 'lucide-react';
import { Language } from '../types';
import { translationDict } from '../data';

interface NavbarProps {
  lang: Language;
  onSetLang: (lang: Language) => void;
  activeSection: string;
}

export default function Navbar({ lang, onSetLang, activeSection }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const t = translationDict[lang];

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { label: t.home, id: 'home' },
    { label: t.bags, id: 'bags' },
    { label: t.footwear, id: 'footwear' },
    { label: t.perfumes, id: 'perfumes' },
    { label: t.fashion, id: 'fashion' },
    { label: t.jewelry, id: 'jewelry' },
    { label: t.videos, id: 'videos' },
    { label: t.featured, id: 'featured' },
    { label: t.latest, id: 'latest' },
    { label: t.topPicks, id: 'top-picks' },
    { label: t.about, id: 'about' },
    { label: t.contact, id: 'contact' },
  ];

  const handleScrollTo = (id: string) => {
    setIsOpen(false);
    const element = document.getElementById(id);
    if (element) {
      const offset = 80;
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = element.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  const toggleLanguage = () => {
    onSetLang(lang === 'en' ? 'ar' : 'en');
  };

  return (
    <>
      <motion.header
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
          scrolled 
            ? 'bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-[#d4af37]/15 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.8)]' 
            : 'bg-transparent py-6 border-b border-white/5'
        }`}
        style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}
      >
        <div className="max-w-7xl mx-auto px-6 md:px-12 flex items-center justify-between">
          
          {/* Logo Brand left/right depending on RTL */}
          <button
            id="brand-logo-nav"
            onClick={() => handleScrollTo('home')}
            className="flex flex-col items-start focus:outline-none group text-left"
          >
            <span className="font-sans text-lg md:text-xl font-light tracking-[0.3em] text-white uppercase group-hover:text-[#d4af37] transition-all duration-300">
              {t.studioTitle}
            </span>
            <span className="text-[8px] tracking-[0.4em] text-[#d4af37]/75 font-extralight uppercase mt-0.5">
              CREATIVE LAB
            </span>
          </button>

          {/* Large desktop menu (Scrollable to fit luxurious 12 buttons beautifully) */}
          <nav className="hidden xl:flex items-center space-x-1 space-x-reverse">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-link-${item.id}`}
                  onClick={() => handleScrollTo(item.id)}
                  className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] font-light transition-all duration-300 relative focus:outline-none ${
                    isActive 
                      ? 'text-[#d4af37] font-medium' 
                      : 'text-white/60 hover:text-white/100'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span 
                      layoutId="activeIndicator"
                      className="absolute bottom-0 inset-x-3 h-[1px] bg-gradient-to-r from-transparent via-[#d4af37] to-transparent"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Language Switcher & Mobile Menu Trigger */}
          <div className="flex items-center gap-4">
            
            {/* Elegant Language Button */}
            <button
              id="lang-toggle-nav"
              onClick={toggleLanguage}
              className="px-3.5 py-1.5 rounded-full border border-[#d4af37]/35 bg-[#111]/70 hover:border-[#ffffff] hover:text-[#d4af37] text-white text-[10px] uppercase font-light tracking-[0.15em] flex items-center gap-1.5 transition-all duration-300 active:scale-95 cursor-pointer"
            >
              <Globe className="w-3 h-3 text-[#d4af37]" />
              <span>{lang === 'en' ? 'العربية' : 'English'}</span>
            </button>

            {/* Hidden admin shortcut */}
            <button
              id="hidden-admin-shortcut-nav"
              onClick={() => handleScrollTo('footer-bottom')}
              className="w-1.5 h-1.5 rounded-full bg-[#d4af37]/20 hover:bg-[#d4af37]/60 transition-all duration-300 cursor-pointer"
              title="Admin Access Indicator"
            />

            {/* Mobile hamburger menu button */}
            <button
              id="mobile-nav-toggle"
              onClick={() => setIsOpen(!isOpen)}
              className="xl:hidden p-1.5 rounded text-white hover:text-[#d4af37] transition-colors focus:outline-none cursor-pointer"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </motion.header>

      {/* Expanded Mobile Navigation Overlay Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: lang === 'ar' ? '-100%' : '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: lang === 'ar' ? '-100%' : '100%' }}
            transition={{ type: 'tween', duration: 0.45, ease: 'easeInOut' }}
            className="fixed inset-0 z-40 xl:hidden bg-[#070707]/98 backdrop-blur-2xl flex flex-col pt-24 pb-8 px-8 border-r border-[#d4af37]/10"
            style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}
          >
            {/* Scrollable list inside mobile drawer */}
            <div className="flex flex-col space-y-3 overflow-y-auto max-h-[80vh] pr-4">
              {navItems.map((item, idx) => {
                const isActive = activeSection === item.id;
                return (
                  <motion.button
                    key={item.id}
                    id={`mobile-nav-link-${item.id}`}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    onClick={() => handleScrollTo(item.id)}
                    className={`py-2 text-base text-right font-light uppercase tracking-[0.2em] transition-all border-b border-white/5 active:text-[#d4af37] ${
                      isActive 
                        ? 'text-[#d4af37] font-normal border-b-[#d4af37]/25' 
                        : 'text-white/50 hover:text-white'
                    }`}
                    style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}
                  >
                    {item.label}
                  </motion.button>
                );
              })}
            </div>

            {/* Mobile Footer Credit */}
            <div className="mt-auto pt-6 border-t border-white/5 text-center">
              <span className="font-sans text-[9px] uppercase tracking-[0.3em] text-[#d4af37]/40">
                {t.studioTitle} ARCHIVE
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
