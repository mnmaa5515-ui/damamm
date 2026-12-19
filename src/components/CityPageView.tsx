import { useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import {
  CITIES,
  CityServicePage,
  SiteSettings,
  buildPhoneHref,
  buildWhatsappUrl,
} from '../data/siteData';
import { trackContactClick } from '../lib/seo';
import { ResilientImage } from './ResilientImage';

interface CityPageViewProps {
  page: CityServicePage;
  siblingPages: CityServicePage[];
  settings: SiteSettings;
  onBackHome: () => void;
  onOpenCityPage: (page: CityServicePage) => void;
}

export function CityPageView({
  page,
  siblingPages,
  settings,
  onBackHome,
  onOpenCityPage,
}: CityPageViewProps) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page.city, page.slug]);

  const cityInfo = CITIES[page.city];
  const phoneHref = buildPhoneHref(settings.phoneDisplay);
  const waHref = buildWhatsappUrl(
    settings.whatsappNumber,
    `السلام عليكم، أرغب في الاستفسار عن خدمة "${page.title}".`
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-14">
      <div>
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#0284C7] hover:text-[#0369A1] mb-6 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
          <span>العودة إلى الرئيسية</span>
        </button>

        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <p className="text-sm font-medium text-[#0284C7]">
              خدمات {cityInfo.label} · {settings.coverageStatement}
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-[#0C2340] leading-[1.25]">
              {page.title}
            </h1>
            <p className="text-base sm:text-lg text-[#475569] leading-[1.85]">
              {page.intro}
            </p>
            <div className="flex items-center gap-2 text-sm text-[#475569]">
              <Clock className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
              <span>مدة التنفيذ التقريبية: {page.duration}</span>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackContactClick('whatsapp', settings)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>تواصل عبر واتساب</span>
              </a>
              <a
                href={phoneHref}
                onClick={() => trackContactClick('phone', settings)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg border border-[#CBD5E1] text-[#0C2340] text-sm font-medium hover:bg-[#F6F9FC] transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                <span dir="ltr" className="tabular-nums">
                  {settings.phoneDisplay}
                </span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-72 sm:h-96 lg:h-full lg:min-h-[380px] rounded-2xl overflow-hidden bg-[#EEF4FA]">
              <ResilientImage
                src={page.image}
                alt={page.imageAlt}
                fallbackTitle={page.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Highlights & Details */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-[#F6F9FC] border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-5">
          <h2 className="text-xl font-bold text-[#0C2340]">
            ماذا تشمل خدمة {page.navLabel}؟
          </h2>
          <ul className="space-y-3">
            {page.highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-3 text-sm sm:text-base text-[#334155]"
              >
                <Check
                  className="w-5 h-5 text-[#0284C7] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {page.sections.map((section) => (
            <div
              key={section.heading}
              className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-2"
            >
              <h2 className="text-lg font-bold text-[#0C2340]">
                {section.heading}
              </h2>
              <p className="text-sm text-[#475569] leading-[1.85]">
                {section.body}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Neighborhoods in this city */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2 font-bold text-[#0C2340]">
            <MapPin className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
            <span>أحياء {cityInfo.label} المخدومة</span>
          </div>
          <span className="text-xs text-[#64748B]">
            انقر على حيّك للتواصل عبر واتساب
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {cityInfo.neighborhoods.map((area) => (
            <a
              key={area}
              href={buildWhatsappUrl(
                settings.whatsappNumber,
                `السلام عليكم، أرغب في الاستفسار عن "${page.title}" في حي ${area}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackContactClick('whatsapp', settings)}
              className="text-right py-2.5 px-3 rounded-lg border border-[#E2E8F0] text-sm text-[#0C2340] hover:border-[#0284C7] hover:bg-[#F0F9FF] transition-colors truncate"
            >
              حي {area}
            </a>
          ))}
        </div>
      </section>

      {/* Sibling pages in the same city */}
      {siblingPages.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-[#0C2340] mb-5">
            خدمات أخرى في {cityInfo.label}
          </h2>
          <div className="grid sm:grid-cols-3 gap-5">
            {siblingPages.map((other) => (
              <button
                key={other.slug}
                type="button"
                onClick={() => onOpenCityPage(other)}
                className="text-right p-5 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#0284C7] transition-colors flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div>
                  <p className="text-xs text-[#64748B] mb-1.5">
                    {cityInfo.label} · {other.duration}
                  </p>
                  <p className="font-bold text-[#0C2340]">{other.navLabel}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-[#0284C7]">
                  <span>عرض الصفحة</span>
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
