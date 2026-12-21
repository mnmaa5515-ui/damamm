import { FormEvent, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  UserPlus,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { claimInitialAdminAccount, isBootstrapLocked } from '../lib/repository';

interface OneTimeSignupProps {
  onGoToAdmin: () => void;
  onGoHome: () => void;
}

function mapSignupError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول مباشرة من لوحة الأدمن.';
    case 'auth/invalid-email':
      return 'صيغة البريد الإلكتروني غير صحيحة.';
    case 'auth/weak-password':
      return 'كلمة المرور ضعيفة، يجب أن تكون 6 أحرف على الأقل.';
    case 'auth/operation-not-allowed':
      return 'تسجيل الدخول بالبريد وكلمة المرور غير مفعّل في Firebase Console.';
    case 'auth/too-many-requests':
      return 'تم تجاوز عدد المحاولات، حاول بعد قليل.';
    default:
      return 'تعذر إنشاء الحساب أو تم إغلاق الرابط بالفعل.';
  }
}

export function OneTimeSignup({ onGoToAdmin, onGoHome }: OneTimeSignupProps) {
  const [checking, setChecking] = useState(true);
  const [locked, setLocked] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [createdEmail, setCreatedEmail] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const robots = document.head.querySelector('meta[name="robots"]');
    const created = !robots;
    const tag = robots ?? document.createElement('meta');
    if (created) {
      tag.setAttribute('name', 'robots');
      document.head.appendChild(tag);
    }
    const prevContent = tag.getAttribute('content');
    tag.setAttribute('content', 'noindex, nofollow');

    return () => {
      if (created) {
        tag.remove();
      } else if (prevContent !== null) {
        tag.setAttribute('content', prevContent);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    isBootstrapLocked()
      .then((isLocked) => {
        if (active) setLocked(isLocked);
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('أدخل بريداً إلكترونياً صحيحاً.');
      return;
    }
    if (password.length < 6) {
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
      return;
    }
    if (password !== confirmPassword) {
      setError('كلمتا المرور غير متطابقتين.');
      return;
    }

    setSubmitting(true);
    let createdNewUser = false;
    try {
      const stillLocked = await isBootstrapLocked();
      if (stillLocked) {
        setLocked(true);
        setError('تم استخدام هذا الرابط مسبقاً وأُغلق نهائياً.');
        return;
      }

      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      createdNewUser = true;

      // Atomically claim /bootstrap/owner and register /admins/{uid}
      await claimInitialAdminAccount(cred.user.uid, cred.user.email || cleanEmail);

      setCreatedEmail(cred.user.email || cleanEmail);
      setCompleted(true);
      setLocked(true);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      if (createdNewUser) {
        try {
          await signOut(auth);
        } catch {
          // ignore sign-out error
        }
        const nowLocked = await isBootstrapLocked();
        if (nowLocked) {
          setLocked(true);
          setError('تم إنشاء حساب المدير المسموح به بالفعل وأُغلق هذا الرابط نهائياً.');
          return;
        }
      }
      setError(mapSignupError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-[80vh] bg-[#F6F9FC] flex items-center justify-center p-6">
        <p className="text-sm text-[#475569]">جارٍ التحقق من حالة الرابط...</p>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="min-h-[80vh] bg-[#F6F9FC] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[#F0FDF4] text-[#15803D] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-[#0C2340]">
              تم إنشاء حساب المدير بنجاح
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              تم تسجيل الحساب (<span dir="ltr">{createdEmail}</span>) وتفعيله
              مباشرة بدون الحاجة لتأكيد البريد الإلكتروني، كما تم إغلاق رابط{' '}
              <span dir="ltr">/account/create/</span> نهائياً ولا يمكن استخدامه
              مرة أخرى.
            </p>
          </div>
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={onGoToAdmin}
              className="w-full py-3 px-5 rounded-lg bg-[#0C2340] text-white text-sm font-medium hover:bg-[#143359] cursor-pointer"
            >
              الانتقال إلى لوحة الأدمن
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="w-full py-2.5 px-5 rounded-lg text-sm text-[#475569] hover:text-[#0C2340] cursor-pointer"
            >
              العودة إلى الموقع الرئيسي
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (locked) {
    return (
      <div className="min-h-[80vh] bg-[#F6F9FC] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-[#0C2340]">
              هذا الرابط مغلق نهائياً
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              تم استخدام رابط إنشاء الحساب (<span dir="ltr">/account/create/</span>)
              لإنشاء حساب مدير واحد بالفعل، ولا يمكن استخدامه مرة أخرى.
            </p>
          </div>
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={onGoToAdmin}
              className="w-full py-3 px-5 rounded-lg bg-[#0C2340] text-white text-sm font-medium hover:bg-[#143359] cursor-pointer"
            >
              تسجيل الدخول إلى لوحة الأدمن
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="w-full py-2.5 px-5 rounded-lg text-sm text-[#475569] hover:text-[#0C2340] cursor-pointer"
            >
              العودة إلى الموقع الرئيسي
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] bg-[#F6F9FC] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 space-y-6">
        <div className="text-center space-y-2.5">
          <div className="w-12 h-12 rounded-xl bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center mx-auto">
            <UserPlus className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-[#0C2340]">
            إنشاء حساب المدير (لمرة واحدة)
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            أدخل البريد الإلكتروني وكلمة المرور لإنشاء حساب المدير الوحيد. فور
            إنشاء الحساب سيُغلق رابط <span dir="ltr">/account/create/</span> تلقائياً
            وإلى الأبد.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FCA5A5] rounded-lg p-3 text-center leading-relaxed"
          >
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" autoComplete="on">
          <div>
            <label
              htmlFor="signup-email"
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
                id="signup-email"
                type="email"
                dir="ltr"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full h-11 pr-10 pl-3.5 text-sm text-right rounded-lg border border-[#CBD5E1] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/25 focus:border-[#0284C7]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="signup-password"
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
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

          <div>
            <label
              htmlFor="signup-password-confirm"
              className="block text-sm font-medium text-[#0C2340] mb-1.5"
            >
              تأكيد كلمة المرور
            </label>
            <input
              id="signup-password-confirm"
              type={showPassword ? 'text' : 'password'}
              dir="ltr"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-11 px-3.5 text-sm text-right rounded-lg border border-[#CBD5E1] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/25 focus:border-[#0284C7]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-5 rounded-lg bg-[#0C2340] text-white text-sm font-medium hover:bg-[#143359] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'جارٍ إنشاء الحساب...' : 'إنشاء الحساب وإغلاق الرابط'}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs pt-1">
          <button
            type="button"
            onClick={onGoToAdmin}
            className="text-[#0284C7] hover:underline cursor-pointer"
          >
            لديك حساب بالفعل؟ تسجيل الدخول
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="text-[#475569] hover:text-[#0C2340] cursor-pointer"
          >
            العودة إلى الموقع
          </button>
        </div>
      </div>
    </div>
  );
}
