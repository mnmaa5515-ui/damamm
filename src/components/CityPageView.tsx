import { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CITIES,
  CityServicePage,
  SiteSettings,
} from '../data/siteData';

interface CityPageViewProps {
  page: CityServicePage;
  siblingPages: CityServicePage[];
  settings: SiteSettings;
  onBackHome: () => void;
  onOpenCityPage: (page: CityServicePage) => void;
}

export function CityPageView({
  page,
  settings,
  onBackHome,
}: CityPageViewProps) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page.city, page.slug]);

  const cityInfo = CITIES[page.city];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 min-h-[55vh]">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#0284C7] hover:text-[#0369A1] mb-8 cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
        <span>العودة إلى الرئيسية</span>
      </button>

      <div className="space-y-3">
        <p className="text-sm font-medium text-[#0284C7]">
          {cityInfo.label} · {settings.coverageStatement}
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0C2340] leading-tight">
          {page.title}
        </h1>
      </div>
    </div>
  );
}
