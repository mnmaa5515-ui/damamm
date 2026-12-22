import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import {
  AdminRecord,
  ArticleRecord,
  DEFAULT_SITE_SETTINGS,
  SiteSettings,
} from '../data/siteData';
import {
  INITIAL_ADMIN_EMAIL,
  OperationType,
  db,
  handleFirestoreError,
} from './firebase';

function formatTimestamp(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString().split('T')[0];
  }
  if (typeof ts === 'string' && ts.length >= 10) {
    return ts.slice(0, 10);
  }
  return new Date().toISOString().split('T')[0];
}

export function sanitizeSlug(raw: string): string {
  return raw
    .trim()
    .replace(/[\s/?#%]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

export function makeSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const path = 'settings/site';
  try {
    const snap = await getDoc(doc(db, 'settings', 'site'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...(snap.data() as Partial<SiteSettings>) };
  } catch (error) {
    // Public fallback gracefully handles first load / offline preview while logging context
    console.warn('Could not load site settings from Firestore, using defaults:', error);
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const path = 'settings/site';
  const payload = {
    brandName: settings.brandName.trim().slice(0, 80),
    siteDescription: settings.siteDescription.trim().slice(0, 320),
    phoneDisplay: settings.phoneDisplay.trim().slice(0, 24),
    whatsappNumber: settings.whatsappNumber.replace(/\D/g, '').slice(0, 15),
    email: settings.email.trim().slice(0, 120),
    workingHours: settings.workingHours.trim().slice(0, 100),
    coverageStatement: settings.coverageStatement.trim().slice(0, 120),
    faviconUrl: settings.faviconUrl.trim().slice(0, 500),
    ogImageUrl: settings.ogImageUrl.trim().slice(0, 500),
    seoTitle: settings.seoTitle.trim().slice(0, 120),
    seoDescription: settings.seoDescription.trim().slice(0, 260),
    googleSiteVerification: settings.googleSiteVerification.trim().slice(0, 120),
    ga4MeasurementId: settings.ga4MeasurementId.trim().slice(0, 32),
    googleAdsId: settings.googleAdsId.trim().slice(0, 32),
    googleAdsConversionLabel: settings.googleAdsConversionLabel.trim().slice(0, 64),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'settings', 'site');
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublishedArticles(): Promise<ArticleRecord[]> {
  const path = 'articles';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as Omit<ArticleRecord, 'id'>;
        const tsMs =
          data.createdAt instanceof Timestamp
            ? data.createdAt.toMillis()
            : 0;
        return {
          ...data,
          id: d.id,
          createdAtLabel: formatTimestamp(data.createdAt),
          __tsMs: tsMs,
        };
      })
      .sort((a, b) => {
        if (b.__tsMs !== a.__tsMs) return b.__tsMs - a.__tsMs;
        return (b.createdAtLabel || '').localeCompare(a.createdAtLabel || '');
      })
      .map(({ __tsMs: _ignored, ...rest }) => rest);
  } catch (error) {
    console.warn('Could not load published articles from Firestore:', error);
    return [];
  }
}

export async function fetchAllArticlesForAdmin(): Promise<ArticleRecord[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as Omit<ArticleRecord, 'id'>;
        return {
          ...data,
          id: d.id,
          createdAtLabel: formatTimestamp(data.createdAt),
        };
      })
      .sort((a, b) => (b.createdAtLabel || '').localeCompare(a.createdAtLabel || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveArticle(
  article: Omit<ArticleRecord, 'createdAt' | 'updatedAt' | 'createdAtLabel'>,
  authorUid: string,
  isNew: boolean
): Promise<string> {
  const docId = isNew ? makeSafeDocId('art') : article.id;
  const path = `articles/${docId}`;
  const safeSlug = sanitizeSlug(article.slug || article.title);

  const shared = {
    title: article.title.trim().slice(0, 140),
    slug: safeSlug || docId,
    excerpt: article.excerpt.trim().slice(0, 320),
    content: article.content.trim().slice(0, 25000),
    category: article.category.trim().slice(0, 60),
    authorName: article.authorName.trim().slice(0, 80),
    coverImage: article.coverImage.trim().slice(0, 500),
    coverImageAlt: article.coverImageAlt.trim().slice(0, 180),
    readTimeMinutes: Math.max(1, Math.min(60, Math.round(Number(article.readTimeMinutes) || 3))),
    status: article.status === 'draft' ? 'draft' : 'published',
    metaTitle: article.metaTitle.trim().slice(0, 120),
    metaDescription: article.metaDescription.trim().slice(0, 220),
    focusKeyword: article.focusKeyword.trim().slice(0, 80),
    canonicalUrl: article.canonicalUrl.trim().slice(0, 300),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'articles', docId);
    if (isNew) {
      await setDoc(ref, {
        ...shared,
        authorId: authorUid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, shared);
    }
    return docId;
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function removeArticle(articleId: string): Promise<void> {
  const path = `articles/${articleId}`;
  try {
    await deleteDoc(doc(db, 'articles', articleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function checkIsAdmin(
  uid: string,
  email: string | null,
  emailVerified: boolean
): Promise<boolean> {
  if (
    emailVerified &&
    email &&
    email.toLowerCase() === INITIAL_ADMIN_EMAIL.toLowerCase()
  ) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    console.warn('Admin role check denied:', error);
    return false;
  }
}

export async function fetchAdminUsers(): Promise<AdminRecord[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as { role: 'admin'; email: string; createdAt?: unknown };
      return {
        uid: d.id,
        role: data.role,
        email: data.email,
        createdAt: data.createdAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminUser(uid: string, email: string): Promise<void> {
  const cleanUid = uid.trim();
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      role: 'admin',
      email: email.trim().toLowerCase().slice(0, 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminUser(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function isBootstrapLocked(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'bootstrap', 'owner'));
    return snap.exists();
  } catch (error) {
    console.warn('Could not check bootstrap lock state:', error);
    return true;
  }
}

export async function claimInitialAdminAccount(
  uid: string,
  email: string
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase().slice(0, 160);
  const path = 'bootstrap/owner';
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'bootstrap', 'owner'), {
      claimed: true,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'admins', uid), {
      role: 'admin',
      email: cleanEmail,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
