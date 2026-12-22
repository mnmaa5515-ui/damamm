import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Lock, Menu, X } from 'lucide-react';
import {
  CITY_PAGES,
  CityKey,
  CityServicePage,
  SITE_LOGO,
  SiteSettings,
  buildWhatsappUrl,
} from '../data/siteData';
import { trackContactClick } from '../lib/seo';

interface HeaderProps {
  settings: SiteSettings;
  onNavigateHome: () => void;
  onSelectCityPage: (page: CityServicePage) => void;
  onOpenAdmin: () => void;
}

const DAMMAM_PAGES = CITY_PAGES.filter((p) => p.city === 'dammam');
const KHOBAR_PAGES = CITY_PAGES.filter((p) => p.city === 'khobar');
const QATIF_PAGES = CITY_PAGES.filter((p) => p.city === 'qatif');

export function Header({
  settings,
  onNavigateHome,
  onSelectCityPage,
  onOpenAdmin,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<CityKey | null>(null);
  const [mobileExpandedCity, setMobileExpandedCity] = useState<CityKey | null>(
    null
  );
  const navRef = useRef<HTMLElement>(null);

  const waHref = buildWhatsappUrl(
    settings.whatsappNumber,
    'السلام عليكم، أرغب في الاستفسار عن خدمات التنظيف في الدمام أو الخبر.'
  );

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenDropdown(null);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleSectionClick = (sectionId: string) => {
    setMobileOpen(false);
    setOpenDropdown(null);
    if (
      window.location.hash.startsWith('#article/') ||
      window.location.hash.startsWith('#city/') ||
      window.location.hash === '#admin'
    ) {
      onNavigateHome();
      window.setTimeout(() => {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  const handleOpenPage = (page: CityServicePage) => {
    setOpenDropdown(null);
    setMobileOpen(false);
    setMobileExpandedCity(null);
    onSelectCityPage(page);
  };

  const renderDesktopDropdown = (
    cityKey: CityKey,
    label: string,
    pages: CityServicePage[]
  ) => {
    const isOpen = openDropdown === cityKey;
    return (
      <div
        className="relative"
        onMouseEnter={() => setOpenDropdown(cityKey)}
        onMouseLeave={() => setOpenDropdown((curr) => (curr === cityKey ? null : curr))}
      >
        <button
          type="button"
          aria-expanded={isOpen}
          aria-haspopup="menu"
          onClick={() => setOpenDropdown((curr) => (curr === cityKey ? null : cityKey))}
          className={`inline-flex items-center gap-1 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isOpen ? 'text-[#0284C7]' : 'text-[#475569] hover:text-[#0C2340]'
          }`}
        >
          <span>{label}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-150 ${
              isOpen ? 'rotate-180 text-[#0284C7]' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {isOpen && (
          <div
            role="menu"
            className="absolute top-full right-0 pt-2 w-60 z-50"
          >
            <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-lg py-2">
              {pages.map((page) => (
                <button
                  key={page.slug}
                  type="button"
                  role="menuitem"
                  onClick={() => handleOpenPage(page)}
                  className="w-full text-right px-4 py-2.5 text-sm text-[#0C2340] hover:bg-[#F0F9FF] hover:text-[#0284C7] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {page.navLabel}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-6">
        <a
          href="#top"
          aria-label={settings.brandName}
          onClick={(e) => {
            e.preventDefault();
            setOpenDropdown(null);
            onNavigateHome();
          }}
          className="inline-flex items-center shrink-0 hover:opacity-90 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]/30 rounded-lg"
        >
          <img
            src={SITE_LOGO}
            alt={settings.brandName}
            className="h-14 sm:h-16 w-auto max-w-[190px] sm:max-w-[220px] object-contain block mix-blend-multiply"
          />
        </a>

        <nav
          ref={navRef}
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]"
        >
          {renderDesktopDropdown('dammam', 'الدمام', DAMMAM_PAGES)}
          {renderDesktopDropdown('khobar', 'الخبر', KHOBAR_PAGES)}
          {renderDesktopDropdown('qatif', 'القطيف', QATIF_PAGES)}

          <a
            href="#contact"
            onClick={() => handleSectionClick('contact')}
            className="hover:text-[#0C2340] hover:underline underline-offset-8 decoration-[#0284C7] decoration-2 transition-colors whitespace-nowrap shrink-0"
          >
            تواصل معنا
          </a>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setOpenDropdown(null);
              onOpenAdmin();
            }}
            className="hidden sm:inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#0C2340] border border-[#CBD5E1] rounded-lg hover:bg-[#F6F9FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
            <span>لوحة الأدمن</span>
          </button>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackContactClick('whatsapp', settings)}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-[#15803D] rounded-lg hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
          >
            واتساب مباشر
          </a>

          <button
            type="button"
            aria-label={mobileOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#0C2340] hover:bg-[#F6F9FC] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 max-h-[80vh] overflow-y-auto">
          <nav aria-label="قائمة الجوال" className="flex flex-col gap-1">
            {/* Mobile Dammam Accordion */}
            <div className="border-b border-[#F1F5F9]">
              <button
                type="button"
                aria-expanded={mobileExpandedCity === 'dammam'}
                onClick={() =>
                  setMobileExpandedCity((curr) =>
                    curr === 'dammam' ? null : 'dammam'
                  )
                }
                className="w-full py-3 px-2 text-base font-medium text-[#0C2340] flex items-center justify-between cursor-pointer"
              >
                <span>الدمام</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#64748B] transition-transform duration-150 ${
                    mobileExpandedCity === 'dammam' ? 'rotate-180 text-[#0284C7]' : ''
                  }`}
                />
              </button>
              {mobileExpandedCity === 'dammam' && (
                <div className="pb-2 pr-4 flex flex-col gap-1">
                  {DAMMAM_PAGES.map((page) => (
                    <button
                      key={page.slug}
                      type="button"
                      onClick={() => handleOpenPage(page)}
                      className="text-right py-2.5 px-3 text-sm text-[#475569] hover:text-[#0284C7] rounded-lg hover:bg-[#F0F9FF] cursor-pointer"
                    >
                      {page.navLabel}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Mobile Khobar Accordion */}
            <div className="border-b border-[#F1F5F9]">
              <button
                type="button"
                aria-expanded={mobileExpandedCity === 'khobar'}
                onClick={() =>
                  setMobileExpandedCity((curr) =>
                    curr === 'khobar' ? null : 'khobar'
                  )
                }
                className="w-full py-3 px-2 text-base font-medium text-[#0C2340] flex items-center justify-between cursor-pointer"
              >
                <span>الخبر</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#64748B] transition-transform duration-150 ${
                    mobileExpandedCity === 'khobar' ? 'rotate-180 text-[#0284C7]' : ''
                  }`}
                />
              </button>
              {mobileExpandedCity === 'khobar' && (
                <div className="pb-2 pr-4 flex flex-col gap-1">
                  {KHOBAR_PAGES.map((page) => (
                    <button
                      key={page.slug}
                      type="button"
                      onClick={() => handleOpenPage(page)}
                      className="text-right py-2.5 px-3 text-sm text-[#475569] hover:text-[#0284C7] rounded-lg hover:bg-[#F0F9FF] cursor-pointer"
                    >
                      {page.navLabel}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Mobile Qatif Accordion */}
            <div className="border-b border-[#F1F5F9]">
              <button
                type="button"
                aria-expanded={mobileExpandedCity === 'qatif'}
                onClick={() =>
                  setMobileExpandedCity((curr) =>
                    curr === 'qatif' ? null : 'qatif'
                  )
                }
                className="w-full py-3 px-2 text-base font-medium text-[#0C2340] flex items-center justify-between cursor-pointer"
              >
                <span>القطيف</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#64748B] transition-transform duration-150 ${
                    mobileExpandedCity === 'qatif' ? 'rotate-180 text-[#0284C7]' : ''
                  }`}
                />
              </button>
              {mobileExpandedCity === 'qatif' && (
                <div className="pb-2 pr-4 flex flex-col gap-1">
                  {QATIF_PAGES.map((page) => (
                    <button
                      key={page.slug}
                      type="button"
                      onClick={() => handleOpenPage(page)}
                      className="text-right py-2.5 px-3 text-sm text-[#475569] hover:text-[#0284C7] rounded-lg hover:bg-[#F0F9FF] cursor-pointer"
                    >
                      {page.navLabel}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <a
              href="#contact"
              onClick={() => handleSectionClick('contact')}
              className="py-3 px-2 text-base font-medium text-[#0C2340]"
            >
              تواصل معنا
            </a>

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAdmin();
              }}
              className="mt-3 w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium text-[#0C2340] border border-[#CBD5E1] rounded-lg hover:bg-[#F6F9FC] transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
              <span>دخول لوحة الأدمن</span>
            </button>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setMobileOpen(false);
                trackContactClick('whatsapp', settings);
              }}
              className="mt-2 w-full text-center py-3 px-4 text-sm font-medium text-white bg-[#15803D] rounded-lg hover:bg-[#166534] transition-colors"
            >
              تواصل عبر واتساب
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
