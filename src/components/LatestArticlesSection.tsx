import { ArrowLeft, Pencil } from 'lucide-react';
import { ArticleRecord } from '../data/siteData';
import { ResilientImage } from './ResilientImage';

interface LatestArticlesSectionProps {
  articles: ArticleRecord[];
  isAdmin?: boolean;
  onReadArticle: (article: ArticleRecord) => void;
  onEditArticle?: (article: ArticleRecord) => void;
}

export function LatestArticlesSection({
  articles,
  isAdmin = false,
  onReadArticle,
  onEditArticle,
}: LatestArticlesSectionProps) {
  const latest = articles.slice(0, 6);

  return (
    <section
      aria-labelledby="latest-articles-heading"
      className="bg-[#F6F9FC] border-t border-[#E2E8F0] py-14 sm:py-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2
            id="latest-articles-heading"
            className="text-2xl sm:text-3xl font-bold text-[#0C2340]"
          >
            أحدث المقالات
          </h2>
        </div>

        {latest.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center">
            <p className="text-sm text-[#64748B]">
              لا توجد مقالات منشورة حالياً.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {latest.map((article) => (
              <article
                key={article.id}
                onClick={() => onReadArticle(article)}
                className="group bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#0284C7] cursor-pointer"
              >
                <div>
                  {article.coverImage && (
                    <div className="w-full h-48 overflow-hidden bg-[#EEF4FA]">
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
                          ·{' '}
                          <span className="tabular-nums">
                            {article.createdAtLabel}
                          </span>
                        </>
                      ) : null}
                    </p>
                    <h3 className="text-lg font-bold text-[#0C2340] leading-snug group-hover:text-[#0284C7] transition-colors">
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
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
