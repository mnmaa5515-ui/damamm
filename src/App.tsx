import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  ChevronDown,
  Clock,
  Lock,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  ArticleRecord,
  CITY_PAGES,
  CityKey,
  CityServicePage,
  DEFAULT_SITE_SETTINGS,
  FAQS,
  HERO_IMAGE,
  SiteSettings,
  TESTIMONIALS,
  WORK_STEPS,
  buildPhoneHref,
  buildWhatsappUrl,
} from './data/siteData';
import { Header } from './components/Header';
import { ResilientImage } from './components/ResilientImage';
import { ArticlesSection } from './components/ArticlesSection';
import { ArticleReader } from './components/ArticleReader';
import { AdminDashboard } from './components/AdminDashboard';
import { OneTimeSignup } from './components/OneTimeSignup';
import { CityPageView } from './components/CityPageView';
import { auth } from './lib/firebase';
import {
  checkIsAdmin,
  fetchPublishedArticles,
  fetchSiteSettings,
} from './lib/repository';
import { applySiteSeoAndIntegrations, trackContactClick } from './lib/seo';

type ViewMode =
  | { type: 'home' }
  | { type: 'article'; slug: string }
  | { type: 'city'; city: CityKey; slug: string }
  | { type: 'admin' }
  | { type: 'create-account' };

function parseHashRoute(): ViewMode {
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash || '';
  if (
    path === '/account/create' ||
    hash === '#account/create' ||
    hash === '#account/create/' ||
    hash === '#/account/create' ||
    hash === '#/account/create/'
  ) {
    return { type: 'create-account' };
  }
  if (hash === '#admin' || hash.startsWith('#admin/')) {
    return { type: 'admin' };
  }
  if (hash.startsWith('#city/')) {
    const parts = hash.slice('#city/'.length).split('/');
    const city =
      parts[0] === 'dammam' || parts[0] === 'khobar' || parts[0] === 'qatif'
        ? parts[0]
        : null;
    const slug = parts[1];
    if (city && slug) {
      return { type: 'city', city, slug };
    }
  }
  if (hash.startsWith('#article/')) {
    const rawSlug = hash.slice('#article/'.length);
    try {
      return { type: 'article', slug: decodeURIComponent(rawSlug) };
    } catch {
      return { type: 'article', slug: rawSlug };
    }
  }
  return { type: 'home' };
}

export default function App() {
  const [route, setRoute] = useState<ViewMode>(parseHashRoute);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [articles, setArticles] = useState<ArticleRecord[]>([]);
  const [openFaqId, setOpenFaqId] = useState<string>(FAQS[0].id);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminTarget, setAdminTarget] = useState<{
    tab?: 'articles' | 'settings' | 'google' | 'admins';
    articleId?: string | null;
  }>({});

  const loadPublicData = useCallback(async () => {
    const [loadedSettings, loadedArticles] = await Promise.all([
      fetchSiteSettings(),
      fetchPublishedArticles(),
    ]);
    setSettings(loadedSettings);
    setArticles(loadedArticles);
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) {
        setIsAdmin(false);
        return;
      }
      const allowed = await checkIsAdmin(
        nextUser.uid,
        nextUser.email,
        nextUser.emailVerified
      );
      setIsAdmin(allowed);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const onRouteChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, []);

  const activeArticle = useMemo(() => {
    if (route.type !== 'article') return null;
    return (
      articles.find((a) => a.slug === route.slug || a.id === route.slug) ?? null
    );
  }, [route, articles]);

  const activeCityPage = useMemo(() => {
    if (route.type !== 'city') return null;
    return (
      CITY_PAGES.find((p) => p.city === route.city && p.slug === route.slug) ??
      null
    );
  }, [route]);

  // Apply dynamic SEO meta tags, favicon, JSON-LD, Search Console, GA4, and Google Ads
  useEffect(() => {
    applySiteSeoAndIntegrations(settings, activeArticle, activeCityPage);
  }, [settings, activeArticle, activeCityPage]);

  const navigateHome = () => {
    window.history.pushState(null, '', '/');
    setRoute({ type: 'home' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToArticle = (article: ArticleRecord) => {
    window.location.hash = `#article/${encodeURIComponent(article.slug)}`;
    setRoute({ type: 'article', slug: article.slug });
  };

  const navigateToAdmin = () => {
    setAdminTarget({});
    window.history.pushState(null, '', '/#admin');
    setRoute({ type: 'admin' });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const navigateToAdminWith = (
    tab: 'articles' | 'settings' | 'google' | 'admins',
    articleId?: string | null
  ) => {
    setAdminTarget({ tab, articleId: articleId ?? null });
    window.history.pushState(null, '', '/#admin');
    setRoute({ type: 'admin' });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenCityPage = (page: CityServicePage) => {
    window.location.hash = `#city/${page.city}/${page.slug}`;
    setRoute({ type: 'city', city: page.city, slug: page.slug });
  };

  const phoneHref = buildPhoneHref(settings.phoneDisplay);
  const quickWaUrl = buildWhatsappUrl(
    settings.whatsappNumber,
    'السلام عليكم، أرغب في الاستفسار عن خدمات التنظيف في الدمام أو الخبر.'
  );

  // One-time admin account creation route (/account/create/)
  if (route.type === 'create-account') {
    return (
      <OneTimeSignup
        onGoToAdmin={navigateToAdmin}
        onGoHome={navigateHome}
      />
    );
  }

  // Admin-only dashboard view
  if (route.type === 'admin') {
    return (
      <AdminDashboard
        settings={settings}
        initialTab={adminTarget.tab}
        initialEditArticleId={adminTarget.articleId}
        onBackToSite={navigateHome}
        onSettingsUpdated={(next) => setSettings(next)}
        onArticlesUpdated={() => void loadPublicData()}
        onOpenPublicArticle={navigateToArticle}
      />
    );
  }

  return (
    <div id="top" className="min-h-screen bg-white text-[#0C2340] pb-16 md:pb-0">
      <Header
        settings={settings}
        onNavigateHome={navigateHome}
        onSelectCityPage={handleOpenCityPage}
        onOpenAdmin={navigateToAdmin}
      />

      <main>
        {route.type === 'article' && activeArticle ? (
          <ArticleReader
            article={activeArticle}
            relatedArticles={articles.filter((a) => a.id !== activeArticle.id)}
            settings={settings}
            isAdmin={isAdmin}
            onBack={navigateHome}
            onReadArticle={navigateToArticle}
            onEditArticle={(article) =>
              navigateToAdminWith('articles', article.id)
            }
          />
        ) : route.type === 'city' && activeCityPage ? (
          <CityPageView
            page={activeCityPage}
            siblingPages={CITY_PAGES.filter(
              (p) =>
                p.city === activeCityPage.city && p.slug !== activeCityPage.slug
            )}
            settings={settings}
            articles={articles}
            isAdmin={isAdmin}
            onBackHome={navigateHome}
            onOpenCityPage={handleOpenCityPage}
            onReadArticle={navigateToArticle}
            onEditArticle={(article) =>
              navigateToAdminWith('articles', article.id)
            }
          />
        ) : (
          <>
            {/* 1. Hero Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-18">
              <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-center py-2">
                  <p className="text-sm font-medium text-[#0284C7] mb-4">
                    خدمات نظافة متكاملة · {settings.coverageStatement}
                  </p>
                  <h1 className="text-[clamp(2.15rem,4vw,3.35rem)] font-bold text-[#0C2340] leading-[1.2] tracking-tight">
                    شركة تنظيف بالدمام والخبر
                  </h1>
                  <p className="mt-5 text-base sm:text-lg text-[#475569] leading-[1.8] max-w-xl">
                    {settings.siteDescription}
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <a
                      href={quickWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackContactClick('whatsapp', settings)}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>تواصل عبر واتساب</span>
                    </a>
                    <a
                      href={phoneHref}
                      onClick={() => trackContactClick('phone', settings)}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg border border-[#CBD5E1] text-[#0C2340] text-sm font-medium hover:bg-[#F6F9FC] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Phone className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                      <span dir="ltr" className="tabular-nums">
                        {settings.phoneDisplay}
                      </span>
                    </a>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#475569]">
                    {articles.length > 0 && (
                      <>
                        <a
                          href="#articles"
                          className="font-medium text-[#0284C7] hover:text-[#0369A1] transition-colors"
                        >
                          تصفح المقالات الإرشادية
                        </a>
                        <span aria-hidden="true" className="text-[#CBD5E1]">
                          ·
                        </span>
                      </>
                    )}
                    <a
                      href="#faq"
                      className="font-medium text-[#0C2340] hover:text-[#0284C7] transition-colors"
                    >
                      الأسئلة الشائعة
                    </a>
                    {isAdmin && (
                      <>
                        <span aria-hidden="true" className="text-[#CBD5E1]">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => navigateToAdminWith('settings')}
                          className="inline-flex items-center gap-1.5 font-medium text-[#0284C7] hover:text-[#0369A1] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>تعديل وصف الرئيسية</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-7 flex items-center">
                  <div className="w-full overflow-hidden rounded-2xl bg-[#F6F9FC] shadow-sm border border-[#E2E8F0]">
                    <ResilientImage
                      src={HERO_IMAGE}
                      alt="شركة تنظيف بالخبر والدمام - خدمات تنظيف المنازل والمجالس والسجاد والأرضيات والمكاتب"
                      fallbackTitle={settings.brandName}
                      className="w-full h-auto block object-contain"
                    />
                  </div>
                </div>
              </div>

              {/* 4-Column Proof Strip */}
              <div className="mt-10 pt-8 border-t border-[#E2E8F0] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-[#0C2340] tabular-nums">
                    +1,850
                  </p>
                  <p className="text-sm text-[#475569] mt-1">
                    منزل وفيلا مخدومة سنوياً
                  </p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-[#0C2340]">
                    خلال ساعتين
                  </p>
                  <p className="text-sm text-[#475569] mt-1">
                    متوسط الوصول داخل الدمام والخبر
                  </p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-[#0C2340] tabular-nums">
                    100%
                  </p>
                  <p className="text-sm text-[#475569] mt-1">
                    ضمان إعادة المراجعة خلال 24 ساعة
                  </p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-[#0C2340]">
                    مدينتان فقط
                  </p>
                  <p className="text-sm text-[#475569] mt-1">
                    تركيز حصري على الدمام والخبر
                  </p>
                </div>
              </div>
            </section>

            {/* 2. Articles & SEO Blog Section (shown when published articles exist) */}
            {articles.length > 0 && (
              <div className="bg-[#F6F9FC] border-y border-[#E2E8F0]">
                <ArticlesSection
                  articles={articles}
                  isAdmin={isAdmin}
                  onReadArticle={navigateToArticle}
                  onEditArticle={(article) =>
                    navigateToAdminWith('articles', article.id)
                  }
                />
              </div>
            )}

            {/* 5. How We Work & Testimonials */}
            <section
              id="work"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-16"
            >
              <div>
                <div className="max-w-2xl mb-10">
                  <p className="text-xs font-medium text-[#0284C7] mb-2">
                    آلية العمل
                  </p>
                  <h2 className="text-3xl sm:text-4xl font-bold text-[#0C2340]">
                    أربع خطوات واضحة من التواصل حتى الاستلام
                  </h2>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
                  {WORK_STEPS.map((item) => (
                    <div
                      key={item.step}
                      className="pt-5 border-t border-[#CBD5E1] flex flex-col"
                    >
                      <span className="text-sm font-bold text-[#0284C7] tabular-nums mb-2">
                        {item.step}.
                      </span>
                      <h3 className="text-lg font-bold text-[#0C2340] mb-2">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#475569] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-12 border-t border-[#E2E8F0]">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                  <div className="max-w-2xl">
                    <p className="text-xs font-medium text-[#0284C7] mb-2">
                      آراء عملائنا في المنطقة
                    </p>
                    <h2 className="text-3xl font-bold text-[#0C2340]">
                      نتائج موثقة من منازل الدمام والخبر
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-[#475569]">
                    <ShieldCheck
                      className="w-4 h-4 text-[#0284C7]"
                      aria-hidden="true"
                    />
                    <span>ضمان جودة لمدة 24 ساعة بعد التسليم</span>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  {TESTIMONIALS.map((t) => (
                    <figure
                      key={t.id}
                      className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between gap-6"
                    >
                      <div>
                        <p className="text-xs text-[#64748B] mb-3">
                          {t.service} · {t.city}، حي {t.neighborhood}
                        </p>
                        <blockquote className="text-sm sm:text-base text-[#0C2340] leading-[1.8]">
                          «{t.quote}»
                        </blockquote>
                      </div>
                      <figcaption className="pt-4 border-t border-[#F1F5F9]">
                        <p className="text-sm font-bold text-[#0C2340]">
                          {t.name}
                        </p>
                        <p className="text-xs text-[#0284C7] mt-1">
                          {t.outcome}
                        </p>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            </section>

            {/* 6. FAQ Accordion */}
            <section
              id="faq"
              className="bg-[#F6F9FC] border-y border-[#E2E8F0] py-16 sm:py-20"
            >
              <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-2xl mx-auto mb-10">
                  <p className="text-xs font-medium text-[#0284C7] mb-2">
                    إجابات سريعة
                  </p>
                  <h2 className="text-3xl sm:text-4xl font-bold text-[#0C2340]">
                    الأسئلة الشائعة حول خدماتنا
                  </h2>
                </div>

                <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
                  {FAQS.map((faq) => {
                    const isOpen = openFaqId === faq.id;
                    return (
                      <div key={faq.id}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                          className="w-full px-6 py-5 text-right flex items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                        >
                          <span className="text-base font-bold text-[#0C2340]">
                            {faq.question}
                          </span>
                          <ChevronDown
                            className={`w-5 h-5 text-[#64748B] shrink-0 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 text-[#0284C7]' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        {isOpen && (
                          <div className="px-6 pb-5 text-sm sm:text-base text-[#475569] leading-[1.8]">
                            {faq.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 7. Direct Contact Section (Booking Form Removed) */}
            <section
              id="contact"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20"
            >
              <div className="bg-[#0C2340] text-white rounded-2xl p-8 sm:p-12 grid lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <p className="text-xs font-medium text-white/75">
                    التواصل المباشر · {settings.coverageStatement}
                  </p>
                  <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
                    جاهزون لخدمتكم في جميع أحياء الدمام والخبر
                  </h2>
                  <p className="text-base text-white/80 leading-relaxed max-w-xl">
                    تواصل معنا هاتفياً أو عبر الواتساب لتنسيق نوع الخدمة والحي
                    المناسب لك، ويرد عليك المشرف الميداني مباشرة خلال ساعات العمل.
                  </p>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm text-white/75">
                    <span className="inline-flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                      <span>{settings.workingHours}</span>
                    </span>
                    {settings.email && (
                      <span className="inline-flex items-center gap-2">
                        <Mail className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                        <span dir="ltr">{settings.email}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 flex flex-col gap-3">
                  <a
                    href={quickWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackContactClick('whatsapp', settings)}
                    className="w-full py-4 px-6 rounded-xl bg-[#15803D] text-white text-base font-medium hover:bg-[#166534] transition-colors inline-flex items-center justify-center gap-2.5"
                  >
                    <MessageCircle className="w-5 h-5" aria-hidden="true" />
                    <span>تواصل عبر واتساب الآن</span>
                  </a>
                  <a
                    href={phoneHref}
                    onClick={() => trackContactClick('phone', settings)}
                    className="w-full py-4 px-6 rounded-xl bg-white text-[#0C2340] text-base font-bold hover:bg-[#F1F5F9] transition-colors inline-flex items-center justify-center gap-2.5"
                  >
                    <Phone className="w-5 h-5 text-[#0284C7]" aria-hidden="true" />
                    <span dir="ltr" className="tabular-nums">
                      {settings.phoneDisplay}
                    </span>
                  </a>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-[#0C2340] text-white border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-12 gap-8 pb-10 border-b border-white/15">
            <div className="md:col-span-5 space-y-3">
              <p className="font-[family-name:var(--font-display)] text-xl font-bold">
                {settings.brandName}
              </p>
              <p className="text-sm text-white/75 leading-relaxed max-w-sm">
                {settings.siteDescription}
              </p>
            </div>

            <div className="md:col-span-4 space-y-2.5 text-sm">
              <p className="font-bold text-white mb-3">روابط سريعة</p>
              <ul className="space-y-2 text-white/75">
                {articles.length > 0 && (
                  <li>
                    <a
                      href="#articles"
                      onClick={() => route.type !== 'home' && navigateHome()}
                      className="hover:text-white transition-colors"
                    >
                      المقالات الإرشادية
                    </a>
                  </li>
                )}
                <li>
                  <a
                    href="#faq"
                    onClick={() => route.type !== 'home' && navigateHome()}
                    className="hover:text-white transition-colors"
                  >
                    الأسئلة الشائعة
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-sm">
              <p className="font-bold text-white mb-3">التواصل</p>
              <p className="text-white/75">
                هاتف:{' '}
                <a
                  href={phoneHref}
                  dir="ltr"
                  onClick={() => trackContactClick('phone', settings)}
                  className="hover:text-white tabular-nums inline-block"
                >
                  {settings.phoneDisplay}
                </a>
              </p>
              <p className="text-white/75">{settings.workingHours}</p>
              <p className="text-white/75">{settings.coverageStatement}</p>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/65">
            <p>
              © {new Date().getFullYear()} {settings.brandName}. جميع الحقوق محفوظة.
            </p>
            <button
              type="button"
              onClick={navigateToAdmin}
              className="inline-flex items-center gap-1.5 text-white/65 hover:text-white transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>لوحة المدير</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Compact Quick Action Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] px-3 flex items-center gap-2">
        <a
          href={phoneHref}
          onClick={() => trackContactClick('phone', settings)}
          className="flex-1 h-10 rounded-lg bg-[#0C2340] text-white text-sm font-medium inline-flex items-center justify-center gap-2"
        >
          <Phone className="w-4 h-4" aria-hidden="true" />
          <span>اتصال مباشر</span>
        </a>
        <a
          href={quickWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackContactClick('whatsapp', settings)}
          className="flex-1 h-10 rounded-lg bg-[#15803D] text-white text-sm font-medium inline-flex items-center justify-center gap-2"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span>واتساب</span>
        </a>
      </div>

    </div>
  );
}
