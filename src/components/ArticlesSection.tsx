import { useMemo, useState } from 'react';
import { ArrowLeft, Pencil, Search } from 'lucide-react';
import { ARTICLE_CATEGORIES, ArticleRecord } from '../data/siteData';
import { ResilientImage } from './ResilientImage';

interface ArticlesSectionProps {
  articles: ArticleRecord[];
  isAdmin?: boolean;
  onReadArticle: (article: ArticleRecord) => void;
  onEditArticle?: (article: ArticleRecord) => void;
}

export function ArticlesSection({
  articles,
  isAdmin = false,
  onReadArticle,
  onEditArticle,
}: ArticlesSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const availableCategories = useMemo(() => {
    const set = new Set<string>(ARTICLE_CATEGORIES);
    articles.forEach((a) => {
      if (a.category) set.add(a.category);
    });
    return ['الكل', ...Array.from(set)];
  }, [articles]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      const catMatch =
        selectedCategory === 'الكل' || a.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.focusKeyword.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [articles, selectedCategory, searchQuery]);

  return (
    <section
      id="articles"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#0284C7] mb-2">
            المدونة والمقالات الإرشادية
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0C2340] leading-tight">
            مقالات ونصائح العناية بالمنزل في الدمام والخبر
          </h2>
          <p className="mt-3 text-base text-[#475569] leading-relaxed">
            أدلة عملية مهيأة لمحركات البحث تساعدك في الحفاظ على نظافة الفلل
            والمجالس والخزانات والمجاري طوال العام.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search
            className="w-4 h-4 text-[#64748B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث في المقالات..."
            aria-label="ابحث في المقالات"
            className="w-full h-11 pr-10 pl-4 text-sm rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340] hover:border-[#94A3B8] transition-colors"
          />
        </div>
      </div>

      <div
        role="tablist"
        aria-label="تصنيف المقالات"
        className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg overflow-x-auto max-w-full mb-8 w-fit"
      >
        {availableCategories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-[#0C2340] shadow-xs'
                  : 'text-[#475569] hover:text-[#0C2340]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#F6F9FC] border border-[#E2E8F0] rounded-xl p-10 text-center">
          <p className="text-base font-bold text-[#0C2340]">
            لا توجد مقالات مطابقة للبحث
          </p>
          <p className="text-sm text-[#64748B] mt-2">
            جرب اختيار تصنيف مختلف أو مسح كلمة البحث.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((article, idx) => {
            const isLead = idx === 0 && selectedCategory === 'الكل' && !searchQuery;
            return (
              <article
                key={article.id}
                onClick={() => onReadArticle(article)}
                className={`group bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#0284C7] cursor-pointer ${
                  isLead ? 'md:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <div>
                  {article.coverImage && (
                    <div
                      className={`w-full overflow-hidden bg-[#EEF4FA] ${
                        isLead ? 'h-60 sm:h-72' : 'h-48'
                      }`}
                    >
                      <ResilientImage
                        src={article.coverImage}
                        alt={article.coverImageAlt || article.title}
                        fallbackTitle={article.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                  )}

                  <div className="p-6">
                    <p className="text-xs text-[#64748B] mb-2">
                      {article.category} ·{' '}
                      <span className="tabular-nums">
                        {article.readTimeMinutes} دقائق قراءة
                      </span>
                      {article.createdAtLabel ? (
                        <>
                          {' '}
                          · <span className="tabular-nums">{article.createdAtLabel}</span>
                        </>
                      ) : null}
                    </p>
                    <h3
                      className={`font-bold text-[#0C2340] leading-snug group-hover:text-[#0284C7] transition-colors ${
                        isLead ? 'text-xl sm:text-2xl' : 'text-lg'
                      }`}
                    >
                      {article.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-[#475569] leading-relaxed line-clamp-3">
                      {article.excerpt}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-3 text-sm">
                  <span className="text-[#64748B] text-xs truncate">
                    {article.authorName}
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    {isAdmin && onEditArticle && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditArticle(article);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#0C2340] hover:border-[#0284C7] hover:text-[#0284C7] bg-white transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" aria-hidden="true" />
                        <span>تعديل</span>
                      </button>
                    )}
                    <span className="font-medium text-[#0284C7] inline-flex items-center gap-1 whitespace-nowrap">
                      <span>اقرأ المقال</span>
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
