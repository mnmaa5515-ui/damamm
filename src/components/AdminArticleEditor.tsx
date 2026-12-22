import { FormEvent, useMemo, useState } from 'react';
import { ArrowRight, Check, Circle, Save } from 'lucide-react';
import {
  ArticleRecord,
  CITY_PAGES,
  PRESET_IMAGES,
  SiteSettings,
} from '../data/siteData';
import { evaluateArticleSeo, isSafeAssetUrl } from '../lib/seo';
import { sanitizeSlug } from '../lib/repository';

const DAMMAM_CATEGORY_LABELS = CITY_PAGES.filter((p) => p.city === 'dammam').map(
  (p) => p.navLabel
);
const KHOBAR_CATEGORY_LABELS = CITY_PAGES.filter((p) => p.city === 'khobar').map(
  (p) => p.navLabel
);
const QATIF_CATEGORY_LABELS = CITY_PAGES.filter((p) => p.city === 'qatif').map(
  (p) => p.navLabel
);
const ALL_KNOWN_CATEGORIES = new Set<string>([
  ...DAMMAM_CATEGORY_LABELS,
  ...KHOBAR_CATEGORY_LABELS,
  ...QATIF_CATEGORY_LABELS,
]);

export interface ArticleFormData {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  authorName: string;
  coverImage: string;
  coverImageAlt: string;
  readTimeMinutes: number;
  status: 'published' | 'draft';
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  canonicalUrl: string;
  authorId: string;
}

interface AdminArticleEditorProps {
  initial: ArticleFormData;
  isNew: boolean;
  settings: SiteSettings;
  saving: boolean;
  onCancel: () => void;
  onSave: (data: ArticleFormData) => Promise<void>;
}

export function AdminArticleEditor({
  initial,
  isNew,
  settings,
  saving,
  onCancel,
  onSave,
}: AdminArticleEditorProps) {
  const [form, setForm] = useState<ArticleFormData>(initial);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [formError, setFormError] = useState('');

  const seoReport = useMemo(() => evaluateArticleSeo(form), [form]);

  const previewTitle = (form.metaTitle || form.title || 'عنوان المقال').trim();
  const previewDesc = (
    form.metaDescription ||
    form.excerpt ||
    'وصف مختصر يظهر في نتائج بحث جوجل.'
  ).trim();
  const previewUrl = `${window.location.host}/#article/${form.slug || 'رابط-المقال'}`;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (form.title.trim().length < 3) {
      setFormError('يجب أن لا يقل عنوان المقال عن 3 أحرف.');
      return;
    }
    if (form.excerpt.trim().length < 10) {
      setFormError('يجب أن لا يقل المقتطف المختصر عن 10 أحرف.');
      return;
    }
    if (form.content.trim().length < 20) {
      setFormError('محتوى المقال قصير جداً (الحد الأدنى 20 حرفاً).');
      return;
    }
    if (!isSafeAssetUrl(form.coverImage.trim())) {
      setFormError('رابط صورة الغلاف يجب أن يبدأ بـ https:// أو /.');
      return;
    }
    if (
      form.canonicalUrl.trim() &&
      !/^https:\/\/[^\s]+$/.test(form.canonicalUrl.trim())
    ) {
      setFormError('الرابط الأساسي (Canonical) يجب أن يبدأ بـ https://');
      return;
    }

    await onSave({
      ...form,
      slug: sanitizeSlug(form.slug || form.title),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0C2340] cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>العودة للمقالات</span>
          </button>
          <span className="text-[#CBD5E1]" aria-hidden="true">
            /
          </span>
          <h2 className="text-xl font-bold text-[#0C2340]">
            {isNew ? 'إضافة مقال جديد' : 'تعديل المقال'}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <select
            aria-label="حالة المقال"
            value={form.status}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                status: e.target.value as 'published' | 'draft',
              }))
            }
            className="h-10 px-3 text-sm rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340]"
          >
            <option value="published">منشور للزوار</option>
            <option value="draft">مسودة (مخفي)</option>
          </select>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'جارٍ الحفظ...' : 'حفظ المقال'}</span>
          </button>
        </div>
      </div>

      {formError && (
        <div className="p-3.5 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] text-sm text-[#991B1B]">
          {formError}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Main Content Fields */}
        <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
          <div>
            <label
              htmlFor="art-title"
              className="block text-sm font-medium text-[#0C2340] mb-1.5"
            >
              عنوان المقال
            </label>
            <input
              id="art-title"
              type="text"
              maxLength={140}
              value={form.title}
              onChange={(e) => {
                const title = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  title,
                  slug: slugTouched ? prev.slug : sanitizeSlug(title),
                }));
              }}
              placeholder="مثال: أفضل طريقة لتنظيف الكنب بالبخار في الخبر"
              className="w-full h-11 px-3.5 text-sm rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340]"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="art-slug"
                className="block text-sm font-medium text-[#0C2340] mb-1.5"
              >
                الرابط المختصر (Slug)
              </label>
              <input
                id="art-slug"
                type="text"
                maxLength={120}
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm((prev) => ({
                    ...prev,
                    slug: e.target.value.replace(/[\s/?#%]+/g, '-'),
                  }));
                }}
                placeholder="تنظيف-الكنب-بالبخار"
                className="w-full h-11 px-3.5 text-sm rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340]"
              />
            </div>

            <div>
              <label
                htmlFor="art-category"
                className="block text-sm font-medium text-[#0C2340] mb-1.5"
              >
                التصنيف
              </label>
              <select
                id="art-category"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
                className="w-full h-11 px-3.5 text-sm rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340]"
              >
                <optgroup label="الدمام">
                  {DAMMAM_CATEGORY_LABELS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="الخبر">
                  {KHOBAR_CATEGORY_LABELS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="القطيف">
                  {QATIF_CATEGORY_LABELS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </optgroup>
                {form.category && !ALL_KNOWN_CATEGORIES.has(form.category) && (
                  <option value={form.category}>{form.category}</option>
                )}
              </select>
              {(DAMMAM_CATEGORY_LABELS.includes(form.category) ||
                KHOBAR_CATEGORY_LABELS.includes(form.category) ||
                QATIF_CATEGORY_LABELS.includes(form.category)) && (
                <p className="mt-1.5 text-xs text-[#0284C7]">
                  سيظهر هذا المقال تلقائياً داخل صفحة «{form.category}» لدعم SEO.
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="art-excerpt"
              className="block text-sm font-medium text-[#0C2340] mb-1.5"
            >
              مقتطف مختصر للمقال
            </label>
            <textarea
              id="art-excerpt"
              rows={2}
              maxLength={320}
              value={form.excerpt}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, excerpt: e.target.value }))
              }
              placeholder="ملخص واضح يظهر في بطاقة المقال وفي وصف محركات البحث..."
              className="w-full p-3.5 text-sm rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340] resize-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="art-content"
                className="block text-sm font-medium text-[#0C2340]"
              >
                محتوى المقال
              </label>
              <span className="text-xs text-[#64748B]">
                استخدم ## للعنوان الرئيسي، ### للفرعي، و - للنقاط
              </span>
            </div>
            <textarea
              id="art-content"
              rows={13}
              maxLength={25000}
              value={form.content}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, content: e.target.value }))
              }
              placeholder="## عنوان فرعي&#10;اكتب فقرة مفيدة وواضحة للعميل في الدمام والخبر...&#10;&#10;- نقطة مهمة أولى&#10;- نقطة مهمة ثانية"
              className="w-full p-3.5 text-sm leading-relaxed rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340]"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-[#F1F5F9]">
            <div>
              <label
                htmlFor="art-author"
                className="block text-sm font-medium text-[#0C2340] mb-1.5"
              >
                اسم الكاتب
              </label>
              <input
                id="art-author"
                type="text"
                maxLength={80}
                value={form.authorName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, authorName: e.target.value }))
                }
                className="w-full h-11 px-3.5 text-sm rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340]"
              />
            </div>

            <div>
              <label
                htmlFor="art-readtime"
                className="block text-sm font-medium text-[#0C2340] mb-1.5"
              >
                وقت القراءة (بالدقائق)
              </label>
              <input
                id="art-readtime"
                type="number"
                min={1}
                max={60}
                value={form.readTimeMinutes}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    readTimeMinutes: Number(e.target.value) || 3,
                  }))
                }
                className="w-full h-11 px-3.5 text-sm rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340] tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-[#F1F5F9]">
            <label
              htmlFor="art-cover"
              className="block text-sm font-medium text-[#0C2340]"
            >
              رابط صورة الغلاف (https:// أو اختيار من الصور الجاهزة)
            </label>
            <input
              id="art-cover"
              type="text"
              dir="ltr"
              maxLength={500}
              value={form.coverImage}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, coverImage: e.target.value }))
              }
              className="w-full h-11 px-3.5 text-sm text-right rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340]"
            />
            <div className="flex flex-wrap gap-2">
              {PRESET_IMAGES.map((img) => (
                <button
                  key={img.url}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, coverImage: img.url }))
                  }
                  className={`px-3 py-1.5 text-xs rounded-md border transition-colors cursor-pointer ${
                    form.coverImage === img.url
                      ? 'border-[#0284C7] bg-[#F0F9FF] text-[#0369A1] font-medium'
                      : 'border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
                  }`}
                >
                  {img.label}
                </button>
              ))}
            </div>

            <div>
              <label
                htmlFor="art-alt"
                className="block text-sm font-medium text-[#0C2340] mb-1.5"
              >
                النص البديل للصورة (Alt Text — مهم لـ SEO)
              </label>
              <input
                id="art-alt"
                type="text"
                maxLength={180}
                value={form.coverImageAlt}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, coverImageAlt: e.target.value }))
                }
                placeholder="مثال: تنظيف مجلس بالبخار في حي العليا بالخبر"
                className="w-full h-11 px-3.5 text-sm rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340]"
              />
            </div>
          </div>
        </div>

        {/* SEO Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Google SERP Preview */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#0C2340]">
              معاينة ظهور المقال في جوجل
            </h3>
            <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
              <p className="text-xs text-[#475569] truncate">
                {settings.brandName} · <span dir="ltr">{previewUrl}</span>
              </p>
              <p className="text-base font-medium text-[#1A0DAB] leading-snug line-clamp-2">
                {previewTitle}
              </p>
              <p className="text-xs text-[#4D5156] leading-relaxed line-clamp-3">
                {previewDesc}
              </p>
            </div>
          </div>

          {/* SEO Fields */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#0C2340]">
              إعدادات SEO للمقال
            </h3>

            <div>
              <label
                htmlFor="art-keyword"
                className="block text-xs font-medium text-[#475569] mb-1"
              >
                الكلمة المفتاحية الرئيسية
              </label>
              <input
                id="art-keyword"
                type="text"
                maxLength={80}
                value={form.focusKeyword}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, focusKeyword: e.target.value }))
                }
                placeholder="مثال: شركة تنظيف بالخبر"
                className="w-full h-10 px-3 text-sm rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="art-meta-title"
                  className="text-xs font-medium text-[#475569]"
                >
                  عنوان الميتا (Meta Title)
                </label>
                <span className="text-[11px] text-[#64748B] tabular-nums">
                  {form.metaTitle.length}/65
                </span>
              </div>
              <input
                id="art-meta-title"
                type="text"
                maxLength={120}
                value={form.metaTitle}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, metaTitle: e.target.value }))
                }
                placeholder="يُترك فارغاً لاستخدام عنوان المقال تلقائياً"
                className="w-full h-10 px-3 text-sm rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="art-meta-desc"
                  className="text-xs font-medium text-[#475569]"
                >
                  وصف الميتا (Meta Description)
                </label>
                <span className="text-[11px] text-[#64748B] tabular-nums">
                  {form.metaDescription.length}/165
                </span>
              </div>
              <textarea
                id="art-meta-desc"
                rows={3}
                maxLength={220}
                value={form.metaDescription}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    metaDescription: e.target.value,
                  }))
                }
                placeholder="ملخص جذاب يشجع الزائر على النقر من نتائج بحث جوجل"
                className="w-full p-3 text-sm rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340] resize-none"
              />
            </div>

            <div>
              <label
                htmlFor="art-canonical"
                className="block text-xs font-medium text-[#475569] mb-1"
              >
                رابط Canonical (اختياري)
              </label>
              <input
                id="art-canonical"
                type="url"
                dir="ltr"
                maxLength={300}
                value={form.canonicalUrl}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, canonicalUrl: e.target.value }))
                }
                placeholder="https://example.com/article"
                className="w-full h-10 px-3 text-sm text-right rounded-lg border border-[#CBD5E1] bg-white text-[#0C2340]"
              />
            </div>
          </div>

          {/* Real-time SEO Checklist */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0C2340]">
                قائمة فحص SEO
              </h3>
              <span className="text-xs font-bold text-[#0284C7] tabular-nums">
                {seoReport.passedCount} / {seoReport.total}
              </span>
            </div>
            <ul className="space-y-2.5">
              {seoReport.checks.map((check) => (
                <li
                  key={check.label}
                  className="flex items-start gap-2.5 text-xs leading-relaxed"
                >
                  {check.passed ? (
                    <Check
                      className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="w-4 h-4 text-[#94A3B8] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <p
                      className={
                        check.passed
                          ? 'text-[#0C2340] font-medium'
                          : 'text-[#64748B]'
                      }
                    >
                      {check.label}
                    </p>
                    <p className="text-[11px] text-[#64748B]">{check.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </form>
  );
}

export function articleToFormData(
  article: ArticleRecord | null,
  authorUid: string,
  defaultBrand: string
): ArticleFormData {
  if (!article) {
    return {
      id: '',
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      category: DAMMAM_CATEGORY_LABELS[0],
      authorName: `فريق ${defaultBrand}`,
      coverImage: '',
      coverImageAlt: '',
      readTimeMinutes: 3,
      status: 'published',
      metaTitle: '',
      metaDescription: '',
      focusKeyword: '',
      canonicalUrl: '',
      authorId: authorUid,
    };
  }
  return {
    id: article.id,
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    content: article.content,
    category: article.category,
    authorName: article.authorName,
    coverImage: article.coverImage,
    coverImageAlt: article.coverImageAlt,
    readTimeMinutes: article.readTimeMinutes,
    status: article.status,
    metaTitle: article.metaTitle,
    metaDescription: article.metaDescription,
    focusKeyword: article.focusKeyword,
    canonicalUrl: article.canonicalUrl,
    authorId: article.authorId,
  };
}
