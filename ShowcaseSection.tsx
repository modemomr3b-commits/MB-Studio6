import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldAlert, Trash2, Edit, Plus, X, Lock, CheckCircle2, ChevronDown, RefreshCw, Eye, EyeOff, Upload, Image as ImageIcon, Link as LinkIcon } from 'lucide-react';
import { Language, PortfolioItem, Quote } from '../types';
import { translationDict } from '../data';
import { resetSupabaseInstance, isSupabaseConfigured } from '../supabase';

// Helper function to compress base64 images to stay safely under Firestore's 1MB document limit
function compressImage(base64Str: string, maxW = 1200, maxH = 1200, quality = 0.7): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      if (width > maxW || height > maxH) {
        if (width > height) {
          height = Math.round((height * maxW) / width);
          width = maxW;
        } else {
          width = Math.round((width * maxH) / height);
          height = maxH;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        // Compress as JPEG to significantly trim file size
        const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedBase64);
      } else {
        resolve(base64Str);
      }
    };
    img.onerror = () => {
      resolve(base64Str);
    };
  });
}

interface AdminPanelProps {
  lang: Language;
  onClose: () => void;
  items: PortfolioItem[];
  setItems: React.Dispatch<React.SetStateAction<PortfolioItem[]>>;
  quotes: Quote[];
  setQuotes: React.Dispatch<React.SetStateAction<Quote[]>>;
  onDeleteItem?: (id: string) => Promise<void>;
  firebaseAuthError?: string | null;
  onDatabaseConfigChanged?: () => void;
}

export default function AdminPanel({ lang, onClose, items, setItems, quotes, setQuotes, onDeleteItem, firebaseAuthError, onDatabaseConfigChanged }: AdminPanelProps) {
  const t = translationDict[lang];

  // Access Auth states
  const [accessCode, setAccessCode] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState(false);

  // Form states of item creation / execution
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Input bindings
  const [formTitleEn, setFormTitleEn] = useState('');
  const [formTitleAr, setFormTitleAr] = useState('');
  const [formDescEn, setFormDescEn] = useState('');
  const [formDescAr, setFormDescAr] = useState('');
  const [formClientEn, setFormClientEn] = useState('');
  const [formClientAr, setFormClientAr] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formVideoUrl, setFormVideoUrl] = useState('');
  const [formCategory, setFormCategory] = useState<PortfolioItem['category']>('fashion');
  // Subcategories
  const [subMen, setSubMen] = useState(false);
  const [subWomen, setSubWomen] = useState(false);
  const [subKids, setSubKids] = useState(false);

  // Quote editing state
  const [activeQuoteKey, setActiveQuoteKey] = useState<PortfolioItem['category']>('bags');
  const [tempQuoteEn, setTempQuoteEn] = useState('');
  const [tempQuoteAr, setTempQuoteAr] = useState('');

  // Supabase dynamic setup states
  const [supaUrl, setSupaUrl] = useState(() => localStorage.getItem('mb_supabase_url') || '');
  const [supaKey, setSupaKey] = useState(() => localStorage.getItem('mb_supabase_anon_key') || '');
  const [showDBSettings, setShowDBSettings] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  const handleSaveSupabaseConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (supaUrl.trim()) {
      localStorage.setItem('mb_supabase_url', supaUrl.trim());
    } else {
      localStorage.removeItem('mb_supabase_url');
    }

    if (supaKey.trim()) {
      localStorage.setItem('mb_supabase_anon_key', supaKey.trim());
    } else {
      localStorage.removeItem('mb_supabase_anon_key');
    }

    resetSupabaseInstance();
    if (onDatabaseConfigChanged) {
      onDatabaseConfigChanged();
    }

    triggerToast(lang === 'ar' ? 'تم حفظ إعدادات Supabase وتحديث الاتصال!' : 'Supabase credentials saved and connection refreshed!');
  };

  const sqlSchemaCode = `-- Create a table for portfolio items
create table if not exists portfolio_items (
  id text primary key,
  title_en text not null,
  title_ar text not null,
  category text not null,
  subcategories jsonb not null default '[]'::jsonb,
  image_url text not null,
  video_url text,
  description_en text not null,
  description_ar text not null,
  client_en text,
  client_ar text,
  date text not null,
  is_featured boolean not null default false,
  is_latest boolean not null default false,
  is_top_pick boolean not null default false,
  views integer not null default 0,
  hidden boolean not null default false
);

-- Create a table for director quotes
create table if not exists quotes (
  key text primary key,
  quote_en text not null,
  quote_ar text not null
);

-- Enable Realtime for live showcase syncing
begin;
  drop policy if exists "Allow public read access" on portfolio_items;
  drop policy if exists "Allow public write access" on portfolio_items;
  drop policy if exists "Allow public read access" on quotes;
  drop policy if exists "Allow public write access" on quotes;
commit;

-- Enable Row Level Security (RLS) and configure public access policies
alter table portfolio_items enable row level security;
alter table quotes enable row level security;

create policy "Allow public read access" on portfolio_items for select using (true);
create policy "Allow public write access" on portfolio_items for all using (true);

create policy "Allow public read access" on quotes for select using (true);
create policy "Allow public write access" on quotes for all using (true);`;

  const copySqlSchema = () => {
    navigator.clipboard.writeText(sqlSchemaCode);
    setSqlCopied(true);
    setTimeout(() => setSqlCopied(false), 3000);
  };

  const triggerToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // Helper functions to handle standard file selection & conversion to Base64
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 12 * 1024 * 1024) { // 12MB safety limit
        triggerToast(lang === 'ar' ? 'حجم الملف كبير جداً! الحد الأقصى هو 12 ميجا بايت.' : 'File size is too large! Maximum limit is 12MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result && typeof event.target.result === 'string') {
          setFormImageUrl(event.target.result);
          triggerToast(lang === 'ar' ? 'تم تحميل ملف الصورة بنجاح 📸' : 'Image file loaded successfully 📸');
        }
      };
      reader.onerror = () => {
        triggerToast(lang === 'ar' ? 'حدث خطأ أثناء قراءة الملف.' : 'Error reading file.');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        triggerToast(lang === 'ar' ? 'يرجى إسقاط ملفات الصور فقط!' : 'Please drop image files only!');
        return;
      }
      if (file.size > 12 * 1024 * 1024) {
        triggerToast(lang === 'ar' ? 'حجم الملف كبير جداً! الحد الأقصى هو 12 ميجا بايت.' : 'File size is too large! Maximum limit is 12MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result && typeof event.target.result === 'string') {
          setFormImageUrl(event.target.result);
          triggerToast(lang === 'ar' ? 'تم إسقاط وتحميل ملف الصورة بنجاح 📸' : 'Image file dropped & loaded successfully 📸');
        }
      };
      reader.onerror = () => {
        triggerToast(lang === 'ar' ? 'حدث خطأ أثناء معالجة الملف المسقط.' : 'Error processing dropped file.');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = accessCode.trim().toLowerCase();
    if (cleanCode === 'mode') {
      setIsAuthenticated(true);
      setAuthError(false);
      triggerToast(t.unlockedMsg);
      // Initialize quote editor with the first category quote
      const q = quotes.find(q => q.key === 'bags');
      if (q) {
        setTempQuoteEn(q.quoteEn);
        setTempQuoteAr(q.quoteAr);
      }
    } else {
      setAuthError(true);
      triggerToast(t.wrongCode);
    }
  };

  const startEdit = (item: PortfolioItem) => {
    setEditingItemId(item.id);
    setIsAddingNew(false);
    setFormTitleEn(item.titleEn);
    setFormTitleAr(item.titleAr);
    setFormDescEn(item.descriptionEn);
    setFormDescAr(item.descriptionAr);
    setFormClientEn(item.clientEn || '');
    setFormClientAr(item.clientAr || '');
    setFormImageUrl(item.imageUrl);
    setFormVideoUrl(item.videoUrl || '');
    setFormCategory(item.category);
    setSubMen(item.subcategories.includes('men'));
    setSubWomen(item.subcategories.includes('women'));
    setSubKids(item.subcategories.includes('kids'));
  };

  const startAdd = () => {
    setIsAddingNew(true);
    setEditingItemId(null);
    setFormTitleEn('');
    setFormTitleAr('');
    setFormDescEn('');
    setFormDescAr('');
    setFormClientEn('');
    setFormClientAr('');
    setFormImageUrl('');
    setFormVideoUrl('');
    setFormCategory('bags');
    setSubMen(false);
    setSubWomen(true);
    setSubKids(false);
  };

  const cancelForm = () => {
    setEditingItemId(null);
    setIsAddingNew(false);
  };

  // Submit new or updated product
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formTitleEn.trim() || !formTitleAr.trim() || !formImageUrl.trim()) {
      alert(t.formValidation);
      return;
    }

    const subcats: ('men' | 'women' | 'kids')[] = [];
    if (subMen) subcats.push('men');
    if (subWomen) subcats.push('women');
    if (subKids) subcats.push('kids');

    if (subcats.length === 0) {
      subcats.push('women'); // Default fallback to make it visible
    }

    setIsSaving(true);
    triggerToast(lang === 'ar' ? 'جاري المعالجة والمزامنة سحابياً... ⏳' : 'Processing & syncing cloud database... ⏳');

    let finalImageUrl = formImageUrl;
    if (formImageUrl.startsWith('data:image/')) {
      try {
        // Compress image to ensure it is small enough (< 1MB) for standard Firestore documents
        finalImageUrl = await compressImage(formImageUrl, 1000, 1000, 0.7);
        // Secondary safety guard: if still too large, compress further
        if (finalImageUrl.length > 900000) {
          finalImageUrl = await compressImage(formImageUrl, 750, 750, 0.5);
        }
      } catch (err) {
        console.error("Image compression failed, using original base64", err);
      }
    }

    try {
      if (editingItemId) {
        // Edit existing item
        const updatedList = items.map(p => {
          if (p.id === editingItemId) {
            return {
              ...p,
              titleEn: formTitleEn,
              titleAr: formTitleAr,
              descriptionEn: formDescEn,
              descriptionAr: formDescAr,
              clientEn: formClientEn,
              clientAr: formClientAr,
              imageUrl: finalImageUrl,
              videoUrl: formVideoUrl ? formVideoUrl : undefined,
              category: formCategory,
              subcategories: subcats
            };
          }
          return p;
        });
        await setItems(updatedList);
        localStorage.setItem('mb_studio_items', JSON.stringify(updatedList));
        triggerToast(t.saveSuccess);
      } else {
        // Add new item
        const newItem: PortfolioItem = {
          id: `custom-${Date.now()}`,
          titleEn: formTitleEn,
          titleAr: formTitleAr,
          category: formCategory,
          subcategories: subcats,
          imageUrl: finalImageUrl,
          videoUrl: formVideoUrl ? formVideoUrl : undefined,
          descriptionEn: formDescEn,
          descriptionAr: formDescAr,
          clientEn: formClientEn || 'MB Creative',
          clientAr: formClientAr || 'إم بي كرايتيف',
          date: new Date().toISOString().split('T')[0],
          isFeatured: false,
          isLatest: true,
          isTopPick: false,
          views: 200
        };
        const updatedList = [newItem, ...items];
        await setItems(updatedList);
        localStorage.setItem('mb_studio_items', JSON.stringify(updatedList));
        triggerToast(t.uploadSuccess);
      }
      cancelForm();
    } catch (err) {
      console.error("Failed to save asset to Firestore:", err);
      let errMsg = lang === 'ar' 
        ? 'فشل الحفظ في السيرفر السحابي! قد يكون حجم الصورة كبيراً جداً على سعة التخزين المجانية.' 
        : 'Cloud save failure! The image payload might exceed the modern Firestore document limit.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed.error) {
            errMsg += `\n(${parsed.error})`;
          }
        } catch (_) {
          errMsg += `\n(${err.message})`;
        }
      }
      alert(errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const confirmationMsg = lang === 'ar' 
      ? 'هل أنت متأكد تماماً من رغبتك في استبعاد هذا العنصر البصري من المعرض بشكل نهائي؟'
      : 'Are you absolutely sure you want to retire this asset from the showroom registry permanently?';
    if (confirm(confirmationMsg)) {
      setIsSaving(true);
      try {
        if (onDeleteItem) {
          await onDeleteItem(id);
        } else {
          const updatedList = items.filter(item => item.id !== id);
          await setItems(updatedList);
          localStorage.setItem('mb_studio_items', JSON.stringify(updatedList));
        }
        triggerToast(t.deleteSuccess);
        if (editingItemId === id) {
          cancelForm();
        }
      } catch (err) {
        console.error("Delete failed:", err);
        alert(lang === 'ar' ? 'فشل الحذف من قاعدة البيانات السحابية.' : 'Failed to delete from the cloud database.');
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleToggleHideProduct = async (id: string) => {
    const updatedList = items.map(p => {
      if (p.id === id) {
        return { ...p, hidden: !p.hidden };
      }
      return p;
    });

    setIsSaving(true);
    try {
      await setItems(updatedList);
      localStorage.setItem('mb_studio_items', JSON.stringify(updatedList));
      
      const targetItem = updatedList.find(p => p.id === id);
      const isHiddenNow = targetItem?.hidden;
      const msg = isHiddenNow 
        ? (lang === 'ar' ? 'تم إخفاء العنصر بنجاح من العرض العام 👁️‍🗨️' : 'Asset successfully hidden from showroom presentation 👁️‍🗨️')
        : (lang === 'ar' ? 'تم إظهار العنصر بنجاح للجمهور 👁️' : 'Asset successfully made visible to public 👁️');
      triggerToast(msg);
    } catch (err) {
      console.error("Toggle hide failed:", err);
      alert(lang === 'ar' ? 'فشل تعديل حالة الإخفاء.' : 'Failed to toggle visibility state.');
    } finally {
      setIsSaving(false);
    }
  };

  // Quotes management
  const handleSelectQuoteCategory = (cat: PortfolioItem['category']) => {
    setActiveQuoteKey(cat);
    const q = quotes.find(q => q.key === cat);
    if (q) {
      setTempQuoteEn(q.quoteEn);
      setTempQuoteAr(q.quoteAr);
    }
  };

  const handleUpdateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    const updatedQuotes = quotes.map(q => {
      if (q.key === activeQuoteKey) {
        return {
          ...q,
          quoteEn: tempQuoteEn,
          quoteAr: tempQuoteAr
        };
      }
      return q;
    });

    setIsSaving(true);
    try {
      await setQuotes(updatedQuotes);
      localStorage.setItem('mb_studio_quotes', JSON.stringify(updatedQuotes));
      triggerToast(t.saveSuccess);
    } catch (err) {
      console.error("Quote save failure:", err);
      alert(lang === 'ar' ? 'فشل حفظ المقولة في السحابة.' : 'Failed to save quote to cloud database.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRestoreDefaults = () => {
    if (confirm('Verify: Restore luxury showroom inventory to factory defaults? All manual uploads will be reset.')) {
      localStorage.removeItem('mb_studio_items');
      localStorage.removeItem('mb_studio_quotes');
      window.location.reload();
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[999999] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-4 md:p-8 overflow-y-auto select-none"
      style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}
    >
      {/* Absolute top exit bar */}
      <button
        id="dismiss-admin-btn"
        onClick={onClose}
        className="absolute top-6 right-6 md:right-12 p-2 rounded-full border border-white/10 hover:border-[#d4af37]/65 hover:text-[#d4af37] text-white/70 transition-all cursor-pointer z-50 focus:outline-none"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Elegant Toast notification shelf */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-8 left-1/2 -translate-x-1/2 z-[1000] px-6 py-3.5 bg-[#d4af37] text-black text-xs uppercase font-medium tracking-widest rounded-full flex items-center gap-2 shadow-[0_10px_35px_rgba(212,175,55,0.35)]"
          >
            <CheckCircle2 className="w-4 h-4 text-black" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full max-w-5xl h-full flex flex-col pt-12 md:pt-4">
        
        {/* State A: Login Gate */}
        {!isAuthenticated ? (
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="m-auto w-full max-w-md p-8 md:p-12 rounded-3xl border border-[#d4af37]/20 bg-[#0c0c0c]/90 text-center"
          >
            <div className="inline-flex p-4 rounded-full bg-[#d4af37]/10 mb-6">
              <Lock className="w-8 h-8 text-[#d4af37]" />
            </div>

            <h3 className="font-sans text-xl md:text-2xl font-light uppercase tracking-[0.2em] text-white">
              {t.adminLogin}
            </h3>
            <p className="font-mono text-[9px] uppercase text-[#d4af37]/60 tracking-[0.2em] mt-2 mb-8">
              Secured Elite Console
            </p>

            <form onSubmit={handleAuthSubmit} className="space-y-6">
              <div className="flex flex-col text-right">
                <label className="font-sans text-[10px] uppercase text-white/50 tracking-[0.15em] mb-2 block" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                  {t.accessCodeLabel}
                </label>
                <input
                  id="admin-access-code-input"
                  type="password"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  placeholder="• • • •"
                  className={`w-full bg-[#151515] text-white rounded-xl border py-3 px-4 text-center font-mono tracking-widest text-lg focus:outline-none focus:ring-1 focus:ring-[#d4af37] ${
                    authError ? 'border-red-500/50 shake' : 'border-[#d4af37]/30'
                  }`}
                  autoFocus
                />
              </div>

              <button
                id="submit-access-code-btn"
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-[#d4af37] to-[#f5e3b5] hover:to-[#ffffff] text-black text-[11px] uppercase tracking-[0.3em] font-medium rounded-xl transition-all duration-300 hover:scale-[1.01] hover:shadow-[0_0_20px_rgba(212,175,55,0.25)] cursor-pointer"
              >
                {t.accessSubmit}
              </button>

              <p className="font-sans text-xs text-white/50 tracking-wide mt-4">
                {lang === 'ar' ? 'الرمز السري هو: mode (اكتب الكلمة بالصغير عادي)' : 'Access Code: mode (you can write it in lowercase)'}
              </p>

              {firebaseAuthError && (
                <div className="mt-6 p-4 rounded-xl border border-red-500/20 bg-red-950/10 text-right text-xs leading-relaxed space-y-2">
                  <div className="flex items-center gap-2 text-red-500 font-sans tracking-wide uppercase text-[10px] font-semibold" style={{ flexDirection: lang === 'ar' ? 'row-reverse' : 'row' }}>
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                     <span>⚠️ Supabase Connection Check / خطأ في الاتصال بقاعدة البيانات</span>
                  </div>
                  <p className="text-white/80 font-mono text-[10px] bg-black/40 p-2 rounded border border-white/5 overflow-x-auto whitespace-pre-wrap text-left select-all" dir="ltr">
                    {firebaseAuthError}
                  </p>
                  <div className="space-y-1.5 pt-1 text-[11px] text-white/70 font-sans" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                    <p className="font-sans font-medium text-amber-400">
                      💡 How to fix / الحل لتفعيل الموقع على Supabase:
                    </p>
                    <ul className="list-disc pl-4 pr-1 space-y-1 font-sans text-white/60">
                      <li>
                        <strong>Apply Table Setup:</strong> Copy the SQL Setup Script from Database Manager inside, paste it in Supabase SQL Editor, and execute.
                      </li>
                      <li>
                        <strong>تفعيل سكريبت الجداول:</strong> انسخ كود الـ SQL من مدير قاعدة البيانات بالأسفل، ثم قم بلصقه وتشغيله في الـ SQL Editor لتهيئة الجداول.
                       </li>
                       <li>
                         <strong>Verify Environment:</strong> Ensure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> are correctly configured.
                       </li>
                       <li>
                         <strong>تأكيد بيانات الاتصال:</strong> تحقق من أن رابط ومفتاح الاتصال الخاص بـ Supabase صحيح في الإعدادات.
                       </li>
                     </ul>
                   </div>
                 </div>
               )}
            </form>
          </motion.div>
        ) : (
          /* State B: Full Administrative Showroom dashboard controls */
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 flex flex-col overflow-hidden text-white"
          >
            {/* Header section inside dashboard */}
            <div className="border-b border-[#d4af37]/15 pb-6 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  <h2 className="font-sans text-xl md:text-2xl font-light uppercase tracking-[0.2em] text-white">
                    {t.adminDashboard}
                  </h2>
                </div>
                <p className="font-mono text-[9px] uppercase text-[#d4af37]/80 tracking-[0.3em] mt-1">
                  Active Control Mode: Interactive Showroom Persisted Database
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  id="restore-defaults-btn"
                  onClick={handleRestoreDefaults}
                  className="px-4 py-2 text-[10px] uppercase font-light text-white/50 hover:text-white border border-white/10 hover:border-red-500/40 rounded-lg flex items-center gap-2 class-fade hover:bg-red-950/20 transition-all duration-300 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Restore Factory Defaults</span>
                </button>

                <button
                  id="dashboard-add-btn"
                  onClick={startAdd}
                  className="px-4 py-2 bg-[#d4af37] hover:bg-[#ebd074] text-black text-[10px] uppercase font-medium tracking-widest rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.addBtn}</span>
                </button>
              </div>
            </div>

             {/* Database Switch & Supabase Integration Panel */}
             <div className="mb-6 p-4 rounded-xl border border-white/5 bg-[#0f0f0f] shadow-lg">
               <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                 <div className="flex items-center gap-3">
                   <div className="p-2 rounded-lg border bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                     <Lock className="w-4 h-4" />
                   </div>
                   <div>
                     <h3 className="font-sans text-[13px] font-medium tracking-wide text-white">
                       {lang === 'ar' ? 'الاتصال الفعّال بقاعدة البيانات البرمجية' : 'Active Connection Provider'}
                     </h3>
                     <p className="font-mono text-[10px] text-white/50 mt-0.5">
                       {lang === 'ar' ? 'مستضاف بالكامل على Supabase (PostgreSQL)' : 'Fully Synchronized to Supabase PostgreSQL Database'}
                     </p>
                   </div>
                 </div>
 
                 <div className="flex items-center gap-3">
                   <button
                     onClick={() => setShowDBSettings(!showDBSettings)}
                     className="px-3.5 py-1.5 bg-[#d4af37]/10 hover:bg-[#d4af37]/15 text-[#d4af37] border border-[#d4af37]/30 hover:border-[#d4af37]/50 text-[10px] uppercase tracking-wider font-medium rounded-lg transition-all"
                   >
                     {showDBSettings 
                       ? (lang === 'ar' ? 'إخفاء الإعدادات ✕' : 'Hide Database Manager ✕') 
                       : (lang === 'ar' ? 'إعداد ربط Supabase ⚙️' : 'Configure Supabase Connection ⚙️')
                     }
                   </button>
                 </div>
               </div>
 
               {/* Collapsible Supabase Form and SQL schema tool */}
               <AnimatePresence>
                 {showDBSettings && (
                   <motion.div
                     initial={{ height: 0, opacity: 0 }}
                     animate={{ height: 'auto', opacity: 1 }}
                     exit={{ height: 0, opacity: 0 }}
                     className="overflow-hidden mt-4 pt-4 border-t border-white/5 space-y-4"
                   >
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       {/* Configuration fields */}
                       <form onSubmit={handleSaveSupabaseConfig} className="space-y-3 bg-[#131313] p-4 rounded-xl border border-white/5">
                         <h4 className="font-sans text-[11px] uppercase tracking-widest text-[#d4af37] font-semibold">
                           {lang === 'ar' ? 'معلومات الاتصال بـ Supabase' : 'Supabase Credentials'}
                         </h4>
                         
                         <div>
                           <label className="block text-[9px] uppercase tracking-wider text-white/50 mb-1 font-mono">SUPABASE_URL</label>
                           <input
                             type="text"
                             value={supaUrl}
                             onChange={(e) => setSupaUrl(e.target.value)}
                             placeholder="https://your-project.supabase.co"
                             className="w-full bg-[#090909] text-white text-xs border border-white/10 rounded-lg p-2.5 focus:outline-none focus:border-[#d4af37] font-mono"
                           />
                         </div>
 
                         <div>
                           <label className="block text-[9px] uppercase tracking-wider text-white/50 mb-1 font-mono">SUPABASE_ANON_KEY (PUBLIC_KEY)</label>
                           <input
                             type="password"
                             value={supaKey}
                             onChange={(e) => setSupaKey(e.target.value)}
                             placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                             className="w-full bg-[#090909] text-white text-xs border border-white/10 rounded-lg p-2.5 focus:outline-none focus:border-[#d4af37] font-mono tracking-widest"
                           />
                         </div>
 
                         <div className="pt-2 flex gap-2">
                           <button
                             type="submit"
                             className="flex-1 py-2 bg-[#d4af37] hover:bg-[#ebd074] text-black text-[10px] uppercase font-bold tracking-widest rounded-lg transition-all"
                           >
                             {lang === 'ar' ? 'حفظ وإعادة الاتصال بموقعك' : 'Apply & Reload Database'}
                           </button>
                           
                           {(localStorage.getItem('mb_supabase_url') || localStorage.getItem('mb_supabase_anon_key')) && (
                             <button
                               type="button"
                               onClick={() => {
                                 setSupaUrl('');
                                 setSupaKey('');
                                 localStorage.removeItem('mb_supabase_url');
                                 localStorage.removeItem('mb_supabase_anon_key');
                                 resetSupabaseInstance();
                                 if (onDatabaseConfigChanged) onDatabaseConfigChanged();
                                 triggerToast(lang === 'ar' ? 'تم الرجوع لبيانات Supabase الافتراضية للمشروع' : 'Disconnected. Defaulted to project configuration.');
                               }}
                               className="px-3 py-2 border border-red-500/20 text-red-400 bg-red-950/10 hover:bg-red-950/20 text-[10px] uppercase font-bold tracking-widest rounded-lg transition-all"
                             >
                               {lang === 'ar' ? 'فصل' : 'Disconnect'}
                             </button>
                           )}
                         </div>
                       </form>

                      {/* SQL script copy helper */}
                      <div className="bg-[#131313] p-4 rounded-xl border border-white/5 flex flex-col justify-between">
                        <div>
                          <h4 className="font-sans text-[11px] uppercase tracking-widest text-[#d4af37] font-semibold mb-2">
                            {lang === 'ar' ? 'تفعيل الجداول في Supabase' : 'Supabase Table Setup Script'}
                          </h4>
                          <p className="font-sans text-[11px] text-white/60 leading-relaxed mb-3">
                            {lang === 'ar' 
                              ? 'انسخ هذا السكريبت البرمجي، ثم اذهب إلى لوحة تحكم Supabase الخاصة بك، افتح الـ SQL Editor وقم بلصقه والتشغيل لتهيئة الجداول واجعل منشوراتك تظهر للجميع بلا مشاكل!'
                              : 'To make your Supabase project fully functional, copy this SQL setup script, paste it into the "SQL Editor" of your Supabase Dashboard, and execute:'
                            }
                          </p>
                        </div>

                        <div className="space-y-2">
                          <div className="bg-[#090909] p-2.5 rounded border border-white/5 font-mono text-[9px] text-white/40 overflow-hidden max-h-[110px] overflow-y-auto">
                            <pre className="whitespace-pre-wrap select-all text-left" dir="ltr">{sqlSchemaCode}</pre>
                          </div>
                          <button
                            type="button"
                            onClick={copySqlSchema}
                            className={`w-full py-2 border rounded-lg text-[10px] uppercase font-bold tracking-wider transition-all duration-300 ${sqlCopied ? 'border-green-500/30 bg-green-500/10 text-green-400' : 'border-white/10 hover:border-[#d4af37] hover:bg-white/5 text-white'}`}
                          >
                            {sqlCopied 
                              ? (lang === 'ar' ? '✓ تم النسخ بنجاح!' : '✓ Copying Success!') 
                              : (lang === 'ar' ? '⚙️ نسخ كود تفعيل الجداول بالكامل' : '⚙️ Copy Database SQL Script')
                            }
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Split Grid for layout organization: Forms & Asset list */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 overflow-hidden pb-6">
              
              {/* Left Column (Forms for adding/editing) (span 5) */}
              <div className="lg:col-span-5 flex flex-col overflow-y-auto pr-2 max-h-[75vh] space-y-6">
                
                {/* 1. Item Action Form card panel */}
                <AnimatePresence mode="wait">
                  {(isAddingNew || editingItemId) ? (
                    <motion.div
                      key="product-edit-panel"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="p-6 rounded-2xl border border-[#d4af37]/35 bg-[#101010]/95 space-y-4 shadow-[0_0_25px_rgba(212,175,55,0.06)]"
                    >
                      <div className="flex justify-between items-center border-b border-white/5 pb-3">
                        <span className="font-sans text-[11px] uppercase tracking-widest text-[#d4af37] font-medium">
                          {editingItemId ? `Edit Mode: SKU #${editingItemId.substr(0,8)}` : t.newTitle}
                        </span>
                        <button id="cancel-form-btn" onClick={cancelForm} className="text-white/40 hover:text-white cursor-pointer">
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <form onSubmit={handleSaveProduct} className="space-y-4">
                        {/* Title - English */}
                        <div>
                          <label className="text-[10px] uppercase tracking-wider text-white/60 mb-1 block">{t.titleLabelEn}</label>
                          <input
                            id="form-title-en-input"
                            type="text"
                            value={formTitleEn}
                            onChange={(e) => setFormTitleEn(e.target.value)}
                            required
                            className="w-full bg-black border border-white/10 rounded-lg py-2 px-3 focus:outline-none focus:border-[#d4af37] text-xs font-light text-white"
                          />
                        </div>

                        {/* Title - Arabic */}
                        <div>
                          <label className="text-[10px] uppercase tracking-wider text-white/60 mb-1 block">{t.titleLabelAr}</label>
                          <input
                            id="form-title-ar-input"
                            type="text"
                            value={formTitleAr}
                            onChange={(e) => setFormTitleAr(e.target.value)}
                            required
                            className="w-full bg-black border border-white/10 rounded-lg py-2 px-3 focus:outline-none focus:border-[#d4af37] text-xs font-light text-white text-right"
                            dir="rtl"
                          />
                        </div>

                        {/* Description - English */}
                        <div>
                          <label className="text-[10px] uppercase tracking-wider text-white/60 mb-1 block">{t.descLabelEn}</label>
                          <textarea
                            id="form-desc-en-input"
                            value={formDescEn}
                            onChange={(e) => setFormDescEn(e.target.value)}
                            className="w-full bg-black border border-white/10 rounded-lg py-2 px-3 focus:outline-none focus:border-[#d4af37] text-xs font-light text-white h-16 resize-none"
                          />
                        </div>

                        {/* Description - Arabic */}
                        <div>
                          <label className="text-[10px] uppercase tracking-wider text-white/60 mb-1 block">{t.descLabelAr}</label>
                          <textarea
                            id="form-desc-ar-input"
                            value={formDescAr}
                            onChange={(e) => setFormDescAr(e.target.value)}
                            className="w-full bg-black border border-white/10 rounded-lg py-2 px-3 focus:outline-none focus:border-[#d4af37] text-xs font-light text-white text-right h-16 resize-none"
                            dir="rtl"
                          />
                        </div>

                        {/* Premium Integrated File Upload & URL configuration area */}
                        <div className="space-y-2 border-t border-b border-white/5 py-4 my-2">
                          <label className="text-[11px] uppercase tracking-wider text-[#d4af37] font-semibold flex items-center justify-between mb-1">
                            <span>{lang === 'ar' ? '📸 صورة المعرض (تحميل ملف أو رابط):' : '📸 Showroom Image (File Upload or Link):'}</span>
                            <span className="text-[9px] text-[#f5e3b5]/60 bg-[#d4af37]/15 px-2 py-0.5 rounded-full font-mono">
                              {formImageUrl.startsWith('data:') ? 'BASE64 LOCAL FILE' : formImageUrl ? 'EXTERNAL URL' : 'EMPTY'}
                            </span>
                          </label>

                          {/* Interactive Dropzone / Upload box */}
                          <div
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            className={`relative min-h-[160px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-5 text-center transition-all duration-300 overflow-hidden ${
                              isDragging
                                ? 'border-[#d4af37] bg-[#d4af37]/10 shadow-[0_0_20px_rgba(212,175,55,0.2)]'
                                : formImageUrl
                                  ? 'border-white/20 bg-black/60 hover:border-white/30'
                                  : 'border-white/10 bg-black/40 hover:border-white/20 hover:bg-black/60'
                            }`}
                          >
                            {formImageUrl ? (
                              /* Case A: Image selected/uploaded preview mode */
                              <div className="w-full flex flex-col items-center gap-3">
                                <div className="relative group/preview w-28 h-28 rounded-xl overflow-hidden border border-[#d4af37]/45 shadow-[0_0_15px_rgba(212,175,55,0.15)] bg-[#111]">
                                  <img
                                    src={formImageUrl}
                                    alt="Preview"
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover/preview:scale-105"
                                  />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/preview:opacity-100 transition-opacity flex items-center justify-center">
                                    <span className="text-[10px] text-white/90 bg-black/80 px-2 py-1 rounded-md border border-white/10 font-mono font-light uppercase">
                                      {lang === 'ar' ? 'عرض مسبق' : 'Live Preview'}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex flex-col items-center gap-1.5">
                                  <p className="text-[10px] text-green-400 font-medium flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" />
                                    {formImageUrl.startsWith('data:')
                                      ? (lang === 'ar' ? 'تم اختيار ملف الصورة المحلي بنجاح!' : 'Local image file uploaded successfully!')
                                      : (lang === 'ar' ? 'تم تحميل الصورة من الرابط بنجاح!' : 'Image loaded from custom URL successfully!')
                                    }
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => setFormImageUrl('')}
                                    className="px-3 py-1 bg-red-950/40 hover:bg-red-900/60 border border-red-500/30 text-red-400 hover:text-red-200 text-[10px] uppercase font-mono tracking-widest rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>{lang === 'ar' ? 'إزالة واستبدال ملف الصورة' : 'Remove & select another'}</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              /* Case B: Empty file uploader dropzone state */
                              <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer py-3">
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={handleFileChange}
                                  className="hidden"
                                />
                                <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/60 mb-3 group-hover:scale-110 transition-transform duration-300">
                                  <Upload className="w-5 h-5 text-[#d4af37]" />
                                </div>
                                <h5 className="font-sans text-xs font-semibold text-white/90 tracking-wide">
                                  {lang === 'ar' ? 'انقر لاختيار ملف صورة أو اسحبه هنا' : 'Click to select image file or drag here'}
                                </h5>
                                <p className="font-sans text-[10px] text-white/40 mt-1 max-w-xs leading-relaxed">
                                  {lang === 'ar'
                                    ? 'يدعم الملفات المحلية (PNG, JPG, WebP) حتى 12 ميجا بايت'
                                    : 'Supports local images (PNG, JPG, WebP) up to 12MB'
                                  }
                                </p>
                              </label>
                            )}
                          </div>

                          {/* Fallback Option: Or manual web link configuration input */}
                          <div className="space-y-1 pt-2">
                            <details className="outline-none group/details">
                              <summary className="text-[10px] font-mono tracking-wider text-white/50 hover:text-white/80 cursor-pointer list-none flex items-center gap-1 focus:outline-none transition-colors">
                                <span className="transition-transform group-open/details:rotate-90">▶</span>
                                <LinkIcon className="w-3 h-3 text-[#d4af37]/75" />
                                <span>{lang === 'ar' ? 'أو أدخل رابط ويب كصورة بديلة (اختياري)' : 'Or paste a web photo link alternatively (optional)'}</span>
                              </summary>
                              <div className="pt-2 animate-fade-in">
                                <input
                                  id="form-image-url-input"
                                  type="text"
                                  value={formImageUrl.startsWith('data:') ? '' : formImageUrl}
                                  onChange={(e) => setFormImageUrl(e.target.value)}
                                  placeholder="https://images.unsplash.com/..."
                                  className="w-full bg-black border border-white/10 rounded-lg py-2 px-3 focus:outline-none focus:border-[#d4af37] text-xs font-mono text-white/90 placeholder-white/20"
                                />
                                <p className="text-[9px] text-white/40 mt-1 leading-relaxed">
                                  {lang === 'ar'
                                    ? 'تلميح: إذا قمت بلصق رابط، فسيتم إهمال الصورة المرفقة واستخدام الرابط بدلاً منها.'
                                    : 'Hint: Pasting a direct external URL will override any uploaded local picture file.'
                                  }
                                </p>
                              </div>
                            </details>
                          </div>
                        </div>

                        {/* Video URL (Optional) */}
                        <div>
                          <label className="text-[10px] uppercase tracking-wider text-white/60 mb-1 block">{t.videoUrlLabel}</label>
                          <input
                            id="form-video-url-input"
                            type="text"
                            value={formVideoUrl}
                            onChange={(e) => setFormVideoUrl(e.target.value)}
                            placeholder="https://assets.mixkit.co/..."
                            className="w-full bg-black border border-white/10 rounded-lg py-2 px-3 focus:outline-none focus:border-[#d4af37] text-xs font-mono text-[#d4af37] placeholder-white/20"
                          />
                        </div>

                        {/* 📁 1. Select Section Category / تحديد قسم المجموعة الفخم */}
                        <div className="space-y-3 border-t border-white/5 pt-4">
                          <label className="text-xs uppercase tracking-wider text-[#d4af37] font-semibold flex items-center justify-between">
                            <span>{lang === 'ar' ? '📁 اختر القسم الرئيسي للمنتج (سهل جداً):' : '📁 Easy Category Selection:'}</span>
                            <span className="text-[9px] text-[#f5e3b5]/60 bg-[#d4af37]/15 px-2 py-0.5 rounded-full font-mono">
                              {formCategory.toUpperCase()}
                            </span>
                          </label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                            {[
                              { id: 'bags', en: 'Bags 👜', ar: 'الحقائب 👜' },
                              { id: 'footwear', en: 'Footwear 👠', ar: 'الأحذية 👠' },
                              { id: 'perfumes', en: 'Perfumes 🧪', ar: 'العطور 🧪' },
                              { id: 'fashion', en: 'Fashion 👗', ar: 'الأزياء 👗' },
                              { id: 'jewelry', en: 'Jewelry 💎', ar: 'المجوهرات 💎' },
                              { id: 'videos', en: 'Cinematic 🎥', ar: 'السينمائي 🎥' },
                            ].map((catItem) => {
                              const isSelected = formCategory === catItem.id;
                              return (
                                <button
                                  key={catItem.id}
                                  type="button"
                                  onClick={() => setFormCategory(catItem.id as PortfolioItem['category'])}
                                  className={`py-3 px-2 rounded-2xl border text-xs transition-all duration-300 text-center flex flex-col justify-center items-center gap-1.5 cursor-pointer transform hover:scale-[1.03] ${
                                    isSelected 
                                      ? 'border-[#d4af37] bg-gradient-to-br from-[#d4af37]/25 to-[#d4af37]/5 text-[#d4af37] shadow-[0_0_15px_rgba(212,175,55,0.25)] font-bold scale-[1.02]' 
                                      : 'border-white/10 bg-black/60 hover:border-white/30 text-white/70 hover:bg-black/80'
                                  }`}
                                >
                                  <span className="text-xs font-semibold">{lang === 'ar' ? catItem.ar : catItem.en}</span>
                                  <span className="text-[8px] font-mono opacity-50 uppercase tracking-widest">{catItem.id}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* 👥 2. Select Target Segment / اختيار الفئة المستهدفة داخل القسم */}
                        <div className="space-y-3 border-t border-white/5 pt-4">
                          <label className="text-xs uppercase tracking-wider text-[#d4af37] font-semibold flex items-center justify-between">
                            <span>{lang === 'ar' ? '👥 الفئة المستهدفة (اضغط للتبديل):' : '👥 Publishing Target Audience:'}</span>
                            <span className="text-[9px] text-[#f5e3b5]/60 block font-sans">
                              {lang === 'ar' ? 'يمكنك تفعيل أكثر من فئة' : 'Multi-select active'}
                            </span>
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                            {/* Men Button Segment */}
                            <button
                              type="button"
                              onClick={() => setSubMen(!subMen)}
                              className={`py-3.5 px-2 rounded-2xl border text-xs transition-all duration-300 flex flex-col items-center justify-center gap-1.5 cursor-pointer transform hover:scale-[1.03] ${
                                subMen 
                                  ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#d4af37] font-bold shadow-[0_0_15px_rgba(212,175,55,0.15)] scale-[1.02]' 
                                  : 'border-white/10 bg-black/50 hover:border-white/20 text-white/50 hover:bg-black/75'
                              }`}
                            >
                              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${subMen ? 'border-[#d4af37]' : 'border-white/20'}`}>
                                {subMen && <div className="w-2 h-2 rounded-full bg-[#d4af37]" />}
                              </div>
                              <span className="text-xs font-medium">{lang === 'ar' ? 'الرجال 👨' : 'Men 👨'}</span>
                            </button>

                            {/* Women Button Segment */}
                            <button
                              type="button"
                              onClick={() => setSubWomen(!subWomen)}
                              className={`py-3.5 px-2 rounded-2xl border text-xs transition-all duration-300 flex flex-col items-center justify-center gap-1.5 cursor-pointer transform hover:scale-[1.03] ${
                                subWomen 
                                  ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#d4af37] font-bold shadow-[0_0_15px_rgba(212,175,55,0.15)] scale-[1.02]' 
                                  : 'border-white/10 bg-black/50 hover:border-white/20 text-white/50 hover:bg-black/75'
                              }`}
                            >
                              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${subWomen ? 'border-[#d4af37]' : 'border-white/20'}`}>
                                {subWomen && <div className="w-2 h-2 rounded-full bg-[#d4af37]" />}
                              </div>
                              <span className="text-xs font-medium">{lang === 'ar' ? 'النساء 👩' : 'Women 👩'}</span>
                            </button>

                            {/* Kids Button Segment */}
                            <button
                              type="button"
                              onClick={() => setSubKids(!subKids)}
                              className={`py-3.5 px-2 rounded-2xl border text-xs transition-all duration-300 flex flex-col items-center justify-center gap-1.5 cursor-pointer transform hover:scale-[1.03] ${
                                subKids 
                                  ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#d4af37] font-bold shadow-[0_0_15px_rgba(212,175,55,0.15)] scale-[1.02]' 
                                  : 'border-white/10 bg-black/50 hover:border-white/20 text-white/50 hover:bg-black/75'
                              }`}
                            >
                              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${subKids ? 'border-[#d4af37]' : 'border-white/20'}`}>
                                {subKids && <div className="w-2 h-2 rounded-full bg-[#d4af37]" />}
                              </div>
                              <span className="text-xs font-medium">{lang === 'ar' ? 'الأطفال 👶' : 'Kids 👶'}</span>
                            </button>
                          </div>
                        </div>

                        {/* 🏷️ 3. Client details */}
                        <div className="grid grid-cols-2 gap-3 border-t border-white/5 pt-3">
                          <div>
                            <label className="text-[10px] uppercase tracking-wider text-white/50 mb-1 block">Client (EN)</label>
                            <input
                              id="form-client-en-input"
                              type="text"
                              value={formClientEn}
                              onChange={(e) => setFormClientEn(e.target.value)}
                              className="w-full bg-black border border-white/10 rounded-lg py-2 px-3 focus:outline-none focus:border-[#d4af37] text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] uppercase tracking-wider text-white/50 mb-1 block">تحديد الماركة بالعربي</label>
                            <input
                              id="form-client-ar-input"
                              type="text"
                              value={formClientAr}
                              onChange={(e) => setFormClientAr(e.target.value)}
                              className="w-full bg-black border border-white/10 rounded-lg py-2 px-3 focus:outline-none focus:border-[#d4af37] text-xs text-white text-right"
                              dir="rtl"
                            />
                          </div>
                        </div>

                        {/* Save & Cancel Buttons */}
                        <div className="flex gap-2 pt-3 border-t border-white/5">
                          <button
                            id="submit-product-form-btn"
                            type="submit"
                            disabled={isSaving}
                            className="flex-1 py-2 rounded-lg bg-[#d4af37] text-black hover:bg-[#ebd074] transition-all text-[10px] uppercase tracking-widest font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                          >
                            {isSaving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                            {isSaving ? (lang === 'ar' ? 'جاري المزامنة...' : 'Syncing...') : t.save}
                          </button>
                          <button
                            id="cancel-product-form-btn"
                            type="button"
                            onClick={cancelForm}
                            disabled={isSaving}
                            className="px-4 py-2 rounded-lg border border-white/10 hover:border-white transition-all text-[10px] uppercase tracking-widest font-light cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            {t.cancel}
                          </button>
                        </div>
                      </form>
                    </motion.div>
                  ) : (
                    /* 2. Standard Category Quotes Manager segment when no form is open */
                    <motion.div
                      key="quote-manager-panel"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="p-6 rounded-2xl border border-white/5 bg-[#0c0c0c]/80 space-y-4"
                    >
                      <div className="border-b border-white/5 pb-2">
                        <span className="font-sans text-[11px] uppercase tracking-widest text-[#d4af37] font-medium">
                          Manage Category Quotes
                        </span>
                        <p className="text-[9px] uppercase text-white/50 tracking-wider mt-1">
                          Refine luxurious statements written at collection headers
                        </p>
                      </div>

                      <div className="space-y-4">
                        {/* Selector of which category key quotes to modify */}
                        <div>
                          <label className="text-[10px] uppercase tracking-wider text-white/60 mb-1.5 block">Select target category quote</label>
                          <div className="grid grid-cols-3 gap-1">
                            {['bags', 'footwear', 'perfumes', 'fashion', 'jewelry', 'videos'].map((cKey) => (
                              <button
                                key={cKey}
                                id={`quote-category-tab-${cKey}`}
                                type="button"
                                onClick={() => handleSelectQuoteCategory(cKey as PortfolioItem['category'])}
                                className={`py-1.5 rounded text-[9px] uppercase tracking-widest leading-none border transition-all ${
                                  activeQuoteKey === cKey 
                                    ? 'border-[#d4af37] bg-[#d4af37]/5 text-[#d4af37]' 
                                    : 'border-white/5 hover:border-white/20 text-white/60'
                                }`}
                              >
                                {cKey}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Text fields for quotes */}
                        <form onSubmit={handleUpdateQuote} className="space-y-3">
                          <div>
                            <label className="text-[10px] uppercase tracking-wider text-white/50 mb-1 block">Quote (English)</label>
                            <input
                              id="quote-en-input"
                              type="text"
                              value={tempQuoteEn}
                              onChange={(e) => setTempQuoteEn(e.target.value)}
                              required
                              className="w-full bg-black border border-white/10 rounded-lg py-2 px-3 focus:outline-none focus:border-[#d4af37] text-xs font-light text-white"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] uppercase tracking-wider text-white/50 mb-1 block">Quote (Arabic)</label>
                            <input
                              id="quote-ar-input"
                              type="text"
                              value={tempQuoteAr}
                              onChange={(e) => setTempQuoteAr(e.target.value)}
                              required
                              className="w-full bg-black border border-white/10 rounded-lg py-2 px-3 focus:outline-none focus:border-[#d4af37] text-xs font-light text-white text-right"
                              dir="rtl"
                            />
                          </div>

                          <button
                            id="submit-quote-update-btn"
                            type="submit"
                            disabled={isSaving}
                            className="w-full py-2 rounded-lg bg-[#d4af37]/20 border border-[#d4af37]/50 hover:bg-[#d4af37] hover:text-black hover:border-[#d4af37] transition-all text-[10px] uppercase tracking-widest font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                          >
                            {isSaving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                            {isSaving ? (lang === 'ar' ? 'جاري التحديث...' : 'Updating...') : 'Update Quote Formulation'}
                          </button>
                        </form>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Info block to show metrics stats guidelines inside panel */}
                <div className="p-4 rounded-xl border border-white/5 bg-gradient-to-br from-[#0c0c0c] to-black text-[10px] space-y-2 leading-relaxed text-white/50 uppercase tracking-wider">
                  <div className="flex items-center gap-1.5 text-white/80 font-semibold mb-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>Control Panel Audit Trail</span>
                  </div>
                  <p>• Items created are pushed instantly to local dynamic repository</p>
                  <p>• Images must reference high quality direct https url links</p>
                  <p>• Recommended proportions: Bags (Square or 3:4), Jewelry (Close up 1200x1200px)</p>
                </div>

              </div>

              {/* Right Column: Collection Catalog List (span 7) */}
              <div className="lg:col-span-7 flex flex-col h-full overflow-hidden">
                <span className="text-[10px] uppercase tracking-widest text-[#d4af37] mb-3 font-semibold px-1 block">
                  Showroom Registry: {items.length} Assets Found
                </span>

                {/* Infinite-scroller list table */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-2 border border-white/5 bg-black/60 rounded-xl p-3 max-h-[70vh]">
                  {items.map((it) => (
                    <div
                      key={it.id}
                      className="p-3 bg-[#0e0e0e] border border-white/5 rounded-lg flex items-center justify-between gap-4 hover:border-[#d4af37]/30 transition-all duration-300"
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <img
                          src={it.imageUrl}
                          alt={it.titleEn}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 object-cover rounded-md bg-[#222]"
                        />
                        <div className="overflow-hidden">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[9px] uppercase tracking-widest px-1.5 py-0.5 bg-[#d4af37]/10 text-[#d4af37] font-semibold rounded leading-none">
                              {it.category}
                            </span>
                            <span className="text-[8px] font-mono text-white/40">
                              {it.subcategories.join(', ')}
                            </span>
                            {it.hidden && (
                              <span className="text-[8px] px-1.5 py-0.5 bg-red-950/60 border border-red-500/30 text-red-400 font-bold rounded leading-none">
                                {lang === 'ar' ? 'مخفي 👁️‍🗨️' : 'HIDDEN 👁️‍🗨️'}
                              </span>
                            )}
                          </div>
                          <h4 className="font-sans text-[11px] font-medium text-white truncate mt-1">
                            {lang === 'ar' ? it.titleAr : it.titleEn}
                          </h4>
                          <span className="text-[9px] text-[#f5e3b5]/60 block font-sans truncate">
                            Client: {lang === 'ar' ? it.clientAr : it.clientEn}
                          </span>
                        </div>
                      </div>

                      {/* Item edit/delete control cluster */}
                      <div className="flex items-center gap-1.5">
                        <button
                          id={`hide-item-${it.id}`}
                          onClick={() => handleToggleHideProduct(it.id)}
                          title={it.hidden ? (lang === 'ar' ? 'إظهار العنصر' : 'Show Asset') : (lang === 'ar' ? 'إخفاء العنصر' : 'Hide Asset')}
                          className={`p-2 rounded transition-all cursor-pointer focus:outline-none ${
                            it.hidden
                              ? 'bg-[#d4af37]/20 text-[#d4af37] hover:bg-[#d4af37]/35 border border-[#d4af37]/35'
                              : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white border border-transparent'
                          }`}
                        >
                          {it.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>

                        <button
                          id={`edit-item-${it.id}`}
                          onClick={() => startEdit(it)}
                          title={t.edit}
                          className="p-2 rounded bg-white/5 hover:bg-[#d4af37]/10 text-white hover:text-[#d4af37] transition-all cursor-pointer focus:outline-none"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                        <button
                          id={`delete-item-${it.id}`}
                          onClick={() => handleDeleteProduct(it.id)}
                          title={t.delete}
                          className="p-2 rounded bg-white/5 hover:bg-red-950/40 text-white/70 hover:text-red-400 transition-all cursor-pointer focus:outline-none"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

              </div>

            </div>

          </motion.div>
        )}

      </div>
    </div>
  );
}
