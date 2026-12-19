import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 8;

const ENV_COMPARE_SALT = crypto.randomBytes(16).toString('hex');

interface StoredArticle {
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
  createdAt: string;
  updatedAt: string;
  createdAtLabel: string;
}

interface StoredSiteSettings {
  brandName: string;
  siteDescription: string;
  phoneDisplay: string;
  whatsappNumber: string;
  email: string;
  workingHours: string;
  coverageStatement: string;
  faviconUrl: string;
  ogImageUrl: string;
  seoTitle: string;
  seoDescription: string;
  googleSiteVerification: string;
  ga4MeasurementId: string;
  googleAdsId: string;
  googleAdsConversionLabel: string;
  updatedAt: string;
}

interface ClaimedAdmin {
  username: string;
  passwordSalt: string;
  passwordHash: string;
  claimedAt: string;
}

interface StoreData {
  settings: StoredSiteSettings | null;
  articles: StoredArticle[];
  claimedAdmin: ClaimedAdmin | null;
}

interface SessionEntry {
  username: string;
  expiresAt: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface AuthedRequest extends Request {
  adminUsername?: string;
  adminToken?: string;
}

const sessions = new Map<string, SessionEntry>();
const loginAttempts = new Map<string, RateLimitEntry>();

function readStore(): StoreData {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { settings: null, articles: [], claimedAdmin: null };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      settings: parsed.settings ?? null,
      articles: Array.isArray(parsed.articles) ? parsed.articles : [],
      claimedAdmin: parsed.claimedAdmin ?? null,
    };
  } catch {
    return { settings: null, articles: [], claimedAdmin: null };
  }
}

function writeStore(next: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpPath = path.resolve(DATA_DIR, `store.${crypto.randomUUID()}.tmp`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep) || !STORE_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store path');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string, salt: string): Buffer {
  return crypto.scryptSync(password, salt, 64);
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = hashPassword(a, ENV_COMPARE_SALT);
  const hashB = hashPassword(b, ENV_COMPARE_SALT);
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyPasswordAgainstHash(password: string, salt: string, hexHash: string): boolean {
  const derived = hashPassword(password, salt);
  const expected = Buffer.from(hexHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function isEnvAuthConfigured(): boolean {
  return typeof process.env.ADMIN_PASSWORD === 'string' && process.env.ADMIN_PASSWORD.trim().length > 0;
}

function getEnvUsername(): string {
  const raw = (process.env.ADMIN_USERNAME ?? '').trim();
  return raw || 'admin';
}

function createSession(username: string): string {
  const now = Date.now();
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) {
      sessions.delete(key);
    }
  }
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { username, expiresAt: now + SESSION_TTL_MS });
  return token;
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const existing = loginAttempts.get(ip);
  if (!existing || existing.resetAt <= now) {
    return { allowed: true };
  }
  if (existing.count >= RATE_MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((existing.resetAt - now) / 1000),
    };
  }
  return { allowed: true };
}

function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const existing = loginAttempts.get(ip);
  if (!existing || existing.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
  } else {
    existing.count += 1;
    loginAttempts.set(ip, existing);
  }
}

function clearRateLimit(ip: string): void {
  loginAttempts.delete(ip);
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'يرجى تسجيل الدخول أولاً.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length < 32) {
    res.status(401).json({ error: 'جلسة غير صالحة.' });
    return;
  }
  const session = sessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    sessions.delete(token);
    res.status(401).json({ error: 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً.' });
    return;
  }
  req.adminUsername = session.username;
  req.adminToken = token;
  next();
}

function isSafeUrl(url: string): boolean {
  if (url === '') return true;
  if (url.length > 500) return false;
  return /^https:\/\/[^\s]+$/.test(url) || /^\/[^\s/][^\s]*$/.test(url);
}

function isValidId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

function sanitizeSlug(raw: string): string {
  return raw
    .trim()
    .replace(/[\s/?#%]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

function makeDocId(prefix: string): string {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
}

function toStringField(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function validateSettingsPayload(body: unknown): { ok: true; data: StoredSiteSettings } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'بيانات الإعدادات غير صالحة.' };
  }
  const raw = body as Record<string, unknown>;
  const brandName = toStringField(raw.brandName, 80);
  const siteDescription = toStringField(raw.siteDescription, 320);
  const phoneDisplay = toStringField(raw.phoneDisplay, 24);
  const whatsappNumber = toStringField(raw.whatsappNumber, 24).replace(/\D/g, '').slice(0, 15);
  const email = toStringField(raw.email, 120);
  const workingHours = toStringField(raw.workingHours, 100);
  const coverageStatement = toStringField(raw.coverageStatement, 120);
  const faviconUrl = toStringField(raw.faviconUrl, 500);
  const ogImageUrl = toStringField(raw.ogImageUrl, 500);
  const seoTitle = toStringField(raw.seoTitle, 120);
  const seoDescription = toStringField(raw.seoDescription, 260);
  const googleSiteVerification = toStringField(raw.googleSiteVerification, 120);
  const ga4MeasurementId = toStringField(raw.ga4MeasurementId, 32).toUpperCase();
  const googleAdsId = toStringField(raw.googleAdsId, 32).toUpperCase();
  const googleAdsConversionLabel = toStringField(raw.googleAdsConversionLabel, 64);

  if (brandName.length < 2) return { ok: false, error: 'اسم الموقع قصير جداً.' };
  if (siteDescription.length < 10) return { ok: false, error: 'وصف الموقع قصير جداً.' };
  if (phoneDisplay.length < 7) return { ok: false, error: 'رقم الهاتف غير صالح.' };
  if (!/^[0-9]{9,15}$/.test(whatsappNumber)) {
    return { ok: false, error: 'رقم الواتساب يجب أن يكون بصيغة دولية صحيحة مثل 966572572420.' };
  }
  if (!isSafeUrl(faviconUrl)) return { ok: false, error: 'رابط أيقونة الموقع غير آمن.' };
  if (!isSafeUrl(ogImageUrl)) return { ok: false, error: 'رابط صورة المشاركة غير آمن.' };
  if (seoTitle.length < 5) return { ok: false, error: 'عنوان SEO الرئيسي قصير جداً.' };
  if (seoDescription.length < 10) return { ok: false, error: 'وصف SEO الرئيسي قصير جداً.' };
  if (!/^[a-zA-Z0-9_-]{0,120}$/.test(googleSiteVerification)) {
    return { ok: false, error: 'كود التحقق من Google Search Console غير صالح.' };
  }
  if (!/^(|G-[A-Z0-9]{6,14})$/.test(ga4MeasurementId)) {
    return { ok: false, error: 'معرّف GA4 يجب أن يبدأ بـ G-.' };
  }
  if (!/^(|AW-[0-9]{6,14})$/.test(googleAdsId)) {
    return { ok: false, error: 'معرّف Google Ads يجب أن يبدأ بـ AW-.' };
  }
  if (!/^[a-zA-Z0-9_-]{0,64}$/.test(googleAdsConversionLabel)) {
    return { ok: false, error: 'ملصق التحويل في Google Ads غير صالح.' };
  }

  return {
    ok: true,
    data: {
      brandName,
      siteDescription,
      phoneDisplay,
      whatsappNumber,
      email,
      workingHours,
      coverageStatement,
      faviconUrl,
      ogImageUrl,
      seoTitle,
      seoDescription,
      googleSiteVerification,
      ga4MeasurementId,
      googleAdsId,
      googleAdsConversionLabel,
      updatedAt: new Date().toISOString(),
    },
  };
}

function validateArticlePayload(
  body: unknown,
  authorId: string,
  existing?: StoredArticle
): { ok: true; data: StoredArticle } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'بيانات المقال غير صالحة.' };
  }
  const raw = body as Record<string, unknown>;
  const id = existing ? existing.id : (typeof raw.id === 'string' && isValidId(raw.id) ? raw.id : makeDocId('art'));
  const title = toStringField(raw.title, 140);
  const slug = sanitizeSlug(toStringField(raw.slug, 120) || title) || id;
  const excerpt = toStringField(raw.excerpt, 320);
  const content = toStringField(raw.content, 25000);
  const category = toStringField(raw.category, 60);
  const authorName = toStringField(raw.authorName, 80);
  const coverImage = toStringField(raw.coverImage, 500);
  const coverImageAlt = toStringField(raw.coverImageAlt, 180);
  const readTimeNum = Number(raw.readTimeMinutes);
  const readTimeMinutes = Number.isFinite(readTimeNum)
    ? Math.max(1, Math.min(60, Math.round(readTimeNum)))
    : 3;
  const status: 'published' | 'draft' = raw.status === 'draft' ? 'draft' : 'published';
  const metaTitle = toStringField(raw.metaTitle, 120);
  const metaDescription = toStringField(raw.metaDescription, 220);
  const focusKeyword = toStringField(raw.focusKeyword, 80);
  const canonicalUrl = toStringField(raw.canonicalUrl, 300);

  if (title.length < 3) return { ok: false, error: 'عنوان المقال يجب أن يكون 3 أحرف على الأقل.' };
  if (slug.length < 2 || /[\s/?#%]/.test(slug)) return { ok: false, error: 'رابط المقال (Slug) غير صالح.' };
  if (excerpt.length < 10) return { ok: false, error: 'ملخص المقال يجب أن يكون 10 أحرف على الأقل.' };
  if (content.length < 20) return { ok: false, error: 'محتوى المقال يجب أن يكون 20 حرفاً على الأقل.' };
  if (category.length < 2) return { ok: false, error: 'اختر تصنيفاً للمقال.' };
  if (authorName.length < 2) return { ok: false, error: 'أدخل اسم الكاتب.' };
  if (!isSafeUrl(coverImage)) return { ok: false, error: 'رابط صورة المقال غير آمن.' };
  if (canonicalUrl !== '' && !/^https:\/\/[^\s]+$/.test(canonicalUrl)) {
    return { ok: false, error: 'الرابط الأساسي (Canonical) يجب أن يبدأ بـ https://.' };
  }

  const nowIso = new Date().toISOString();
  const createdAt = existing ? existing.createdAt : nowIso;

  return {
    ok: true,
    data: {
      id,
      title,
      slug,
      excerpt,
      content,
      category,
      authorName,
      coverImage,
      coverImageAlt,
      readTimeMinutes,
      status,
      metaTitle,
      metaDescription,
      focusKeyword,
      canonicalUrl,
      authorId: existing ? existing.authorId : authorId,
      createdAt,
      updatedAt: nowIso,
      createdAtLabel: createdAt.slice(0, 10),
    },
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  // Never serve runtime data or environment files via dev/static middleware
  app.use((req, res, next) => {
    const reqPath = req.path.toLowerCase();
    if (reqPath === '/data' || reqPath.startsWith('/data/') || reqPath.startsWith('/.env') || reqPath.endsWith('store.json')) {
      res.status(404).end();
      return;
    }
    next();
  });

  // ---- Public API ----
  app.get('/api/public/settings', (_req, res) => {
    const store = readStore();
    res.json({ settings: store.settings });
  });

  app.get('/api/public/articles', (_req, res) => {
    const store = readStore();
    const published = store.articles
      .filter((a) => a.status === 'published')
      .sort((a, b) => (b.createdAtLabel || '').localeCompare(a.createdAtLabel || ''))
      .slice(0, 50);
    res.json({ articles: published });
  });

  // ---- Admin Auth API ----
  app.get('/api/admin/auth/status', (_req, res) => {
    const envConfigured = isEnvAuthConfigured();
    const store = readStore();
    const setupRequired = !envConfigured && !store.claimedAdmin;
    res.json({
      envConfigured,
      setupRequired,
      defaultUsername: setupRequired ? 'admin' : null,
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    const envConfigured = isEnvAuthConfigured();
    const store = readStore();
    if (envConfigured || store.claimedAdmin) {
      res.status(409).json({ error: 'تم إعداد بيانات المدير مسبقاً.' });
      return;
    }
    const raw = (req.body ?? {}) as Record<string, unknown>;
    const username = toStringField(raw.username, 40);
    const password = typeof raw.password === 'string' ? raw.password : '';

    if (!/^[a-zA-Z0-9_.-]{3,40}$/.test(username)) {
      res.status(400).json({ error: 'اسم المستخدم يجب أن يكون بين 3 و40 حرفاً إنجليزياً أو رقماً.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'كلمة المرور يجب أن تكون بين 6 و128 حرفاً.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt).toString('hex');
    store.claimedAdmin = {
      username,
      passwordSalt: salt,
      passwordHash: hash,
      claimedAt: new Date().toISOString(),
    };
    writeStore(store);

    const token = createSession(username);
    res.status(201).json({ token, username, envConfigured: false });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const ip = req.ip || 'unknown';
    const limit = checkRateLimit(ip);
    if (!limit.allowed) {
      res.status(429).json({
        error: `تم تجاوز عدد المحاولات المسموح به. حاول بعد ${limit.retryAfterSec ?? 60} ثانية.`,
      });
      return;
    }

    const raw = (req.body ?? {}) as Record<string, unknown>;
    const username = toStringField(raw.username, 64);
    const password = typeof raw.password === 'string' ? raw.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'يرجى إدخال اسم المستخدم وكلمة المرور.' });
      return;
    }

    const envConfigured = isEnvAuthConfigured();
    if (envConfigured) {
      const expectedUser = getEnvUsername();
      const expectedPass = process.env.ADMIN_PASSWORD!.trim();
      const userOk = safeEqualText(username, expectedUser);
      const passOk = safeEqualText(password, expectedPass);
      if (!userOk || !passOk) {
        recordFailedAttempt(ip);
        res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة.' });
        return;
      }
      clearRateLimit(ip);
      const token = createSession(expectedUser);
      res.json({ token, username: expectedUser, envConfigured: true });
      return;
    }

    const store = readStore();
    if (!store.claimedAdmin) {
      res.status(403).json({ error: 'لم يتم إعداد حساب المدير بعد.' });
      return;
    }

    const userOk = safeEqualText(username, store.claimedAdmin.username);
    const passOk = verifyPasswordAgainstHash(
      password,
      store.claimedAdmin.passwordSalt,
      store.claimedAdmin.passwordHash
    );
    if (!userOk || !passOk) {
      recordFailedAttempt(ip);
      res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة.' });
      return;
    }

    clearRateLimit(ip);
    const token = createSession(store.claimedAdmin.username);
    res.json({ token, username: store.claimedAdmin.username, envConfigured: false });
  });

  app.get('/api/admin/auth/me', requireAdmin, (req: AuthedRequest, res) => {
    res.json({
      username: req.adminUsername,
      envConfigured: isEnvAuthConfigured(),
    });
  });

  app.post('/api/admin/auth/logout', requireAdmin, (req: AuthedRequest, res) => {
    if (req.adminToken) {
      sessions.delete(req.adminToken);
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/auth/change-password', requireAdmin, (req: AuthedRequest, res) => {
    if (isEnvAuthConfigured()) {
      res.status(400).json({
        error: 'كلمة المرور مُدارة من إعدادات البيئة (Secrets) ولا يمكن تعديلها من هنا.',
      });
      return;
    }
    const store = readStore();
    if (!store.claimedAdmin) {
      res.status(400).json({ error: 'لا يوجد حساب مدير محفوظ.' });
      return;
    }
    const raw = (req.body ?? {}) as Record<string, unknown>;
    const currentPassword = typeof raw.currentPassword === 'string' ? raw.currentPassword : '';
    const newPassword = typeof raw.newPassword === 'string' ? raw.newPassword : '';
    const newUsername = toStringField(raw.username, 40) || store.claimedAdmin.username;

    if (!/^[a-zA-Z0-9_.-]{3,40}$/.test(newUsername)) {
      res.status(400).json({ error: 'اسم المستخدم غير صالح.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.' });
      return;
    }

    const ok = verifyPasswordAgainstHash(
      currentPassword,
      store.claimedAdmin.passwordSalt,
      store.claimedAdmin.passwordHash
    );
    if (!ok) {
      res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(newPassword, salt).toString('hex');
    store.claimedAdmin = {
      username: newUsername,
      passwordSalt: salt,
      passwordHash: hash,
      claimedAt: store.claimedAdmin.claimedAt,
    };
    writeStore(store);

    // Refresh current session username and revoke other sessions
    const activeToken = req.adminToken;
    for (const key of sessions.keys()) {
      if (key !== activeToken) sessions.delete(key);
    }
    if (activeToken) {
      sessions.set(activeToken, { username: newUsername, expiresAt: Date.now() + SESSION_TTL_MS });
    }
    res.json({ ok: true, username: newUsername });
  });

  // ---- Protected Admin Data API ----
  app.get('/api/admin/articles', requireAdmin, (_req, res) => {
    const store = readStore();
    const list = [...store.articles]
      .sort((a, b) => (b.createdAtLabel || '').localeCompare(a.createdAtLabel || ''))
      .slice(0, 100);
    res.json({ articles: list });
  });

  app.post('/api/admin/articles', requireAdmin, (req: AuthedRequest, res) => {
    const validation = validateArticlePayload(req.body, req.adminUsername || 'admin');
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }
    const store = readStore();
    const exists = store.articles.some((a) => a.id === validation.data.id);
    if (exists) {
      validation.data.id = makeDocId('art');
    }
    store.articles.unshift(validation.data);
    writeStore(store);
    res.status(201).json({ article: validation.data });
  });

  app.put('/api/admin/articles/:id', requireAdmin, (req: AuthedRequest, res) => {
    const id = req.params.id;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'معرّف المقال غير صالح.' });
      return;
    }
    const store = readStore();
    const idx = store.articles.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'المقال غير موجود.' });
      return;
    }
    const validation = validateArticlePayload(req.body, req.adminUsername || 'admin', store.articles[idx]);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }
    store.articles[idx] = validation.data;
    writeStore(store);
    res.json({ article: validation.data });
  });

  app.delete('/api/admin/articles/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'معرّف المقال غير صالح.' });
      return;
    }
    const store = readStore();
    const before = store.articles.length;
    store.articles = store.articles.filter((a) => a.id !== id);
    if (store.articles.length === before) {
      res.status(404).json({ error: 'المقال غير موجود.' });
      return;
    }
    writeStore(store);
    res.json({ ok: true });
  });

  app.post('/api/admin/articles/seed', requireAdmin, (req: AuthedRequest, res) => {
    const raw = (req.body ?? {}) as Record<string, unknown>;
    const items = Array.isArray(raw.articles) ? raw.articles.slice(0, 10) : [];
    const store = readStore();
    const existingIds = new Set(store.articles.map((a) => a.id));
    let added = 0;

    for (const item of items) {
      const validated = validateArticlePayload(item, req.adminUsername || 'admin');
      if (!validated.ok) continue;
      if (existingIds.has(validated.data.id)) continue;
      store.articles.push(validated.data);
      existingIds.add(validated.data.id);
      added += 1;
    }
    writeStore(store);
    res.status(201).json({ added, total: store.articles.length });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const validation = validateSettingsPayload(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }
    const store = readStore();
    store.settings = validation.data;
    writeStore(store);
    res.json({ settings: validation.data });
  });

  // Unknown API routes return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'المسار غير موجود.' });
  });

  // ---- Frontend Hosting ----
  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
