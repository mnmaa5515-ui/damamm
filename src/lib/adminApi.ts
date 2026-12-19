import {
  ArticleRecord,
  DEFAULT_SITE_SETTINGS,
  SiteSettings,
} from '../data/siteData';

// Bearer session token lives strictly in JS memory (never localStorage/sessionStorage).
let memoryToken: string | null = null;

export function getAdminToken(): string | null {
  return memoryToken;
}

export function setAdminToken(token: string | null): void {
  memoryToken = token;
}

export interface AdminAuthStatus {
  envConfigured: boolean;
  setupRequired: boolean;
  defaultUsername: string | null;
}

export interface AdminSession {
  token: string;
  username: string;
  envConfigured: boolean;
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (typeof data.error === 'string' && data.error.trim()) {
      return data.error;
    }
  } catch {
    // ignore JSON parse errors
  }
  return fallback;
}

function authHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }
  return headers;
}

export async function fetchPublicSettings(): Promise<SiteSettings> {
  try {
    const res = await fetch('/api/public/settings');
    if (!res.ok) return DEFAULT_SITE_SETTINGS;
    const data = (await res.json()) as { settings: Partial<SiteSettings> | null };
    if (!data.settings) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...data.settings };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchPublicArticles(): Promise<ArticleRecord[]> {
  try {
    const res = await fetch('/api/public/articles');
    if (!res.ok) return [];
    const data = (await res.json()) as { articles?: ArticleRecord[] };
    return Array.isArray(data.articles) ? data.articles : [];
  } catch {
    return [];
  }
}

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  const res = await fetch('/api/admin/auth/status');
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'تعذر التحقق من حالة تسجيل الدخول.'));
  }
  return (await res.json()) as AdminAuthStatus;
}

export async function setupInitialAdmin(
  username: string,
  password: string
): Promise<AdminSession> {
  const res = await fetch('/api/admin/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'تعذر إعداد حساب المدير.'));
  }
  const session = (await res.json()) as AdminSession;
  setAdminToken(session.token);
  return session;
}

export async function loginAdmin(
  username: string,
  password: string
): Promise<AdminSession> {
  const res = await fetch('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'اسم المستخدم أو كلمة المرور غير صحيحة.'));
  }
  const session = (await res.json()) as AdminSession;
  setAdminToken(session.token);
  return session;
}

export async function fetchCurrentAdmin(): Promise<{
  username: string;
  envConfigured: boolean;
} | null> {
  if (!memoryToken) return null;
  const res = await fetch('/api/admin/auth/me', {
    headers: authHeaders(),
  });
  if (!res.ok) {
    setAdminToken(null);
    return null;
  }
  return (await res.json()) as { username: string; envConfigured: boolean };
}

export async function logoutAdmin(): Promise<void> {
  try {
    if (memoryToken) {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: authHeaders(),
      });
    }
  } finally {
    setAdminToken(null);
  }
}

export async function changeAdminCredentials(payload: {
  username: string;
  currentPassword: string;
  newPassword: string;
}): Promise<{ username: string }> {
  const res = await fetch('/api/admin/auth/change-password', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'تعذر تحديث بيانات الدخول.'));
  }
  return (await res.json()) as { username: string };
}

export async function apiFetchAdminArticles(): Promise<ArticleRecord[]> {
  const res = await fetch('/api/admin/articles', {
    headers: authHeaders(),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'تعذر تحميل قائمة المقالات.'));
  }
  const data = (await res.json()) as { articles?: ArticleRecord[] };
  return Array.isArray(data.articles) ? data.articles : [];
}

export async function apiSaveArticle(
  article: Omit<ArticleRecord, 'createdAt' | 'updatedAt' | 'createdAtLabel'>,
  isNew: boolean
): Promise<ArticleRecord> {
  const url = isNew
    ? '/api/admin/articles'
    : `/api/admin/articles/${encodeURIComponent(article.id)}`;
  const res = await fetch(url, {
    method: isNew ? 'POST' : 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(article),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'تعذر حفظ المقال.'));
  }
  const data = (await res.json()) as { article: ArticleRecord };
  return data.article;
}

export async function apiDeleteArticle(articleId: string): Promise<void> {
  const res = await fetch(`/api/admin/articles/${encodeURIComponent(articleId)}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'تعذر حذف المقال.'));
  }
}

export async function apiSeedArticles(
  articles: ArticleRecord[]
): Promise<{ added: number; total: number }> {
  const res = await fetch('/api/admin/articles/seed', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ articles }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'تعذر إضافة المقالات الافتراضية.'));
  }
  return (await res.json()) as { added: number; total: number };
}

export async function apiSaveSiteSettings(
  settings: SiteSettings
): Promise<SiteSettings> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(settings),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'تعذر حفظ الإعدادات.'));
  }
  const data = (await res.json()) as { settings: SiteSettings };
  return data.settings;
}
