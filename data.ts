export interface PortfolioItem {
  id: string;
  titleEn: string;
  titleAr: string;
  category: 'bags' | 'footwear' | 'perfumes' | 'fashion' | 'jewelry' | 'videos';
  subcategories: ('men' | 'women' | 'kids')[];
  imageUrl: string;
  videoUrl?: string; // Optional embedded video link or local placeholder video loop
  descriptionEn: string;
  descriptionAr: string;
  clientEn?: string;
  clientAr?: string;
  date: string;
  isFeatured: boolean;
  isLatest: boolean;
  isTopPick: boolean;
  views: number;
  hidden?: boolean;
}

export interface Quote {
  key: PortfolioItem['category'];
  quoteEn: string;
  quoteAr: string;
}

export type Language = 'en' | 'ar';
