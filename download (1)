import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'motion/react';
import { Language } from '../types';
import { translationDict } from '../data';

interface StatsCounterProps {
  lang: Language;
}

export default function StatsCounter({ lang }: StatsCounterProps) {
  const t = translationDict[lang];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hasTriggered, setHasTriggered] = useState(false);

  // Values
  const [projectsCount, setProjectsCount] = useState(0);
  const [campaignsCount, setCampaignsCount] = useState(0);
  const [creativesCount, setCreativesCount] = useState(0);
  const [videoCount, setVideoCount] = useState(0);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !hasTriggered) {
          setHasTriggered(true);
        }
      },
      { threshold: 0.15 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [hasTriggered]);

  useEffect(() => {
    if (!hasTriggered) return;

    // Standard high fashion statistics metrics targets
    const targetProjects = 240;
    const targetCampaigns = 85;
    const targetCreatives = 120;
    const targetVideos = 64;

    const duration = 2500; // 2.5 seconds count animation
    const steps = 60;
    const stepDuration = duration / steps;
    
    let currentStep = 0;

    const interval = setInterval(() => {
      currentStep++;
      const progress = currentStep / steps;
      
      // Gentle easeOut Sine
      const easeProgress = Math.sin((progress * Math.PI) / 2);

      setProjectsCount(Math.floor(targetProjects * easeProgress));
      setCampaignsCount(Math.floor(targetCampaigns * easeProgress));
      setCreativesCount(Math.floor(targetCreatives * easeProgress));
      setVideoCount(Math.floor(targetVideos * easeProgress));

      if (currentStep >= steps) {
        setProjectsCount(targetProjects);
        setCampaignsCount(targetCampaigns);
        setCreativesCount(targetCreatives);
        setVideoCount(targetVideos);
        clearInterval(interval);
      }
    }, stepDuration);

    return () => clearInterval(interval);
  }, [hasTriggered]);

  const statEntries = [
    { value: projectsCount, suffix: '+', label: t.projectsCount },
    { value: campaignsCount, suffix: '', label: t.campaignsCount },
    { value: creativesCount, suffix: '+', label: t.creativesCount },
    { value: videoCount, suffix: 'K', label: t.videoProdsCount },
  ];

  return (
    <div 
      ref={containerRef}
      className="py-16 md:py-24 border-y border-white/5 bg-[#070707]/60 backdrop-blur-md relative overflow-hidden"
      style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}
    >
      {/* Decorative vertical golden accents */}
      <div className="absolute top-0 left-12 w-[1px] h-full bg-gradient-to-b from-[#d4af37]/20 via-transparent to-transparent hidden md:block" />
      <div className="absolute top-0 right-12 w-[1px] h-full bg-gradient-to-b from-[#d4af37]/20 via-transparent to-transparent hidden md:block" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        <div className="text-center mb-12">
          <span className="font-sans text-[10px] uppercase tracking-[0.4em] text-[#d4af37] font-medium">
            {t.statsTitle}
          </span>
          <div className="h-[1px] w-12 bg-[#d4af37]/40 mx-auto mt-2.5" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12">
          {statEntries.map((stat, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1, duration: 0.8 }}
              className="text-center flex flex-col items-center group"
            >
              <div className="relative">
                <span className="font-serif text-4xl md:text-5xl lg:text-6xl font-extralight tracking-tight text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.05)]">
                  {stat.value}
                  <span className="text-[#d4af37] text-2xl md:text-3xl font-light ml-0.5 select-none">{stat.suffix}</span>
                </span>
                
                {/* Micro accent block */}
                <div className="w-4 h-[1px] bg-white/20 mx-auto my-3 group-hover:w-8 group-hover:bg-[#d4af37] transition-all duration-500" />
              </div>

              <span className="font-sans text-[10px] md:text-xs uppercase tracking-[0.25em] text-white/50 leading-relaxed text-center max-w-[160px]">
                {stat.label}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
