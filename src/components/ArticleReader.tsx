import { useEffect } from 'react';
import { ArrowRight, Clock, MessageCircle, Pencil, Phone } from 'lucide-react';
import {
  ArticleRecord,
  SiteSettings,
  buildPhoneHref,
  buildWhatsappUrl,
} from '../data/siteData';
import { trackContactClick } from '../lib/seo';
import { ResilientImage } from './ResilientImage';

interface ArticleReaderProps {
  article: ArticleRecord;
  relatedArticles: ArticleRecord[];
  settings: SiteSettings;
  isAdmin?: boolean;
  onBack: () => void;
  onReadArticle: (article: ArticleRecord) => void;
  onEditArticle?: (article: ArticleRecord) => void;
}

function renderSafeMarkdownBlocks(content: string) {
  const lines = content.split('\n');
  const blocks: Array<
    | { type: 'h2'; text: string }
    | { type: 'h3'; text: string }
    | { type: 'list'; items: string[] }
    | { type: 'p'; text: string }
  > = [];

  let currentList: string[] = [];

  const flushList = () => {
    if (currentList.length > 0) {
      blocks.push({ type: 'list', items: currentList });
      currentList = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }
    if (line.startsWith('### ')) {
      flushList();
      blocks.push({ type: 'h3', text: line.slice(4) });
    } else if (line.startsWith('## ')) {
      flushList();
      blocks.push({ type: 'h2', text: line.slice(3) });
    } else if (line.startsWith('# ')) {
      flushList();
      blocks.push({ type: 'h2', text: line.slice(2) });
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      currentList.push(line.slice(2));
    } else {
      flushList();
      blocks.push({ type: 'p', text: line });
    }
  }
  flushList();

  return blocks.map((block, index) => {
    if (block.type === 'h2') {
      return (
        <h2
          key={index}
          className="text-2xl font-bold text-[#0C2340] pt-4 leading-snug"
        >
          {block.text}
        </h2>
      );
    }
    if (block.type === 'h3') {
      return (
        <h3
          key={index}
          className="text-lg font-bold text-[#0C2340] pt-2 leading-snug"
        >
          {block.text}
        </h3>
      );
    }
    if (block.type === 'list') {
      return (
        <ul
          key={index}
          className="list-disc pr-6 space-y-2 text-base text-[#334155] leading-[1.9]"
        >
          {block.items.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      );
    }
    return (
      <p key={index} className="text-base text-[#334155] leading-[1.9]">
        {block.text}
      </p>
    );
  });
}

export function ArticleReader({
  article,
  relatedArticles,
  settings,
  isAdmin = false,
  onBack,
  onReadArticle,
  onEditArticle,
}: ArticleReaderProps) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [article.id]);

  const waHref = buildWhatsappUrl(
    settings.whatsappNumber,
    `السلام عليكم، قرأت مقال "${article.title}" وأرغب في الاستفسار عن خدماتكم في الدمام أو الخبر.`
  );
  const phoneHref = buildPhoneHref(settings.phoneDisplay);

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#0284C7] hover:text-[#0369A1] cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
          <span>العودة إلى المقالات والرئيسية</span>
        </button>

        {isAdmin && onEditArticle && (
          <button
            type="button"
            onClick={() => onEditArticle(article)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#0C2340] bg-white hover:border-[#0284C7] hover:text-[#0284C7] transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>تعديل المقال</span>
          </button>
        )}
      </div>

      <header className="space-y-4 mb-8">
        <p className="text-xs sm:text-sm text-[#64748B] flex flex-wrap items-center gap-2">
          <span>{article.category}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            {article.readTimeMinutes} دقائق قراءة
          </span>
          {article.createdAtLabel ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{article.createdAtLabel}</span>
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          <span>{article.authorName}</span>
        </p>

        <h1 className="text-3xl sm:text-4xl font-bold text-[#0C2340] leading-[1.3]">
          {article.title}
        </h1>

        <p className="text-lg text-[#475569] leading-[1.8]">
          {article.excerpt}
        </p>
      </header>

      {article.coverImage && (
        <div className="mb-10 rounded-2xl overflow-hidden bg-[#EEF4FA] h-64 sm:h-96">
          <ResilientImage
            src={article.coverImage}
            alt={article.coverImageAlt || article.title}
            fallbackTitle={article.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="space-y-4 pb-12 border-b border-[#E2E8F0]">
        {renderSafeMarkdownBlocks(article.content)}
      </div>

      {/* Contact Callout */}
      <div className="my-10 bg-[#0C2340] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <p className="text-xs text-white/75">{settings.coverageStatement}</p>
          <h2 className="text-xl font-bold">
            تحتاج تنفيذ هذه الخدمة في منزلك بالدمام أو الخبر؟
          </h2>
          <p className="text-sm text-white/80">
            تواصل معنا مباشرة وسنرد عليك خلال دقائق لتنسيق الموعد.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackContactClick('whatsapp', settings)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534] transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>واتساب</span>
          </a>
          <a
            href={phoneHref}
            onClick={() => trackContactClick('phone', settings)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] transition-colors whitespace-nowrap"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span dir="ltr" className="tabular-nums">
              {settings.phoneDisplay}
            </span>
          </a>
        </div>
      </div>

      {relatedArticles.length > 0 && (
        <section className="pt-4">
          <h2 className="text-xl font-bold text-[#0C2340] mb-5">
            مقالات ذات صلة
          </h2>
          <div className="grid sm:grid-cols-2 gap-5">
            {relatedArticles.slice(0, 2).map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => onReadArticle(rel)}
                className="text-right p-5 rounded-xl border border-[#E2E8F0] hover:border-[#0284C7] bg-white transition-colors cursor-pointer"
              >
                <p className="text-xs text-[#64748B] mb-1.5">
                  {rel.category} · {rel.readTimeMinutes} دقائق قراءة
                </p>
                <p className="font-bold text-[#0C2340] leading-snug">
                  {rel.title}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
