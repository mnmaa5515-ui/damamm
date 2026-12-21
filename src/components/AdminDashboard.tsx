import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Settings,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  AdminRecord,
  ArticleRecord,
  PRESET_IMAGES,
  SEED_ARTICLES,
  SiteSettings,
} from '../data/siteData';
import { INITIAL_ADMIN_EMAIL, auth } from '../lib/firebase';
import {
  addAdminUser,
  checkIsAdmin,
  fetchAdminUsers,
  fetchAllArticlesForAdmin,
  removeAdminUser,
  removeArticle,
  saveArticle,
  saveSiteSettings,
} from '../lib/repository';
import {
  generateRobotsTxt,
  generateSitemapXml,
  isSafeAssetUrl,
  isValidGa4Id,
  isValidGoogleAdsId,
  isValidVerificationCode,
} from '../lib/seo';
import {
  AdminArticleEditor,
  ArticleFormData,
  articleToFormData,
} from './AdminArticleEditor';

type DashboardTab = 'articles' | 'settings' | 'google' | 'admins';

interface AdminDashboardProps {
  settings: SiteSettings;
  onBackToSite: () => void;
  onSettingsUpdated: (next: SiteSettings) => void;
  onArticlesUpdated: () => void;
  onOpenPublicArticle: (article: ArticleRecord) => void;
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
    case 'auth/invalid-email':
      return 'صيغة البريد الإلكتروني غير صحيحة.';
    case 'auth/too-many-requests':
      return 'تم حظر المحاولات مؤقتاً بسبب تكرار الخطأ. حاول بعد قليل.';
    case 'auth/operation-not-allowed':
      return 'تسجيل الدخول بالبريد وكلمة المرور غير مفعّل بعد في Firebase Console (Authentication → Sign-in method → Email/Password).';
    case 'auth/user-disabled':
      return 'تم تعطيل هذا الحساب من لوحة Firebase.';
    default:
      return 'تعذر تسجيل الدخول عبر Firebase. تأكد من صحة البيانات وإعدادات الاتصال.';
  }
}

export function AdminDashboard({
  settings,
  onBackToSite,
  onSettingsUpdated,
  onArticlesUpdated,
  onOpenPublicArticle,
}: AdminDashboardProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);

  const [emailInput, setEmailInput] = useState(INITIAL_ADMIN_EMAIL);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  const [tab, setTab] = useState<DashboardTab>('articles');
  const [articles, setArticles] = useState<ArticleRecord[]>([]);
  const [loadingArticles, setLoadingArticles] = useState(false);
  const [editingArticle, setEditingArticle] = useState<{
    data: ArticleFormData;
    isNew: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const [settingsForm, setSettingsForm] = useState<SiteSettings>(settings);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      setCheckingRole(true);
      const allowed = await checkIsAdmin(
        nextUser.uid,
        nextUser.email,
        nextUser.emailVerified
      );
      setIsAdmin(allowed);
      setCheckingRole(false);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadArticles = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingArticles(true);
    try {
      const list = await fetchAllArticlesForAdmin();
      setArticles(list);
    } catch {
      showToast('err', 'تعذر تحميل قائمة المقالات من قاعدة بيانات Firebase.');
    } finally {
      setLoadingArticles(false);
    }
  }, [isAdmin]);

  const loadAdmins = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const list = await fetchAdminUsers();
      setAdmins(list);
    } catch {
      // owner fallback still displays INITIAL_ADMIN_EMAIL
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      void loadArticles();
      void loadAdmins();
    }
  }, [isAdmin, loadArticles, loadAdmins]);

  const handleEmailPasswordSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, emailInput.trim(), passwordInput);
      setPasswordInput('');
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    setAuthError('');
    setAuthNotice('');
    const targetEmail = emailInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setAuthError('أدخل بريد المدير الإلكتروني أولاً لإرسال رابط استعادة كلمة المرور.');
      return;
    }
    setAuthSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, targetEmail);
      setAuthNotice('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.');
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSendVerification = async () => {
    if (!user) return;
    setAuthError('');
    setAuthNotice('');
    setAuthSubmitting(true);
    try {
      await sendEmailVerification(user);
      setAuthNotice('تم إرسال رابط التأكيد إلى بريدك الإلكتروني. افتحه ثم اضغط تحديث الحالة.');
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    setCheckingRole(true);
    try {
      await user.reload();
      await user.getIdToken(true);
      const refreshed = auth.currentUser;
      if (refreshed) {
        setUser(refreshed);
        const allowed = await checkIsAdmin(
          refreshed.uid,
          refreshed.email,
          refreshed.emailVerified
        );
        setIsAdmin(allowed);
      }
    } finally {
      setCheckingRole(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setEditingArticle(null);
    setArticles([]);
    setPasswordInput('');
    setAuthError('');
    setAuthNotice('');
  };

  const handleSaveArticle = async (data: ArticleFormData) => {
    if (!user) return;
    setSaving(true);
    try {
      await saveArticle(data, user.uid, editingArticle?.isNew ?? true);
      showToast('ok', 'تم حفظ المقال بنجاح في Firebase Firestore.');
      setEditingArticle(null);
      await loadArticles();
      onArticlesUpdated();
    } catch {
      showToast('err', 'تعذر حفظ المقال، تأكد من الحقول والصلاحيات.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteArticle = async (articleId: string) => {
    setSaving(true);
    try {
      await removeArticle(articleId);
      showToast('ok', 'تم حذف المقال نهائياً من قاعدة البيانات.');
      await loadArticles();
      onArticlesUpdated();
    } catch {
      showToast('err', 'تعذر حذف المقال.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedDefaultArticles = async () => {
    if (!user) return;
    setSaving(true);
    try {
      for (const seed of SEED_ARTICLES) {
        await saveArticle(
          {
            id: seed.id,
            title: seed.title,
            slug: seed.slug,
            excerpt: seed.excerpt,
            content: seed.content,
            category: seed.category,
            authorName: seed.authorName,
            coverImage: seed.coverImage,
            coverImageAlt: seed.coverImageAlt,
            readTimeMinutes: seed.readTimeMinutes,
            status: 'published',
            metaTitle: seed.metaTitle,
            metaDescription: seed.metaDescription,
            focusKeyword: seed.focusKeyword,
            canonicalUrl: '',
            authorId: user.uid,
          },
          user.uid,
          true
        );
      }
      showToast('ok', 'تم إضافة المقالات الأساسية الأربعة إلى Firebase Firestore.');
      await loadArticles();
      onArticlesUpdated();
    } catch {
      showToast('err', 'تعذر إضافة المقالات الافتراضية.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettingsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isSafeAssetUrl(settingsForm.faviconUrl.trim())) {
      showToast('err', 'رابط أيقونة الموقع يجب أن يبدأ بـ https:// أو /.');
      return;
    }
    if (!isSafeAssetUrl(settingsForm.ogImageUrl.trim())) {
      showToast('err', 'رابط صورة المشاركة يجب أن يبدأ بـ https:// أو /.');
      return;
    }
    if (!/^[0-9]{9,15}$/.test(settingsForm.whatsappNumber.replace(/\D/g, ''))) {
      showToast('err', 'أدخل رقم واتساب دولي صحيح مثل 966572572420.');
      return;
    }
    if (!isValidVerificationCode(settingsForm.googleSiteVerification.trim())) {
      showToast('err', 'كود التحقق من Google Search Console غير صالح.');
      return;
    }
    if (!isValidGa4Id(settingsForm.ga4MeasurementId.trim())) {
      showToast('err', 'معرّف Google Analytics يجب أن يبدأ بـ G- مثل G-XXXXXXXXXX.');
      return;
    }
    if (!isValidGoogleAdsId(settingsForm.googleAdsId.trim())) {
      showToast('err', 'معرّف Google Ads يجب أن يبدأ بـ AW- مثل AW-123456789.');
      return;
    }

    setSaving(true);
    try {
      const normalized: SiteSettings = {
        ...settingsForm,
        whatsappNumber: settingsForm.whatsappNumber.replace(/\D/g, ''),
      };
      await saveSiteSettings(normalized);
      onSettingsUpdated(normalized);
      showToast('ok', 'تم حفظ الإعدادات في Firebase وتطبيقها مباشرة على الموقع.');
    } catch {
      showToast('err', 'تعذر حفظ الإعدادات، تحقق من صحة البيانات المدخلة.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[a-zA-Z0-9_-]{6,128}$/.test(newAdminUid.trim())) {
      showToast('err', 'أدخل معرّف المستخدم (UID) الصحيح من Firebase Auth.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newAdminEmail.trim())) {
      showToast('err', 'أدخل بريداً إلكترونياً صحيحاً.');
      return;
    }
    setSaving(true);
    try {
      await addAdminUser(newAdminUid.trim(), newAdminEmail.trim());
      setNewAdminUid('');
      setNewAdminEmail('');
      showToast('ok', 'تمت إضافة المدير الجديد بنجاح.');
      await loadAdmins();
    } catch {
      showToast('err', 'تعذر إضافة المدير.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    setSaving(true);
    try {
      await removeAdminUser(uid);
      showToast('ok', 'تمت إزالة صلاحية المدير.');
      await loadAdmins();
    } catch {
      showToast('err', 'تعذر إزالة المدير.');
    } finally {
      setSaving(false);
    }
  };

  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const sitemapXml = generateSitemapXml(baseUrl, articles);
  const robotsTxt = generateRobotsTxt(baseUrl);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      showToast('err', 'تعذر النسخ التلقائي.');
    }
  };

  const handleDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!authReady || checkingRole) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <p className="text-sm text-[#475569]">جارٍ التحقق من صلاحية الدخول عبر Firebase...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[80vh] bg-[#F6F9FC] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 space-y-6">
          <div className="text-center space-y-2.5">
            <div className="w-12 h-12 rounded-xl bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-[#0C2340]">
              لوحة تحكم المدير
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              سجّل الدخول عبر <strong>Firebase</strong> بالبريد الإلكتروني وكلمة
              المرور الخاصة بحساب المدير لإدارة المقالات وإعدادات الموقع.
            </p>
          </div>

          {authError && (
            <p
              role="alert"
              className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FCA5A5] rounded-lg p-3 leading-relaxed text-center"
            >
              {authError}
            </p>
          )}
          {authNotice && (
            <p
              role="status"
              className="text-xs text-[#166534] bg-[#F0FDF4] border border-[#86EFAC] rounded-lg p-3 leading-relaxed text-center"
            >
              {authNotice}
            </p>
          )}

          <form
            onSubmit={handleEmailPasswordSignIn}
            className="space-y-4"
            autoComplete="on"
          >
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-medium text-[#0C2340] mb-1.5"
              >
                البريد الإلكتروني
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[#94A3B8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-email"
                  type="email"
                  dir="ltr"
                  required
                  autoComplete="username"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="fycshf257@gmail.com"
                  className="w-full h-11 pr-10 pl-3.5 text-sm text-right rounded-lg border border-[#CBD5E1] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/25 focus:border-[#0284C7]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-[#0C2340] mb-1.5"
              >
                كلمة المرور
              </label>
              <div className="relative">
                <KeyRound
                  className="w-4 h-4 text-[#94A3B8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  required
                  autoComplete="current-password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 pr-10 pl-10 text-sm text-right rounded-lg border border-[#CBD5E1] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/25 focus:border-[#0284C7]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0C2340] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-3 px-5 rounded-lg bg-[#0C2340] text-white text-sm font-medium hover:bg-[#143359] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {authSubmitting ? 'جارٍ تسجيل الدخول...' : 'تسجيل الدخول'}
            </button>
          </form>

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              type="button"
              disabled={authSubmitting}
              onClick={handleResetPassword}
              className="text-[#0284C7] hover:underline cursor-pointer"
            >
              نسيت كلمة المرور؟
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="text-[#475569] hover:text-[#0C2340] cursor-pointer"
            >
              العودة إلى الموقع
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    const needsVerification =
      !user.emailVerified &&
      user.email?.toLowerCase() === INITIAL_ADMIN_EMAIL.toLowerCase();
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-[#0C2340]">
              {needsVerification
                ? 'يرجى تأكيد البريد الإلكتروني'
                : 'غير مصرح لك بالوصول'}
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              {needsVerification ? (
                <>
                  الحساب (<span dir="ltr">{user.email}</span>) لم يُؤكَّد بريده
                  الإلكتروني بعد. قواعد الحماية في Firestore تتطلب تأكيد البريد
                  قبل فتح لوحة التحكم.
                </>
              ) : (
                <>
                  الحساب المسجل حالياً (<span dir="ltr">{user.email}</span>) لا يملك
                  صلاحيات المدير في Firebase. يرجى الدخول بحساب المدير المصرح له.
                </>
              )}
            </p>
          </div>
          {authError && (
            <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FCA5A5] rounded-lg p-3">
              {authError}
            </p>
          )}
          {authNotice && (
            <p className="text-xs text-[#166534] bg-[#F0FDF4] border border-[#86EFAC] rounded-lg p-3">
              {authNotice}
            </p>
          )}
          <div className="flex flex-col gap-2.5">
            {needsVerification && (
              <>
                <button
                  type="button"
                  disabled={authSubmitting}
                  onClick={handleSendVerification}
                  className="w-full py-3 px-5 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] disabled:opacity-60 cursor-pointer"
                >
                  إرسال رابط تأكيد البريد الإلكتروني
                </button>
                <button
                  type="button"
                  onClick={handleRefreshVerification}
                  className="w-full py-2.5 px-5 rounded-lg border border-[#CBD5E1] text-[#0C2340] text-sm font-medium hover:bg-[#F6F9FC] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>تحديث حالة التحقق</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-3 px-5 rounded-lg bg-[#0C2340] text-white text-sm font-medium hover:bg-[#143359] cursor-pointer"
            >
              تسجيل الخروج وتبديل الحساب
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="w-full py-2.5 px-5 rounded-lg text-sm text-[#475569] hover:text-[#0C2340] cursor-pointer"
            >
              العودة إلى الموقع
            </button>
          </div>
        </div>
      </div>
    );
  }

  const publishedCount = articles.filter((a) => a.status === 'published').length;
  const draftCount = articles.length - publishedCount;

  return (
    <div className="min-h-screen bg-[#F6F9FC]">
      {/* Dashboard Header */}
      <div className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0C2340] cursor-pointer whitespace-nowrap"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
              <span>عرض الموقع</span>
            </button>
            <span className="text-[#CBD5E1]" aria-hidden="true">
              |
            </span>
            <h1 className="text-lg font-bold text-[#0C2340]">
              لوحة التحكم · {settings.brandName}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs text-[#64748B]" dir="ltr">
              {user.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#CBD5E1] text-[#0C2340] hover:bg-[#F6F9FC] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 overflow-x-auto pb-0">
          {(
            [
              { id: 'articles', label: 'المقالات و SEO', icon: FileText },
              { id: 'settings', label: 'إعدادات الموقع', icon: Settings },
              { id: 'google', label: 'ربط جوجل وخريطة الموقع', icon: Globe },
              { id: 'admins', label: 'صلاحيات المديرين', icon: Shield },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setEditingArticle(null);
                }}
                className={`inline-flex items-center gap-2 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#0284C7] text-[#0284C7]'
                    : 'border-transparent text-[#475569] hover:text-[#0C2340]'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {toast && (
          <div
            role="status"
            className={`mb-6 p-3.5 rounded-lg border text-sm flex items-center gap-2 ${
              toast.type === 'ok'
                ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#166534]'
                : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
            }`}
          >
            {toast.type === 'ok' && <Check className="w-4 h-4 shrink-0" />}
            <span>{toast.text}</span>
          </div>
        )}

        {/* TAB 1: Articles */}
        {tab === 'articles' &&
          (editingArticle ? (
            <AdminArticleEditor
              initial={editingArticle.data}
              isNew={editingArticle.isNew}
              settings={settings}
              saving={saving}
              onCancel={() => setEditingArticle(null)}
              onSave={handleSaveArticle}
            />
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0C2340]">
                    إدارة المقالات ({articles.length})
                  </h2>
                  <p className="text-sm text-[#64748B] mt-0.5 tabular-nums">
                    {publishedCount} منشور · {draftCount} مسودة
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {articles.length === 0 && !loadingArticles && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSeedDefaultArticles}
                      className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm font-medium text-[#0C2340] hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
                    >
                      استيراد المقالات الافتراضية (4)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setEditingArticle({
                        isNew: true,
                        data: articleToFormData(null, user.uid, settings.brandName),
                      })
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>مقال جديد</span>
                  </button>
                </div>
              </div>

              {loadingArticles ? (
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center text-sm text-[#64748B]">
                  جارٍ تحميل المقالات من Firebase...
                </div>
              ) : articles.length === 0 ? (
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center space-y-3">
                  <p className="text-base font-bold text-[#0C2340]">
                    لا توجد مقالات محفوظة في قاعدة البيانات بعد
                  </p>
                  <p className="text-sm text-[#64748B]">
                    يمكنك استيراد المقالات الأربعة الجاهزة للتعديل عليها، أو البدء
                    بإنشاء مقال جديد متوافق مع SEO.
                  </p>
                </div>
              ) : (
                <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
                  {articles.map((article) => (
                    <div
                      key={article.id}
                      className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-xs text-[#64748B]">
                          {article.status === 'published' ? 'منشور' : 'مسودة'} ·{' '}
                          {article.category} ·{' '}
                          <span className="tabular-nums">
                            {article.readTimeMinutes} دقائق قراءة
                          </span>
                          {article.focusKeyword ? ` · ${article.focusKeyword}` : ''}
                        </p>
                        <h3 className="text-base font-bold text-[#0C2340] truncate">
                          {article.title}
                        </h3>
                        <p className="text-xs text-[#64748B] truncate">
                          /#article/{article.slug}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {article.status === 'published' && (
                          <button
                            type="button"
                            onClick={() => onOpenPublicArticle(article)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E8F0] text-[#475569] hover:text-[#0C2340] hover:border-[#CBD5E1] cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>عرض</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setEditingArticle({
                              isNew: false,
                              data: articleToFormData(
                                article,
                                user.uid,
                                settings.brandName
                              ),
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#CBD5E1] text-[#0C2340] hover:bg-[#F6F9FC] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDeleteArticle(article.id)}
                          aria-label={`حذف ${article.title}`}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2E8F0] text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

        {/* TAB 2: Site Settings */}
        {tab === 'settings' && (
          <form onSubmit={handleSaveSettingsSubmit} className="space-y-6 max-w-4xl">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#0C2340]">
                  إعدادات الموقع والهوية
                </h2>
                <p className="text-sm text-[#64748B] mt-0.5">
                  تُحفظ هذه الإعدادات في Firebase Firestore وتظهر فوراً في الموقع.
                </p>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>{saving ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}</span>
              </button>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#0C2340] mb-1.5">
                    اسم الموقع
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={settingsForm.brandName}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, brandName: e.target.value }))
                    }
                    className="w-full h-11 px-3.5 text-sm rounded-lg border border-[#CBD5E1]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0C2340] mb-1.5">
                    عبارة نطاق التغطية
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={settingsForm.coverageStatement}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        coverageStatement: e.target.value,
                      }))
                    }
                    className="w-full h-11 px-3.5 text-sm rounded-lg border border-[#CBD5E1]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0C2340] mb-1.5">
                  وصف الموقع العام
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={320}
                  value={settingsForm.siteDescription}
                  onChange={(e) =>
                    setSettingsForm((p) => ({
                      ...p,
                      siteDescription: e.target.value,
                    }))
                  }
                  className="w-full p-3.5 text-sm rounded-lg border border-[#CBD5E1] resize-none"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#F1F5F9]">
                <div>
                  <label className="block text-sm font-medium text-[#0C2340] mb-1.5">
                    رقم الهاتف المعروض
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    maxLength={24}
                    value={settingsForm.phoneDisplay}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        phoneDisplay: e.target.value,
                      }))
                    }
                    className="w-full h-11 px-3.5 text-sm text-right rounded-lg border border-[#CBD5E1] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0C2340] mb-1.5">
                    رقم الواتساب (صيغة دولية بدون +)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    maxLength={15}
                    value={settingsForm.whatsappNumber}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        whatsappNumber: e.target.value,
                      }))
                    }
                    placeholder="966572572420"
                    className="w-full h-11 px-3.5 text-sm text-right rounded-lg border border-[#CBD5E1] tabular-nums"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#0C2340] mb-1.5">
                    البريد الإلكتروني للتواصل
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    maxLength={120}
                    value={settingsForm.email}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, email: e.target.value }))
                    }
                    className="w-full h-11 px-3.5 text-sm text-right rounded-lg border border-[#CBD5E1]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0C2340] mb-1.5">
                    ساعات العمل
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={settingsForm.workingHours}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        workingHours: e.target.value,
                      }))
                    }
                    className="w-full h-11 px-3.5 text-sm rounded-lg border border-[#CBD5E1]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#F1F5F9]">
                <div>
                  <label className="block text-sm font-medium text-[#0C2340] mb-1.5">
                    رابط أيقونة الموقع (Favicon)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={500}
                    value={settingsForm.faviconUrl}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        faviconUrl: e.target.value,
                      }))
                    }
                    placeholder="https://example.com/favicon.png"
                    className="w-full h-11 px-3.5 text-sm text-right rounded-lg border border-[#CBD5E1]"
                  />
                  {settingsForm.faviconUrl && isSafeAssetUrl(settingsForm.faviconUrl) && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-[#64748B]">
                      <img
                        src={settingsForm.faviconUrl}
                        alt="معاينة أيقونة الموقع"
                        referrerPolicy="no-referrer"
                        className="w-6 h-6 rounded object-contain border border-[#E2E8F0]"
                      />
                      <span>معاينة الأيقونة</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#0C2340] mb-1.5">
                    صورة المشاركة الاجتماعية (OG Image)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={500}
                    value={settingsForm.ogImageUrl}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        ogImageUrl: e.target.value,
                      }))
                    }
                    className="w-full h-11 px-3.5 text-sm text-right rounded-lg border border-[#CBD5E1]"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {PRESET_IMAGES.slice(0, 3).map((img) => (
                      <button
                        key={img.url}
                        type="button"
                        onClick={() =>
                          setSettingsForm((p) => ({ ...p, ogImageUrl: img.url }))
                        }
                        className="px-2 py-1 text-[11px] rounded border border-[#E2E8F0] text-[#475569] hover:border-[#0284C7] cursor-pointer"
                      >
                        {img.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-3 border-t border-[#F1F5F9]">
                <h3 className="text-sm font-bold text-[#0C2340]">
                  إعدادات SEO الافتراضية للصفحة الرئيسية
                </h3>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    عنوان الصفحة الرئيسية (Title Tag)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={settingsForm.seoTitle}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, seoTitle: e.target.value }))
                    }
                    className="w-full h-11 px-3.5 text-sm rounded-lg border border-[#CBD5E1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    وصف الصفحة الرئيسية (Meta Description)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={260}
                    value={settingsForm.seoDescription}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        seoDescription: e.target.value,
                      }))
                    }
                    className="w-full p-3.5 text-sm rounded-lg border border-[#CBD5E1] resize-none"
                  />
                </div>
              </div>
            </div>
          </form>
        )}

        {/* TAB 3: Google Integrations & Sitemap */}
        {tab === 'google' && (
          <div className="space-y-6 max-w-4xl">
            <form onSubmit={handleSaveSettingsSubmit} className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0C2340]">
                    ربط أدوات جوجل وملفات الأرشفة
                  </h2>
                  <p className="text-sm text-[#64748B] mt-0.5">
                    يتم حقن الوسوم والتحقق من صيغ المعرّفات تلقائياً وبأمان داخل
                    ترويسة الموقع.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>{saving ? 'جارٍ الحفظ...' : 'حفظ الربط'}</span>
                </button>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-6">
                <div className="pb-5 border-b border-[#F1F5F9] space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="gsc-code"
                      className="text-sm font-bold text-[#0C2340]"
                    >
                      1. Google Search Console (رمز التحقق)
                    </label>
                    <span className="text-xs text-[#64748B]">
                      {settingsForm.googleSiteVerification
                        ? 'مفعل'
                        : 'غير مربوط بعد'}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    أدخل قيمة content فقط من وسم التحقق{' '}
                    <span dir="ltr">google-site-verification</span>.
                  </p>
                  <input
                    id="gsc-code"
                    type="text"
                    dir="ltr"
                    maxLength={120}
                    value={settingsForm.googleSiteVerification}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        googleSiteVerification: e.target.value.trim(),
                      }))
                    }
                    placeholder="مثال: abCdEf123456_xyz"
                    className="w-full h-11 px-3.5 text-sm text-right rounded-lg border border-[#CBD5E1]"
                  />
                </div>

                <div className="pb-5 border-b border-[#F1F5F9] space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="ga4-id"
                      className="text-sm font-bold text-[#0C2340]"
                    >
                      2. Google Analytics 4 (معرّف القياس GA4)
                    </label>
                    <span className="text-xs text-[#64748B]">
                      {settingsForm.ga4MeasurementId ? 'مفعل' : 'غير مربوط بعد'}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    يبدأ بـ <span dir="ltr">G-</span> ويتتبع زيارات المقالات
                    ونقرات الهاتف والواتساب تلقائياً.
                  </p>
                  <input
                    id="ga4-id"
                    type="text"
                    dir="ltr"
                    maxLength={32}
                    value={settingsForm.ga4MeasurementId}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        ga4MeasurementId: e.target.value.trim().toUpperCase(),
                      }))
                    }
                    placeholder="G-XXXXXXXXXX"
                    className="w-full h-11 px-3.5 text-sm text-right rounded-lg border border-[#CBD5E1] tabular-nums"
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#0C2340]">
                      3. Google Ads (وسم الإعلانات وتحويل النقرات)
                    </span>
                    <span className="text-xs text-[#64748B]">
                      {settingsForm.googleAdsId ? 'مفعل' : 'غير مربوط بعد'}
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="gads-id"
                        className="block text-xs font-medium text-[#475569] mb-1"
                      >
                        معرّف الحساب (AW ID)
                      </label>
                      <input
                        id="gads-id"
                        type="text"
                        dir="ltr"
                        maxLength={32}
                        value={settingsForm.googleAdsId}
                        onChange={(e) =>
                          setSettingsForm((p) => ({
                            ...p,
                            googleAdsId: e.target.value.trim().toUpperCase(),
                          }))
                        }
                        placeholder="AW-123456789"
                        className="w-full h-11 px-3.5 text-sm text-right rounded-lg border border-[#CBD5E1] tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="gads-label"
                        className="block text-xs font-medium text-[#475569] mb-1"
                      >
                        ملصق التحويل (Conversion Label — اختياري)
                      </label>
                      <input
                        id="gads-label"
                        type="text"
                        dir="ltr"
                        maxLength={64}
                        value={settingsForm.googleAdsConversionLabel}
                        onChange={(e) =>
                          setSettingsForm((p) => ({
                            ...p,
                            googleAdsConversionLabel: e.target.value.trim(),
                          }))
                        }
                        placeholder="AbCdEfGhIjK123"
                        className="w-full h-11 px-3.5 text-sm text-right rounded-lg border border-[#CBD5E1]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </form>

            {/* Sitemap & Robots.txt Generator */}
            <div className="grid md:grid-cols-2 gap-5">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0C2340]">
                    خريطة الموقع (sitemap.xml)
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy('sitemap', sitemapXml)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-md text-[#0C2340] hover:bg-[#F6F9FC] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedKey === 'sitemap' ? 'تم النسخ' : 'نسخ'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDownload('sitemap.xml', sitemapXml, 'application/xml')
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs bg-[#0C2340] rounded-md text-white cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>تنزيل</span>
                    </button>
                  </div>
                </div>
                <pre
                  dir="ltr"
                  className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] text-[#334155] overflow-x-auto max-h-48 text-left"
                >
                  {sitemapXml}
                </pre>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0C2340]">
                    ملف الزواحف (robots.txt)
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy('robots', robotsTxt)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-md text-[#0C2340] hover:bg-[#F6F9FC] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedKey === 'robots' ? 'تم النسخ' : 'نسخ'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDownload('robots.txt', robotsTxt, 'text/plain')
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs bg-[#0C2340] rounded-md text-white cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>تنزيل</span>
                    </button>
                  </div>
                </div>
                <pre
                  dir="ltr"
                  className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] text-[#334155] overflow-x-auto max-h-48 text-left"
                >
                  {robotsTxt}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Admin Users */}
        {tab === 'admins' && (
          <div className="space-y-6 max-w-3xl">
            <div>
              <h2 className="text-xl font-bold text-[#0C2340]">
                صلاحيات المديرين (Firebase Auth + Firestore)
              </h2>
              <p className="text-sm text-[#64748B] mt-0.5">
                الوصول إلى تعديل المقالات أو إعدادات الموقع محمي بقواعد Firestore
                ولا يسمح إلا للحسابات الموثقة المدرجة أدناه.
              </p>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
              <div className="p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-[#0C2340]" dir="ltr">
                    {INITIAL_ADMIN_EMAIL}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    المدير الأساسي للموقع (محمي تلقائياً)
                  </p>
                </div>
                <span className="text-xs font-medium text-[#0284C7]">مالك</span>
              </div>

              {admins.map((adm) => (
                <div
                  key={adm.uid}
                  className="p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-medium text-[#0C2340]" dir="ltr">
                      {adm.email}
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5" dir="ltr">
                      UID: {adm.uid}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleRemoveAdmin(adm.uid)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-[#DC2626] border border-[#E2E8F0] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>إزالة</span>
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddAdmin}
              className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4"
            >
              <h3 className="text-sm font-bold text-[#0C2340]">
                إضافة مدير إضافي
              </h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  dir="ltr"
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  placeholder="Firebase User UID"
                  className="h-11 px-3.5 text-sm text-right rounded-lg border border-[#CBD5E1]"
                />
                <input
                  type="email"
                  dir="ltr"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="h-11 px-3.5 text-sm text-right rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-lg bg-[#0C2340] text-white text-sm font-medium hover:bg-[#143359] cursor-pointer"
              >
                منح صلاحية مدير
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
