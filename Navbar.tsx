import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import InteractiveLogo from './InteractiveLogo';
import { Language } from '../types';
import { translationDict } from '../data';

interface EntranceScreenProps {
  lang: Language;
  onEnter: () => void;
}

export default function EntranceScreen({ lang, onEnter }: EntranceScreenProps) {
  const [showPrompt, setShowPrompt] = useState(false);
  const [logoScale, setLogoScale] = useState(0.35);
  const [isExiting, setIsExiting] = useState(false);

  const t = translationDict[lang];

  useEffect(() => {
    // 1. Entrance sequence simulation
    // Logo slowly floats forward (scaling up) simulating approaching the visitor
    const scaleTimer = setTimeout(() => {
      setLogoScale(1.1);
    }, 400);

    // 2. Show the "Enter the Showroom" trigger overlay
    const promptTimer = setTimeout(() => {
      setShowPrompt(true);
    }, 2200);

    return () => {
      clearTimeout(scaleTimer);
      clearTimeout(promptTimer);
    };
  }, []);

  const handleStartEntering = () => {
    setIsExiting(true);
    // Smooth transition into homepage
    setTimeout(() => {
      onEnter();
    }, 1800);
  };

  return (
    <AnimatePresence>
      {!isExiting && (
        <motion.div
          key="tunnel-entrance"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.15, filter: 'blur(30px)' }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[9999] overflow-hidden bg-[#050505] flex flex-col items-center justify-center select-none"
          style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}
        >
          {/* Animated luxury tunnel backdrop */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {/* Deep perspective grid walls */}
            <div 
              className="absolute inset-x-0 top-0 h-1/2 bg-[linear-gradient(to_bottom,rgba(197,160,89,0.06)_1px,transparent_1px)] bg-[size:100%_40px] opacity-40"
              style={{ transform: 'perspective(500px) rotateX(75deg) origin-top', height: '100%' }}
            />
            <div 
              className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(to_top,rgba(197,160,89,0.06)_1px,transparent_1px)] bg-[size:100%_40px] opacity-40"
              style={{ transform: 'perspective(500px) rotateX(-75deg) origin-bottom', height: '100%', top: 'initial', bottom: '0' }}
            />

            {/* Glowing Golden Light Lines traversing downwards & inwards */}
            <div className="absolute inset-0 flex items-center justify-center">
              {[...Array(6)].map((_, idx) => (
                <motion.div
                  key={idx}
                  initial={{ width: 0, height: 0, opacity: 0.1, rotate: idx * 60 }}
                  animate={{ 
                    width: ['10%', '160%'], 
                    height: ['10%', '160%'], 
                    opacity: [0, 0.45, 0],
                    borderWidth: ['1px', '3px']
                  }}
                  transition={{ 
                    duration: 7, 
                    repeat: Infinity, 
                    delay: idx * 1.5, 
                    ease: 'easeOut' 
                  }}
                  className="absolute border border-dashed border-[#d4af37]/35 rounded-full"
                />
              ))}
            </div>

            {/* Cinematic Golden Laser Sweeps */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(5,5,5,0.95)_90%)]" />

            {/* Ambient luxury particle dust */}
            {[...Array(35)].map((_, idx) => {
              const delay = idx * 0.2;
              const left = Math.random() * 100;
              const top = Math.random() * 100;
              return (
                <motion.div
                  key={`dust-${idx}`}
                  initial={{ y: 200, opacity: 0, scale: 0.5 }}
                  animate={{ 
                    y: -300, 
                    opacity: [0, 0.8, 0], 
                    scale: [0.5, 1.5, 0.5],
                    x: [0, Math.sin(idx) * 40, 0]
                  }}
                  transition={{ 
                    duration: 12 + Math.random() * 8, 
                    repeat: Infinity, 
                    delay, 
                    ease: 'linear' 
                  }}
                  className="absolute w-1 h-1 bg-[#d4af37]/65 rounded-full filter blur-[1px]"
                  style={{ left: `${left}%`, top: `${top}%` }}
                />
              );
            })}

            {/* Luxury Soft Fog effect */}
            <motion.div
              animate={{ opacity: [0.15, 0.35, 0.15], scale: [1, 1.05, 1] }}
              transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 bg-radial-gradient from-[#1a1510]/20 via-[#050505]/40 to-transparent filter blur-3xl pointer-events-none"
            />
          </div>

          {/* Epic Centered 3D Logo Scene */}
          <div className="relative z-10 flex flex-col items-center justify-center p-6 text-center max-w-xl">
            {/* The Logo approaches the visitor via animated spring physics scale */}
            <motion.div
              animate={{ scale: logoScale }}
              transition={{ 
                type: 'spring', 
                stiffness: 18, 
                damping: 15,
                mass: 1.4
              }}
              className="relative relative-perspective w-[300px] h-[300px] md:w-[400px] md:h-[400px] flex items-center justify-center"
            >
              <InteractiveLogo scale={1.2} interactive={true} />
              
              {/* Premium Light sweep across the central logo surface */}
              <motion.div 
                initial={{ x: '-150%', opacity: 0 }}
                animate={{ x: '150%', opacity: [0, 0.35, 0] }}
                transition={{ duration: 3.5, repeat: Infinity, repeatDelay: 1.5 }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-[#fff]/25 to-transparent rotate-25 skew-x-12 pointer-events-none filter blur-xl"
              />
            </motion.div>

            {/* Dynamic Intro Typography with gold glow */}
            <div className="mt-8 mb-5 overflow-hidden">
              <motion.h1
                initial={{ y: 90, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                className="font-sans text-3xl md:text-5xl font-light tracking-[0.25em] text-white uppercase drop-shadow-[0_0_20px_rgba(255,255,255,0.1)]"
              >
                {t.studioTitle}
              </motion.h1>
              
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 1.4, duration: 1.6, ease: 'easeInOut' }}
                className="h-[1px] w-28 bg-gradient-to-r from-transparent via-[#d4af37]/75 to-transparent mx-auto my-3"
              />

              <motion.p
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 0.7 }}
                transition={{ delay: 1.6, duration: 1.2 }}
                className="font-sans text-xs md:text-sm font-extralight tracking-[0.4em] text-[#f5e3b5] uppercase"
              >
                {t.tagline1}
              </motion.p>
            </div>

            {/* Access triggers rendered with high elegance */}
            <AnimatePresence>
              {showPrompt && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.8 }}
                  className="flex flex-col items-center gap-4"
                >
                  <button
                    id="enter-showroom-btn"
                    onClick={handleStartEntering}
                    className="group relative px-10 py-4 rounded-full overflow-hidden border border-[#d4af37]/45 text-[#f5e3b5] bg-gradient-to-b from-[#111] to-[#080808] text-xs uppercase tracking-[0.3em] transition-all hover:border-[#ffffff] hover:text-white hover:drop-shadow-[0_0_25px_rgba(212,175,55,0.3)] duration-500"
                  >
                    {/* Glowing button outline hover effect */}
                    <span className="absolute inset-0 w-0 bg-[#d4af37]/8 transition-all duration-300 group-hover:w-full" />
                    {t.enterBtn}
                  </button>

                  <button
                    id="skip-intro-btn"
                    onClick={handleStartEntering}
                    className="font-sans text-[10px] uppercase tracking-[0.2em] text-white/40 hover:text-white/80 transition-all duration-300 underline underline-offset-4 decoration-[#d4af37]/40"
                  >
                    {t.skipIntro}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
