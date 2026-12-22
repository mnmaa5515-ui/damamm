import {
  ArticleRecord,
  CITY_PAGES,
  CityServicePage,
  SiteSettings,
} from '../data/siteData';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __loadedGtagIds?: Set<string>;
  }
}

const GA4_REGEX = /^G-[A-Z0-9]{6,14}$/;
const ADS_REGEX = /^AW-[0-9]{6,14}$/;
const VERIFICATION_REGEX = /^[a-zA-Z0-9_-]{4,120}$/;
const LABEL_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export function isSafeAssetUrl(url: string): boolean {
  if (!url) return true;
  if (url.length > 500) return false;
  return /^https:\/\/[^\s]+$/.test(url) || /^\/[^\s/][^\s]*$/.test(url);
}

export function isValidGa4Id(id: string): boolean {
  return id === '' || GA4_REGEX.test(id);
}

export function isValidGoogleAdsId(id: string): boolean {
  return id === '' || ADS_REGEX.test(id);
}

export function isValidVerificationCode(code: string): boolean {
  return code === '' || VERIFICATION_REGEX.test(code);
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!href) {
    if (el && rel === 'canonical') el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertJsonLd(id: string, payload: Record<string, unknown>) {
  let el = document.head.querySelector(`script[data-seo-id="${id}"]`);
  if (!el) {
    el = document.createElement('script');
    el.setAttribute('type', 'application/ld+json');
    el.setAttribute('data-seo-id', id);
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(payload);
}

function ensureGtag(tagId: string) {
  if (!GA4_REGEX.test(tagId) && !ADS_REGEX.test(tagId)) return;
  if (!window.__loadedGtagIds) window.__loadedGtagIds = new Set();
  if (window.__loadedGtagIds.has(tagId)) return;

  if (!window.dataLayer) window.dataLayer = [];
  if (!window.gtag) {
    window.gtag = function (...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
  }

  const existingScript = document.head.querySelector(
    'script[data-google-tag="true"]'
  );
  if (!existingScript) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tagId)}`;
    script.setAttribute('data-google-tag', 'true');
    document.head.appendChild(script);
  }

  window.gtag('config', tagId);
  window.__loadedGtagIds.add(tagId);
}

export function applySiteSeoAndIntegrations(
  settings: SiteSettings,
  activeArticle: ArticleRecord | null,
  activeCityPage: CityServicePage | null = null
) {
  const origin = window.location.origin;
  const baseUrl = `${origin}${window.location.pathname}`;

  const title = activeArticle
    ? (activeArticle.metaTitle || `${activeArticle.title} | ${settings.brandName}`).slice(0, 120)
    : activeCityPage
      ? `${activeCityPage.seoTitle} | ${settings.brandName}`.slice(0, 120)
      : settings.seoTitle || settings.brandName;

  const description = activeArticle
    ? (activeArticle.metaDescription || activeArticle.excerpt).slice(0, 260)
    : activeCityPage
      ? activeCityPage.seoDescription.slice(0, 260)
      : settings.seoDescription || settings.siteDescription;

  const imageUrl =
    activeArticle?.coverImage || activeCityPage?.image || settings.ogImageUrl;
  const absoluteImage = imageUrl
    ? imageUrl.startsWith('https://')
      ? imageUrl
      : `${origin}${imageUrl}`
    : '';

  const canonical = activeArticle
    ? activeArticle.canonicalUrl || `${baseUrl}#article/${encodeURIComponent(activeArticle.slug)}`
    : activeCityPage
      ? `${baseUrl}#city/${activeCityPage.city}/${activeCityPage.slug}`
      : baseUrl;

  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta('property', 'og:type', activeArticle ? 'article' : 'website');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:site_name', settings.brandName);
  upsertMeta('property', 'og:url', canonical);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);

  if (absoluteImage && isSafeAssetUrl(imageUrl)) {
    upsertMeta('property', 'og:image', absoluteImage);
    upsertMeta('name', 'twitter:image', absoluteImage);
  }

  if (isSafeAssetUrl(settings.faviconUrl) && settings.faviconUrl) {
    upsertLink('icon', settings.faviconUrl);
    upsertLink('apple-touch-icon', settings.faviconUrl);
  }

  upsertLink('canonical', canonical);

  // Google Search Console verification tag
  if (
    settings.googleSiteVerification &&
    VERIFICATION_REGEX.test(settings.googleSiteVerification)
  ) {
    upsertMeta('name', 'google-site-verification', settings.googleSiteVerification);
  } else {
    upsertMeta('name', 'google-site-verification', '');
  }

  // Google Analytics 4 & Google Ads
  if (settings.ga4MeasurementId && GA4_REGEX.test(settings.ga4MeasurementId)) {
    ensureGtag(settings.ga4MeasurementId);
  }
  if (settings.googleAdsId && ADS_REGEX.test(settings.googleAdsId)) {
    ensureGtag(settings.googleAdsId);
  }

  // Structured Data JSON-LD
  if (activeArticle) {
    upsertJsonLd('active-article', {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: activeArticle.title,
      description,
      author: {
        '@type': 'Person',
        name: activeArticle.authorName,
      },
      publisher: {
        '@type': 'Organization',
        name: settings.brandName,
      },
      mainEntityOfPage: canonical,
      ...(absoluteImage ? { image: [absoluteImage] } : {}),
    });
  } else {
    const existingArticleLd = document.head.querySelector(
      'script[data-seo-id="active-article"]'
    );
    if (existingArticleLd) existingArticleLd.remove();
  }

  upsertJsonLd('local-business', {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: settings.brandName,
    description: settings.siteDescription,
    telephone: `+${settings.whatsappNumber}`,
    areaServed: [
      { '@type': 'City', name: 'الدمام' },
      { '@type': 'City', name: 'الخبر' },
      { '@type': 'City', name: 'القطيف' },
    ],
    url: baseUrl,
    ...(absoluteImage ? { image: absoluteImage } : {}),
  });
}

export function trackContactClick(
  channel: 'phone' | 'whatsapp',
  settings: SiteSettings
) {
  if (!window.gtag) return;

  window.gtag('event', 'contact_click', {
    event_category: 'engagement',
    event_label: channel,
  });

  if (
    settings.googleAdsId &&
    ADS_REGEX.test(settings.googleAdsId) &&
    settings.googleAdsConversionLabel &&
    LABEL_REGEX.test(settings.googleAdsConversionLabel)
  ) {
    window.gtag('event', 'conversion', {
      send_to: `${settings.googleAdsId}/${settings.googleAdsConversionLabel}`,
    });
  }
}

export function generateSitemapXml(
  baseUrl: string,
  articles: ArticleRecord[]
): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const published = articles.filter((a) => a.status === 'published');
  const today = new Date().toISOString().split('T')[0];

  const entries = [
    `  <url>\n    <loc>${cleanBase}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    ...CITY_PAGES.map(
      (p) =>
        `  <url>\n    <loc>${cleanBase}/#city/${p.city}/${p.slug}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`
    ),
    ...published.map(
      (a) =>
        `  <url>\n    <loc>${cleanBase}/#article/${encodeURIComponent(a.slug)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`
    ),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>`;
}

export function generateRobotsTxt(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return `User-agent: *\nAllow: /\nSitemap: ${cleanBase}/sitemap.xml\n`;
}

export function evaluateArticleSeo(article: {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  coverImageAlt: string;
}) {
  const effectiveTitle = (article.metaTitle || article.title).trim();
  const effectiveDesc = (article.metaDescription || article.excerpt).trim();
  const kw = article.focusKeyword.trim();

  const checks = [
    {
      label: 'عنوان SEO بين 30 و 65 حرفاً',
      passed: effectiveTitle.length >= 30 && effectiveTitle.length <= 65,
      detail: `${effectiveTitle.length} حرفاً`,
    },
    {
      label: 'وصف الميتا بين 110 و 165 حرفاً',
      passed: effectiveDesc.length >= 110 && effectiveDesc.length <= 165,
      detail: `${effectiveDesc.length} حرفاً`,
    },
    {
      label: 'الرابط المختصر (Slug) جاهز وخالٍ من المسافات',
      passed: article.slug.trim().length >= 3 && !/\s/.test(article.slug),
      detail: article.slug || 'غير محدد',
    },
    {
      label: 'الكلمة المفتاحية موجودة في العنوان',
      passed: Boolean(kw) && effectiveTitle.includes(kw),
      detail: kw ? (effectiveTitle.includes(kw) ? 'موجودة' : 'غير موجودة') : 'أدخل كلمة مفتاحية',
    },
    {
      label: 'الكلمة المفتاحية موجودة في وصف الميتا أو المحتوى',
      passed:
        Boolean(kw) &&
        (effectiveDesc.includes(kw) || article.content.includes(kw)),
      detail: kw ? 'تم التحقق' : 'أدخل كلمة مفتاحية',
    },
    {
      label: 'نص بديل (Alt) لصورة المقال',
      passed: article.coverImageAlt.trim().length >= 5,
      detail: article.coverImageAlt.trim().length >= 5 ? 'مكتمل' : 'مطلوب لتحسين الصور',
    },
    {
      label: 'طول المحتوى مناسب للقراءة والأرشفة (+300 حرف)',
      passed: article.content.trim().length >= 300,
      detail: `${article.content.trim().length} حرفاً`,
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  return { checks, passedCount, total: checks.length };
}
