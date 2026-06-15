import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Send, 
  Settings, 
  Clock, 
  MapPin, 
  Mail, 
  Phone, 
  Sparkles, 
  Film,
  Compass, 
  ChevronRight, 
  Play, 
  Maximize2, 
  ArrowUp,
  X
} from 'lucide-react';

import { PortfolioItem, Quote, Language } from './types';
import { INITIAL_ITEMS, INITIAL_QUOTES, translationDict } from './data';

// Import Supabase functions
import { 
  isSupabaseConfigured, 
  fetchSupabaseItems, 
  fetchSupabaseQuotes, 
  saveSupabaseItem, 
  deleteSupabaseItem, 
  saveSupabaseQuote,
  getSupabaseConfig
} from './supabase';

import AmbientBackground from './components/AmbientBackground';
import CustomCursor from './components/CustomCursor';
import InteractiveLogo from './components/InteractiveLogo';
import EntranceScreen from './components/EntranceScreen';
import Navbar from './components/Navbar';
import AdminPanel from './components/AdminPanel';
import ShowcaseSection from './components/ShowcaseSection';
import FullscreenViewer from './components/FullscreenViewer';
import StatsCounter from './components/StatsCounter';

export default function App() {
  // Locale state
  const [lang, setLang] = useState<Language>('en');

  // Database reload trigger
  const [dbTrigger, setDbTrigger] = useState(0);

  // Entrance state (with immediate load support on session indicator for faster reloads during development)
  const [hasEntered, setHasEntered] = useState<boolean>(() => {
    const isSaved = sessionStorage.getItem('mb_studio_entered');
    return isSaved === 'true';
  });

  // Dynamic portfolio items and quotes synced with localStorage
  const [items, setItems] = useState<PortfolioItem[]>(() => {
    const cached = localStorage.getItem('mb_studio_items');
    return cached ? JSON.parse(cached) : [];
  });
  const [quotes, setQuotes] = useState<Quote[]>(() => {
    const cached = localStorage.getItem('mb_studio_quotes');
    return cached ? JSON.parse(cached) : [];
  });

  // Track Firebase status for diagnostic transparency
  const [firebaseAuthError, setFirebaseAuthError] = useState<string | null>(null);

  // Active highlighted section under scroll detection
  const [activeSection, setActiveSection] = useState<string>('home');

  // Interactive content modals
  const [selectedItem, setSelectedItem] = useState<PortfolioItem | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);

  // Toggle admin-open class on body for system cursor restoration
  useEffect(() => {
    if (showAdmin) {
      document.body.classList.add('admin-open');
    } else {
      document.body.classList.remove('admin-open');
    }
    return () => {
      document.body.classList.remove('admin-open');
    };
  }, [showAdmin]);

  // Search parameters state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState<string>('all');
  const [searchAudience, setSearchAudience] = useState<string>('all');
  const [isSearchActive, setIsSearchActive] = useState(false);

  // Contact form state
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientMessage, setClientMessage] = useState('');
  const [isSendingMsg, setIsSendingMsg] = useState(false);
  const [msgSentSuccess, setMsgSentSuccess] = useState(false);

  // Back to top button state
  const [showScrollTop, setShowScrollTop] = useState(false);

  const t = translationDict[lang];

  // Synchronisers that save locally and to the server
  const handleUpdateItems = async (newItemsOrUpdater: PortfolioItem[] | ((prev: PortfolioItem[]) => PortfolioItem[])) => {
    let updated: PortfolioItem[];
    if (typeof newItemsOrUpdater === 'function') {
      updated = newItemsOrUpdater(items);
    } else {
      updated = newItemsOrUpdater;
    }

    // Save locally for instant offline performance
    localStorage.setItem('mb_studio_items', JSON.stringify(updated));
    setItems(updated); // Update React state immediately for snappy real-time UI updates

    // Delta diff operation on Supabase
    const oldMap = new Map<string, PortfolioItem>(items.map(it => [it.id, it]));
    const newMap = new Map<string, PortfolioItem>(updated.map(it => [it.id, it]));

    // 1. Delete items
    for (const oldId of oldMap.keys()) {
      if (!newMap.has(oldId)) {
        try {
          await deleteSupabaseItem(oldId);
        } catch (err) {
          console.error("Failed to delete item from Supabase:", oldId, err);
        }
      }
    }

    // 2. Save items
    for (const item of updated) {
      const oldItem = oldMap.get(item.id);
      if (!oldItem || JSON.stringify(oldItem) !== JSON.stringify(item)) {
        try {
          await saveSupabaseItem(item);
        } catch (err) {
          console.error("Failed to save item to Supabase:", item.id, err);
        }
      }
    }
  };

  const handleDeleteItem = async (id: string) => {
    // 1. Instantly update local React state and local storage for immediate screen rendering feedback
    const updated = items.filter(item => item.id !== id);
    setItems(updated);
    localStorage.setItem('mb_studio_items', JSON.stringify(updated));

    try {
      await deleteSupabaseItem(id);
    } catch (err) {
      console.error("Direct document deletion from Supabase failed for id:", id, err);
    }
  };

  const handleUpdateQuotes = async (newQuotesOrUpdater: Quote[] | ((prev: Quote[]) => Quote[])) => {
    let updated: Quote[];
    if (typeof newQuotesOrUpdater === 'function') {
      updated = newQuotesOrUpdater(quotes);
    } else {
      updated = newQuotesOrUpdater;
    }

    // Save locally for client-side resilience
    localStorage.setItem('mb_studio_quotes', JSON.stringify(updated));
    setQuotes(updated); // Update React state immediately for snappy real-time UI updates

    const oldMap = new Map<string, Quote>(quotes.map(q => [q.key, q]));
    for (const quote of updated) {
      const oldQuote = oldMap.get(quote.key);
      if (!oldQuote || JSON.stringify(oldQuote) !== JSON.stringify(quote)) {
        try {
          await saveSupabaseQuote(quote);
        } catch (err) {
          console.error("Failed to save quote to Supabase:", quote.key, err);
        }
      }
    }
  };

  // Initialize and subscribe to Cloud database in real-time
  useEffect(() => {
    let isMounted = true;

    const loadSupabaseData = async () => {
      try {
        // 1. Fetch and seed items
        let fetchedItems = await fetchSupabaseItems();
        if (fetchedItems.length === 0) {
          console.log("Supabase portfolio_items is empty, seeding defaults...");
          for (const item of INITIAL_ITEMS) {
            await saveSupabaseItem(item);
          }
          fetchedItems = await fetchSupabaseItems();
        }

        if (isMounted) {
          setItems(fetchedItems);
          localStorage.setItem('mb_studio_items', JSON.stringify(fetchedItems));
        }

        // 2. Fetch and seed quotes
        let fetchedQuotes = await fetchSupabaseQuotes();
        if (fetchedQuotes.length === 0) {
          console.log("Supabase quotes is empty, seeding defaults...");
          for (const quote of INITIAL_QUOTES) {
            await saveSupabaseQuote(quote);
          }
          fetchedQuotes = await fetchSupabaseQuotes();
        }

        if (isMounted) {
          setQuotes(fetchedQuotes);
          localStorage.setItem('mb_studio_quotes', JSON.stringify(fetchedQuotes));
        }
      } catch (err) {
        console.error("Supabase load/seed failed:", err);
        if (isMounted) {
          const msg = err instanceof Error ? err.message : String(err);
          setFirebaseAuthError(`Supabase Synchronisation Error: ${msg}`);
        }
      }
    };

    loadSupabaseData();

    // Set up simple polling interval or action triggers as robust backup for live changes
    const interval = setInterval(() => {
      loadSupabaseData();
    }, 30000); // Poll every 30s to keep concurrent views completely aligned

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [dbTrigger]);

  // Monitor viewport positions for navigation indicators
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 500);

      const sections = [
        'home', 'bags', 'footwear', 'perfumes', 'fashion', 
        'jewelry', 'videos', 'featured', 'latest', 'top-picks', 'about', 'contact'
      ];

      const scrollPosition = window.scrollY + 180;

      for (const section of sections) {
        const el = document.getElementById(section);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Trigger entering from Intro Sequence
  const handleEnterShowroom = () => {
    setHasEntered(true);
    sessionStorage.setItem('mb_studio_entered', 'true');
  };

  // Back to top transition
  const handleScrollTopAction = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  // Filter items specifically for the search/vault results
  const getFilteredSearchItems = () => {
    return items.filter(item => {
      const matchQuery = 
        item.titleEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.titleAr.includes(searchQuery) ||
        item.descriptionEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.descriptionAr.includes(searchQuery) ||
        (item.clientEn && item.clientEn.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.clientAr && item.clientAr.includes(searchQuery));

      const matchCategory = searchCategory === 'all' || item.category === searchCategory;
      const matchAudience = searchAudience === 'all' || item.subcategories.includes(searchAudience as any);

      return !item.hidden && matchQuery && matchCategory && matchAudience;
    });
  };

  // Submit Contact Inquiry
  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !clientEmail.trim() || !clientMessage.trim()) return;

    setIsSendingMsg(true);
    // Simulate high-society courier dispatching
    setTimeout(() => {
      setIsSendingMsg(false);
      setMsgSentSuccess(true);
      setClientName('');
      setClientEmail('');
      setClientMessage('');
      
      setTimeout(() => {
        setMsgSentSuccess(false);
      }, 7000);
    }, 2400);
  };

  const handleOpenItem = (item: PortfolioItem) => {
    setSelectedItem(item);
    
    // Auto-accumulate virtual views count on clicking card to maintain dynamic state
    const updated = items.map(it => {
      if (it.id === item.id) {
        return { ...it, views: it.views + 1 };
      }
      return it;
    });
    handleUpdateItems(updated);
  };

  return (
    <div className="min-h-screen text-white relative">
      {/* Immersive 60fps golden particles backdrop canvas */}
      <AmbientBackground />

      {/* State A: First-time entrance luxury dark tunnel */}
      <AnimatePresence>
        {!hasEntered && (
          <EntranceScreen lang={lang} onEnter={handleEnterShowroom} />
        )}
      </AnimatePresence>

      {/* State B: Full Luxury Showroom Website (Rendered dynamically) */}
      {hasEntered && (
        <div 
          className="relative min-h-screen flex flex-col pt-[80px]"
          style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}
        >
          {/* Custom Luxury Golden Cursor */}
          <CustomCursor />

          {/* Golden Floating Left Navigation guide for global coordination */}
          <div className={`fixed bottom-12 z-40 hidden lg:flex flex-col gap-5 text-[9px] uppercase tracking-[0.25em] text-[#d4af37]/50 ${
            lang === 'ar' ? 'right-8 items-start' : 'left-8 items-end'
          }`}>
            <span className="writing-mode-vertical relative leading-none">
              EST. 2026 ARCHIVE
            </span>
            <div className="w-[1px] h-12 bg-[#d4af37]/35 mx-auto" />
            <span className="text-white/40">{lang === 'ar' ? 'مغلق' : 'EXCLUSIVE'}</span>
          </div>

          {/* Premium Navbar Panel */}
          <Navbar lang={lang} onSetLang={setLang} activeSection={activeSection} />

          {/* CONTENT SECTIONS */}
          <main className="flex-1">

            {/* --- HERO SECTION --- */}
            <section 
              id="home" 
              className="relative min-h-[92vh] flex items-center justify-center overflow-hidden border-b border-[#d4af37]/15"
            >
              {/* Cinematic Background Autoplay video */}
              <div className="absolute inset-0 z-0 bg-black">
                <video
                  id="hero-background-video"
                  src="https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-makeup-posing-40409-large.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover opacity-35 filter brightness-50 contrast-125"
                />
                {/* Fallback pattern if video buffering lags */}
                <div className="absolute inset-0 bg-radial-gradient from-transparent via-black/80 to-[#050505] mix-blend-multiply pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/0 via-black/35 to-[#050505]" />
              </div>

              {/* Centered content with bento spacing */}
              <div className="max-w-7xl mx-auto px-6 md:px-12 text-center relative z-10 py-12 flex flex-col items-center">
                
                {/* Floating 3D Logo under delicate spring inertia */}
                <motion.div
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
                  className="mb-6 w-[220px] h-[220px] md:w-[320px] md:h-[320px] relative-perspective flex items-center justify-center animate-float-slow"
                >
                  <InteractiveLogo scale={0.9} interactive={true} />
                </motion.div>

                {/* Main branding heading typography */}
                <div className="overflow-hidden">
                  <motion.h1
                    initial={{ y: 80, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                    className="font-display font-light text-5xl md:text-7xl lg:text-8.5xl tracking-[0.25em] text-white uppercase drop-shadow-[0_10px_30px_rgba(0,0,0,0.9)]"
                  >
                    {t.studioTitle}
                  </motion.h1>
                </div>

                {/* Sub-taglines with gold borders decoration */}
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.6, duration: 1.4 }}
                  className="h-[1px] w-36 bg-gradient-to-r from-transparent via-[#d4af37]/65 to-transparent my-4"
                />

                <div className="overflow-hidden max-w-xl">
                  <motion.p
                    initial={{ y: 30, opacity: 0 }}
                    animate={{ y: 1, opacity: 1 }}
                    transition={{ delay: 0.8, duration: 1 }}
                    className="font-serif text-sm md:text-lg lg:text-xl font-light text-[#f5e3b5] tracking-[0.35em] uppercase leading-relaxed"
                  >
                    {t.tagline1}
                  </motion.p>

                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.55 }}
                    transition={{ delay: 1.2, duration: 1.2 }}
                    className="font-sans text-[10px] md:text-xs font-light text-white/80 tracking-[0.25em] uppercase mt-2 block"
                  >
                    {t.tagline2}
                  </motion.p>
                </div>

                {/* Motion arrow indicator prompt */}
                <motion.button
                  id="scroll-down-hero-btn"
                  onClick={() => {
                    const el = document.getElementById('bags');
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  animate={{ y: [0, 8, 0] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="mt-12 p-3.5 rounded-full border border-white/10 hover:border-[#d4af37]/50 text-[#d4af37]/75 hover:text-white transition-all cursor-pointer bg-black/40 backdrop-blur-sm group"
                  title="Explore Showroom"
                >
                  <ArrowUp className="w-4 h-4 rotate-180 group-hover:scale-105 transition-transform" />
                </motion.button>

              </div>
            </section>


            {/* --- DYNAMIC VAULT SEARCH SYSTEM --- */}
            <section className="py-10 bg-black/80 border-b border-white/5 relative z-10">
              <div className="max-w-7xl mx-auto px-6 md:px-12">
                <div className="glass-panel rounded-2xl p-4 md:p-6 flex flex-col lg:flex-row items-center gap-4 justify-between shadow-2xl relative overflow-hidden">
                  
                  {/* Absolute subtle background pattern logo for high design feel */}
                  <div className="absolute right-4 bottom-[-30px] font-sans font-black text-white/[0.015] text-[120px] tracking-widest select-none pointer-events-none">
                    MBS
                  </div>

                  {/* Search query field in responsive alignment */}
                  <div className="w-full lg:w-1/3 relative">
                    <Search className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 text-[#d4af37]/75 ${
                      lang === 'ar' ? 'right-4' : 'left-4'
                    }`} />
                    <input
                      id="vault-search-query-input"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setIsSearchActive(e.target.value.length > 0 || searchCategory !== 'all' || searchAudience !== 'all');
                      }}
                      placeholder={t.searchPlaceholder}
                      className={`w-full bg-black/45 text-xs text-white rounded-xl border border-white/10 py-3 block focus:outline-none focus:border-[#d4af37]/65 transition-all ${
                        lang === 'ar' ? 'pr-11 pl-4 text-right' : 'pl-11 pr-4'
                      }`}
                    />
                  </div>

                  {/* Filter category tabs select */}
                  <div className="w-full lg:w-auto flex flex-wrap items-center gap-3">
                    {/* Category Filter */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase text-white/40 tracking-wider">Category:</span>
                      <select
                        id="search-category-filter-select"
                        value={searchCategory}
                        onChange={(e) => {
                          setSearchCategory(e.target.value);
                          setIsSearchActive(searchQuery.length > 0 || e.target.value !== 'all' || searchAudience !== 'all');
                        }}
                        className="bg-[#101010] border border-white/15 text-xs text-[#d4af37] rounded-lg py-1.5 px-3 focus:outline-none"
                      >
                        <option value="all">All Items</option>
                        <option value="bags">{t.bags}</option>
                        <option value="footwear">{t.footwear}</option>
                        <option value="perfumes">{t.perfumes}</option>
                        <option value="fashion">{t.fashion}</option>
                        <option value="jewelry">{t.jewelry}</option>
                        <option value="videos">{t.videos}</option>
                      </select>
                    </div>

                    {/* Audience/Subcategory Filter */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase text-white/40 tracking-wider">Audience:</span>
                      <select
                        id="search-audience-filter-select"
                        value={searchAudience}
                        onChange={(e) => {
                          setSearchAudience(e.target.value);
                          setIsSearchActive(searchQuery.length > 0 || searchCategory !== 'all' || e.target.value !== 'all');
                        }}
                        className="bg-[#101010] border border-white/15 text-xs text-white rounded-lg py-1.5 px-3 focus:outline-none"
                      >
                        <option value="all">{lang === 'ar' ? 'الكل' : 'All Genders'}</option>
                        <option value="men">{t.men}</option>
                        <option value="women">{t.women}</option>
                        <option value="kids">{t.kids}</option>
                      </select>
                    </div>

                    {/* Clean Filters Trigger */}
                    {isSearchActive && (
                      <button
                        id="clear-search-btn"
                        onClick={() => {
                          setSearchQuery('');
                          setSearchCategory('all');
                          setSearchAudience('all');
                          setIsSearchActive(false);
                        }}
                        className="p-1 px-3 bg-red-950/20 text-red-400 border border-red-500/20 rounded-lg hover:bg-[#d4af37]/10 hover:text-[#d4af37] transition-all text-[10px] uppercase font-light cursor-pointer"
                      >
                        Reset Search
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded Vault Search Results */}
                <AnimatePresence>
                  {isSearchActive && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden mt-6"
                    >
                      <div className="p-6 bg-black/45 rounded-2xl border border-[#d4af37]/20 space-y-4">
                        <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-[#d4af37] block">
                          Search Registry Results: {getFilteredSearchItems().length} Items
                        </span>
                        
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                          {getFilteredSearchItems().map((it) => (
                            <div
                              key={it.id}
                              onClick={() => handleOpenItem(it)}
                              className="group p-2.5 bg-[#0e0e0e] border border-white/5 rounded-xl flex flex-col hover:border-[#d4af37]/40 transition-all duration-300 cursor-pointer"
                            >
                              <div className="relative h-32 w-full rounded-lg overflow-hidden bg-zinc-900">
                                <img
                                  src={it.imageUrl}
                                  alt={it.titleEn}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover transform scale-100 group-hover:scale-105 transition-transform duration-500"
                                  style={{ filter: 'none', opacity: 1 }}
                                />
                                <span className="absolute bottom-2 left-2 text-[8px] uppercase tracking-widest text-[#d4af37] py-0.5 px-2 bg-black/80 rounded z-10 leading-none">
                                  {it.category}
                                </span>
                              </div>
                              <h4 className="font-sans text-xs font-light text-white truncate mt-2">
                                {lang === 'ar' ? it.titleAr : it.titleEn}
                              </h4>
                              <p className="font-mono text-[8px] text-white/30 truncate mt-0.5">
                                {lang === 'ar' ? it.clientAr : it.clientEn}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>


            {/* --- FEATURED PROJECTS --- */}
            <section id="featured" className="py-20 md:py-28 border-b border-white/5 relative bg-gradient-to-b from-[#050505] to-[#0a0a0a]">
              <div className="max-w-7xl mx-auto px-6 md:px-12">
                <div className="text-center md:text-left mb-16" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                  <span className="font-serif text-[#d4af37] text-xs uppercase tracking-[0.4em] block mb-2">
                    / Curated Showcase
                  </span>
                  <h2 className="font-sans text-3xl md:text-5xl font-light text-white tracking-widest uppercase">
                    {t.featuredTitle}
                  </h2>
                  <p className="font-sans text-[#f5e3b5]/60 text-xs tracking-wider uppercase mt-2.5 max-w-sm">
                    {t.featuredSub}
                  </p>
                </div>

                {/* Asymmetrical premium featured cards layout (dual masonry blocks) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                  
                  {/* Left block (span 7) */}
                  <div className="lg:col-span-7 flex flex-col justify-between">
                    {items.filter(it => it.isFeatured && !it.hidden).slice(0, 1).map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleOpenItem(item)}
                        className="group relative h-[480px] md:h-[550px] rounded-3xl overflow-hidden border border-[#d4af37]/20 bg-[#0d0d0d] cursor-pointer shadow-2xl flex flex-col justify-between"
                      >
                        {/* Upper image container */}
                        <div className="relative flex-grow overflow-hidden bg-zinc-950">
                          <img
                            src={item.imageUrl}
                            alt={item.titleEn}
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-cover transform scale-100 group-hover:scale-105 transition-transform duration-1000 ease-out"
                            style={{ filter: 'none', opacity: 1 }}
                          />
                        </div>
                        
                        {/* Elegant content block beneath/on bottom of card without image overlay */}
                        <div className="p-6 bg-[#0c0c0c] border-t border-white/5 relative z-10">
                          <span className="text-[10px] tracking-widest font-mono text-[#d4af37] uppercase">{item.category.toUpperCase()} · FEATURED</span>
                          <h3 className="font-sans text-xl md:text-2xl font-light text-white tracking-widest uppercase mt-1.5 group-hover:text-[#d4af37] transition-all duration-300">
                            {lang === 'ar' ? item.titleAr : item.titleEn}
                          </h3>
                          <p className="font-sans text-white/60 text-xs mt-2 max-w-xl line-clamp-2 font-light">
                            {lang === 'ar' ? item.descriptionAr : item.descriptionEn}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Right stack (span 5) */}
                  <div className="lg:col-span-5 flex flex-col gap-8 justify-between">
                    {items.filter(it => it.isFeatured && !it.hidden).slice(1, 3).map((item, idx) => (
                      <div
                        key={item.id}
                        onClick={() => handleOpenItem(item)}
                        className="group relative h-[225px] md:h-[260px] rounded-3xl overflow-hidden border border-white/10 bg-[#0d0d0d] cursor-pointer shadow-2xl flex flex-col justify-between"
                      >
                        {/* Upper image container */}
                        <div className="relative flex-grow overflow-hidden bg-zinc-950">
                          <img
                            src={item.imageUrl}
                            alt={item.titleEn}
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-cover transform scale-100 group-hover:scale-105 transition-transform duration-1000 ease-out"
                            style={{ filter: 'none', opacity: 1 }}
                          />
                        </div>
                        
                        {/* Bottom bar */}
                        <div className="p-4 bg-[#0c0c0c] border-t border-white/5 relative z-10">
                          <span className="text-[8px] tracking-widest font-mono text-[#d4af37] uppercase">{item.category}</span>
                          <h3 className="font-sans text-sm md:text-base font-light text-white tracking-widest uppercase mt-0.5 group-hover:text-[#d4af37] transition-all duration-300 font-light">
                            {lang === 'ar' ? item.titleAr : item.titleEn}
                          </h3>
                        </div>
                      </div>
                    ))}
                  </div>

                </div>
              </div>
            </section>


            {/* --- PORTFOLIO CATEGORIES WRAPPERS LOOP --- */}
            {/* Contains subcategories (Men, Women, Kids), fullscreen media pre-views and exquisite quotes notes */}
            <ShowcaseSection 
              category="bags" 
              lang={lang} 
              items={items} 
              quotes={quotes} 
              onOpenViewer={handleOpenItem} 
            />

            <ShowcaseSection 
              category="footwear" 
              lang={lang} 
              items={items} 
              quotes={quotes} 
              onOpenViewer={handleOpenItem} 
            />

            <ShowcaseSection 
              category="perfumes" 
              lang={lang} 
              items={items} 
              quotes={quotes} 
              onOpenViewer={handleOpenItem} 
            />

            <ShowcaseSection 
              category="fashion" 
              lang={lang} 
              items={items} 
              quotes={quotes} 
              onOpenViewer={handleOpenItem} 
            />

            <ShowcaseSection 
              category="jewelry" 
              lang={lang} 
              items={items} 
              quotes={quotes} 
              onOpenViewer={handleOpenItem} 
            />

            <ShowcaseSection 
              category="videos" 
              lang={lang} 
              items={items} 
              quotes={quotes} 
              onOpenViewer={handleOpenItem} 
            />


            {/* --- LATEST WORKS AUTOMATIC RELEASES --- */}
            <section id="latest" className="py-20 md:py-24 border-b border-white/5 bg-gradient-to-b from-[#0a0a0a] to-[#050505]">
              <div className="max-w-7xl mx-auto px-6 md:px-12">
                <div className="text-center md:text-left mb-16" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                  <span className="font-serif text-[#d4af37] text-xs uppercase tracking-[0.4em] block mb-2">
                    / Live Vault Releases
                  </span>
                  <h2 className="font-sans text-2xl md:text-4xl font-light text-white tracking-widest uppercase">
                    {t.latestTitle}
                  </h2>
                  <p className="font-sans text-white/50 text-xs tracking-wider uppercase mt-2">
                    {t.latestSub}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {items.filter(it => it.isLatest && !it.hidden).slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleOpenItem(item)}
                      className="group p-3 bg-[#0d0d0d]/80 rounded-2xl border border-white/5 hover:border-[#d4af37]/45 hover:shadow-[0_15px_30px_rgba(212,175,55,0.05)] transition-all duration-500 cursor-pointer flex flex-col justify-between h-[360px]"
                    >
                      <div>
                        {/* Frame image cover */}
                        <div className="relative h-48 w-full rounded-xl overflow-hidden bg-zinc-950 mb-4">
                          <img
                            src={item.imageUrl}
                            alt={item.titleEn}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transform scale-100 group-hover:scale-105 transition-transform duration-700"
                          />
                        </div>
                        <span className="text-[8px] font-mono tracking-widest text-[#d4af37] uppercase">{item.category}</span>
                        <h4 className="font-sans text-sm font-semibold text-white tracking-wider mt-1 group-hover:text-[#d4af37] transition-all">
                          {lang === 'ar' ? item.titleAr : item.titleEn}
                        </h4>
                      </div>

                      <div className="flex items-center justify-between border-t border-white/5 pt-3.5 mt-4">
                        <span className="text-[9px] font-sans text-white/40">{lang === 'ar' ? item.clientAr : item.clientEn}</span>
                        <span className="text-[9px] font-serif text-[#d4af37]/80">{item.date}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>


            {/* --- TOP PICKS EDITORS PICKS --- */}
            <section id="top-picks" className="py-20 md:py-24 border-b border-white/5 bg-[#050505]">
              <div className="max-w-7xl mx-auto px-6 md:px-12">
                <div className="text-center md:text-left mb-16" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                  <span className="font-serif text-[#d4af37] text-xs uppercase tracking-[0.4em] block mb-2">
                    / Curators Peak Choice
                  </span>
                  <h2 className="font-sans text-2xl md:text-4xl font-light text-white tracking-widest uppercase">
                    {t.topPicksTitle}
                  </h2>
                  <p className="font-sans text-white/50 text-xs tracking-wider uppercase mt-2">
                    {t.topPicksSub}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {items.filter(it => it.isTopPick && !it.hidden).slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleOpenItem(item)}
                      className="group relative h-[380px] rounded-2xl overflow-hidden border border-white/5 hover:border-white/20 hover:shadow-[0_15px_30px_rgba(212,175,55,0.02)] transition-all duration-500 cursor-pointer flex flex-col justify-between bg-[#0d0d0d]"
                    >
                      {/* Upper image container */}
                      <div className="relative flex-grow overflow-hidden bg-zinc-950">
                        <img
                          src={item.imageUrl}
                          alt={item.titleEn}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover transform scale-100 group-hover:scale-105 transition-transform duration-1000"
                          style={{ filter: 'none', opacity: 1 }}
                        />
                      </div>
                      
                      {/* Content block */}
                      <div className="p-5 bg-[#0c0c0c] border-t border-white/5 relative z-10">
                        <span className="text-[9px] font-mono tracking-widest text-[#d4af37] uppercase">{item.category}</span>
                        <h3 className="font-sans text-sm md:text-base font-light tracking-wide text-white mt-0.5 group-hover:text-[#d4af37] transition-all duration-300">
                          {lang === 'ar' ? item.titleAr : item.titleEn}
                        </h3>
                        <p className="text-[10px] text-white/60 leading-relaxed font-light mt-1.5 line-clamp-2">
                          {lang === 'ar' ? item.descriptionAr : item.descriptionEn}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>


            {/* --- STATS COUNTERS PANEL --- */}
            <StatsCounter lang={lang} />


            {/* --- ABOUT MB STUDIO --- */}
            <section id="about" className="py-20 md:py-28 border-b border-white/5 relative">
              <div className="max-w-7xl mx-auto px-6 md:px-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                  
                  {/* Left branding visuals (span 5) */}
                  <div className="lg:col-span-5 flex justify-center">
                    <div className="relative p-6 rounded-3xl border border-[#d4af37]/25 bg-black/60 backdrop-blur-2xl text-center max-w-sm">
                      {/* Custom smaller rotating logo accent */}
                      <InteractiveLogo scale={0.7} interactive={false} />
                      <div className="h-[1px] w-28 bg-[#d4af37]/45 mx-auto my-4" />
                      <span className="font-serif text-sm italic py-2 text-[#f5e3b5] block">
                        "Prestige Artistry in Lighting"
                      </span>
                    </div>
                  </div>

                  {/* Right narrative content (span 7) */}
                  <div className="lg:col-span-12 xl:col-span-7" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                    <span className="font-serif text-[#d4af37] text-xs uppercase tracking-[0.4em] block mb-2">
                      / THE CREATIVE POWERHOUSE
                    </span>
                    <h2 className="font-sans text-3xl md:text-5xl font-light text-white tracking-widest uppercase mb-6 leading-tight">
                      {t.aboutTitle}
                    </h2>

                    <div className="space-y-6 text-white/70 font-light text-sm md:text-base leading-relaxed">
                      <p>{t.aboutDesc1}</p>
                      <p>{t.aboutDesc2}</p>
                    </div>

                    {/* Creative indicators metrics row */}
                    <div className="grid grid-cols-3 gap-4 mt-8 pt-8 border-t border-white/5">
                      <div>
                        <span className="font-mono text-[9px] uppercase tracking-wider text-white/40 block">Founding Base</span>
                        <span className="font-sans text-xs md:text-sm font-medium text-white block mt-1">London & Dubai</span>
                      </div>
                      <div>
                        <span className="font-mono text-[9px] uppercase tracking-wider text-white/40 block">Specialty niche</span>
                        <span className="font-sans text-xs md:text-sm font-medium text-[#d4af37] block mt-1">Luxe Photography & CGI</span>
                      </div>
                      <div>
                        <span className="font-mono text-[9px] uppercase tracking-wider text-white/40 block">Creative Director</span>
                        <span className="font-sans text-xs md:text-sm font-medium text-white block mt-1">M.B. Al Thani</span>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </section>


            {/* --- CONTACT CONCIERGE FORM --- */}
            <section id="contact" className="py-20 md:py-28 relative">
              <div className="max-w-7xl mx-auto px-6 md:px-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                  
                  {/* Strategic studio info notes left (span 4) */}
                  <div className="lg:col-span-4 space-y-6" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                    <span className="font-serif text-[#d4af37] text-xs uppercase tracking-[0.4em] block mb-2">
                      / PRIVATE CONCIERGE INQUIRIES
                    </span>
                    <h2 className="font-sans text-2xl md:text-3xl font-light text-white tracking-widest uppercase mb-4">
                      {lang === 'ar' ? 'تطريز أفكارك بلمستنا' : 'Composing Legacies'}
                    </h2>
                    <p className="font-sans text-xs text-white/50 leading-relaxed font-light">
                      Please submit the dispatch inquiry. Our concierge handlers will coordinate an introductory call to discuss visual assets guidelines.
                    </p>

                    {/* Bullet coordinates cards */}
                    <div className="space-y-4 pt-6 border-t border-white/5">
                      <div className="flex items-center gap-3 text-xs font-light">
                        <MapPin className="w-4 h-4 text-[#d4af37]" />
                        <span>Mayfair St, London, W1S WAL</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-light">
                        <Mail className="w-4 h-4 text-[#d4af37]" />
                        <span>concierge@mbstudio.luxury</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-light">
                        <Phone className="w-4 h-4 text-[#d4af37]" />
                        <span>+44 207 495 1109</span>
                      </div>
                    </div>
                  </div>

                  {/* Form right (span 8) */}
                  <div className="lg:col-span-8">
                    <div className="glass-panel rounded-3xl p-6 md:p-10 shadow-2xl relative overflow-hidden">
                      <AnimatePresence mode="wait">
                        {msgSentSuccess ? (
                          <motion.div
                            key="msg-success-box"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0 }}
                            className="text-center py-10 flex flex-col items-center justify-center space-y-4"
                          >
                            <div className="p-4 rounded-full bg-[#d4af37]/10 mb-2">
                              <Sparkles className="w-10 h-10 text-[#d4af37] animate-pulse" />
                            </div>
                            <h3 className="font-sans text-lg md:text-xl uppercase tracking-widest text-white">
                              Courier Transmitted
                            </h3>
                            <p className="font-sans text-xs text-white/70 max-w-sm leading-relaxed mx-auto">
                              {t.sent}
                            </p>
                          </motion.div>
                        ) : (
                          <motion.form 
                            key="msg-input-form"
                            onSubmit={handleInquirySubmit} 
                            className="space-y-6"
                          >
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Name */}
                              <div className="flex flex-col">
                                <label className="text-[10px] uppercase text-white/50 tracking-wider mb-2 block" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                                  {t.nameField}
                                </label>
                                <input
                                  id="contact-name-input"
                                  type="text"
                                  value={clientName}
                                  onChange={(e) => setClientName(e.target.value)}
                                  required
                                  className={`bg-black/50 border border-white/10 rounded-xl py-3 px-4 text-xs focus:outline-none focus:border-[#d4af37] ${
                                    lang === 'ar' ? 'text-right' : 'text-left'
                                  }`}
                                />
                              </div>

                              {/* Email */}
                              <div className="flex flex-col">
                                <label className="text-[10px] uppercase text-white/50 tracking-wider mb-2 block" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                                  {t.emailField}
                                </label>
                                <input
                                  id="contact-email-input"
                                  type="email"
                                  value={clientEmail}
                                  onChange={(e) => setClientEmail(e.target.value)}
                                  required
                                  className={`bg-black/50 border border-white/10 rounded-xl py-3 px-4 text-xs focus:outline-none focus:border-[#d4af37] ${
                                    lang === 'ar' ? 'text-right' : 'text-left'
                                  }`}
                                />
                              </div>
                            </div>

                            {/* Message text content */}
                            <div className="flex flex-col">
                              <label className="text-[10px] uppercase text-white/50 tracking-wider mb-2 block" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                                {t.msgField}
                              </label>
                              <textarea
                                id="contact-message-input"
                                value={clientMessage}
                                onChange={(e) => setClientMessage(e.target.value)}
                                required
                                rows={5}
                                className={`bg-black/50 border border-white/10 rounded-xl py-3 px-4 text-xs focus:outline-none focus:border-[#d4af37] h-32 md:h-40 resize-none ${
                                  lang === 'ar' ? 'text-right' : 'text-left'
                                }`}
                              />
                            </div>

                            <button
                              id="btn-submit-contact-form"
                              type="submit"
                              disabled={isSendingMsg}
                              className="w-full md:w-auto px-8 py-3.5 bg-[#d4af37] hover:bg-[#ebd074] text-black text-[10px] uppercase tracking-[0.25em] font-semibold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer self-start disabled:opacity-50"
                            >
                              {isSendingMsg ? (
                                <span>{t.sending}</span>
                              ) : (
                                <>
                                  <span>{t.contactSubmit}</span>
                                  <Send className="w-3.5 h-3.5" />
                                </>
                              )}
                            </button>
                          </motion.form>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                </div>
              </div>
            </section>

          </main>

          {/* --- LUXURIOUS FOOTER --- */}
          <footer className="border-t border-white/5 bg-[#030303] py-12 relative overflow-hidden">
            {/* Absolute accent lighting indicator */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-[1px] bg-gradient-to-r from-transparent via-[#d4af37] to-transparent opacity-20" />

            <div className="max-w-7xl mx-auto px-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-6" id="footer-bottom">
              <div>
                <span className="font-sans text-xs tracking-widest text-[#d4af37] font-semibold block">
                  {t.studioTitle} GLOBAL
                </span>
                <span className="text-[9px] font-sans text-white/30 tracking-[0.2em] mt-1 block uppercase">
                  © 2026 MB STUDIO INC. SEAMLESS COUTURE VISUALS PRESTIGE.
                </span>
              </div>

              {/* Administrative Login hidden gateway */}
              <button
                id="admin-login-footer-btn"
                onClick={() => setShowAdmin(true)}
                className="text-[9px] font-sans uppercase tracking-[0.22em] text-white/30 hover:text-[#d4af37] border border-white/5 hover:border-[#d4af37]/35 rounded px-3 py-1.5 transition-all cursor-pointer bg-black/40 focus:outline-none"
              >
                {t.adminLogin}
              </button>
            </div>
          </footer>

          {/* Persistent Back To Top button overlay */}
          <AnimatePresence>
            {showScrollTop && (
              <motion.button
                id="back-to-top-sticky-btn"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={handleScrollTopAction}
                className="fixed bottom-6 right-6 z-40 p-3 rounded-xl border border-white/10 hover:border-[#d4af37] bg-[#070707]/90 text-[#d4af37] backdrop-blur hover:bg-black transition-all cursor-pointer shadow-lg focus:outline-none"
                title="Scroll To Executive Apex"
              >
                <ArrowUp className="w-4 h-4" />
              </motion.button>
            )}
          </AnimatePresence>

          {/* Administrative Control Dashboard Drawer */}
          <AnimatePresence>
            {showAdmin && (
              <AdminPanel 
                lang={lang} 
                onClose={() => setShowAdmin(false)} 
                items={items}
                setItems={handleUpdateItems}
                quotes={quotes}
                setQuotes={handleUpdateQuotes}
                onDeleteItem={handleDeleteItem}
                firebaseAuthError={firebaseAuthError}
                onDatabaseConfigChanged={() => setDbTrigger(prev => prev + 1)}
              />
            )}
          </AnimatePresence>

          {/* Cinema Media Showcase detail viewer */}
          <AnimatePresence>
            {selectedItem && (
              <FullscreenViewer 
                item={selectedItem} 
                lang={lang} 
                onClose={() => setSelectedItem(null)} 
              />
            )}
          </AnimatePresence>

        </div>
      )}
    </div>
  );
}
