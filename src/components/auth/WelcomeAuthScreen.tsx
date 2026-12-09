import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  MapPin,
  Phone,
  Shield,
  User,
} from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { getAgeGroup, sanitizeUserText } from '../../logic/vibeRules';
import { SafeImage } from '../ui/SafeImage';
import { SPRING_ORGANIC, SPRING_SNAPPY } from '../ui/MotionPrimitives';

type AuthPanelMode = 'welcome' | 'register' | 'complete-profile' | 'login';
type SignupMethod = 'apple' | 'google' | 'email' | 'phone';

const WELCOME_PHOTO_URL =
  '/assets/aistudio/Concept_de_convivialit__amis_amiti__poing___Photo_Premium_bac3cb3b.jpg';

function VibeVennLogo() {
  return (
    <div
      aria-hidden="true"
      className="relative w-28 h-24 mx-auto select-none pointer-events-none"
    >
      <div className="absolute left-3 top-0 w-16 h-16 rounded-full bg-[#8B6BFF] mix-blend-screen opacity-95 shadow-[0_0_28px_rgba(139,107,255,0.45)]" />
      <div className="absolute right-3 top-0 w-16 h-16 rounded-full bg-[#5CF5DE] mix-blend-screen opacity-95 shadow-[0_0_28px_rgba(92,245,222,0.4)]" />
      <div className="absolute left-1/2 -translate-x-1/2 bottom-0 w-16 h-16 rounded-full bg-[#FF6688] mix-blend-screen opacity-95 shadow-[0_0_28px_rgba(255,102,136,0.45)]" />
    </div>
  );
}

function AppleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current shrink-0" aria-hidden="true">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
  );
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function SparkleStarsGlyph() {
  return (
    <svg viewBox="0 0 28 28" className="w-7 h-7 shrink-0 inline-block" aria-hidden="true">
      <defs>
        <linearGradient id="vibe-gold-sparkle" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFE17D" />
          <stop offset="100%" stopColor="#FFA938" />
        </linearGradient>
      </defs>
      <path
        fill="url(#vibe-gold-sparkle)"
        d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"
      />
      <path
        fill="url(#vibe-gold-sparkle)"
        d="M22.5 16L23.7 19.3L27 20.5L23.7 21.7L22.5 25L21.3 21.7L18 20.5L21.3 19.3L22.5 16Z"
      />
    </svg>
  );
}

function isValidEmailOrPhone(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.includes('@')) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
  }
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 8;
}

function suggestUsername(first: string, last: string): string {
  const cleanFirst = first.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanLast = last.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (cleanFirst && cleanLast) return `${cleanFirst}.${cleanLast.slice(0, 4)}`;
  return cleanFirst || cleanLast || '';
}

export function WelcomeAuthScreen() {
  const {
    state: { profiles, interests },
    locale,
    toggleLocale,
    t,
    localize,
    firebaseUser,
    needsCloudOnboarding,
    signInWithGoogle,
    signInWithApple,
    signInWithProfile,
    registerAccount,
    continueAsGuest,
  } = useVibe();

  const [mode, setMode] = useState<AuthPanelMode>(() =>
    needsCloudOnboarding ? 'complete-profile' : 'welcome'
  );
  const [signupMethod, setSignupMethod] = useState<SignupMethod>(() => {
    if (!needsCloudOnboarding) return 'email';
    return firebaseUser?.providerData[0]?.providerId === 'apple.com' ? 'apple' : 'google';
  });
  const [socialLoading, setSocialLoading] = useState<'apple' | 'google' | null>(null);
  const [isSubmittingProfile, setIsSubmittingProfile] = useState(false);

  // Step 2: Sign-up method screen state
  const [regContact, setRegContact] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  // Step 3: Complete profile onboarding state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [profileUsername, setProfileUsername] = useState('');
  const [usernameEditedManually, setUsernameEditedManually] = useState(false);
  const [birthDate, setBirthDate] = useState('2005-05-14');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [city, setCity] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['int_music', 'int_design']);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Login state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const agePreview = useMemo(() => getAgeGroup(birthDate), [birthDate]);
  const isMinorPreview = agePreview.age >= 15 && agePreview.age < 18;

  const methodLabel = useMemo(() => {
    switch (signupMethod) {
      case 'apple':
        return t.auth.methodApple;
      case 'google':
        return t.auth.methodGoogle;
      case 'phone':
        return t.auth.methodPhone;
      case 'email':
      default:
        return t.auth.methodEmail;
    }
  }, [signupMethod, t.auth]);

  useEffect(() => {
    if (!needsCloudOnboarding || !firebaseUser) return;
    const rawName = (firebaseUser.displayName || '').trim();
    const parts = rawName.split(/\s+/).filter(Boolean);
    const derivedFirst = parts[0] || '';
    const derivedLast = parts.slice(1).join(' ');
    if (derivedFirst && !firstName) setFirstName(derivedFirst);
    if (derivedLast && !lastName) setLastName(derivedLast);
    if (!usernameEditedManually && !profileUsername) {
      const emailHint = (firebaseUser.email || '').split('@')[0] || '';
      const suggested = suggestUsername(derivedFirst, derivedLast) || emailHint.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 18);
      if (suggested) setProfileUsername(suggested);
    }
    const detectedMethod: SignupMethod =
      firebaseUser.providerData[0]?.providerId === 'apple.com' ? 'apple' : 'google';
    setSignupMethod(detectedMethod);
    setMode('complete-profile');
  }, [needsCloudOnboarding, firebaseUser, firstName, lastName, usernameEditedManually, profileUsername]);

  const enterCompleteProfile = (method: SignupMethod, prefillPhone = '', prefillHandle = '') => {
    setSignupMethod(method);
    if (prefillPhone) {
      setPhoneNumber(prefillPhone);
    }
    if (prefillHandle && !usernameEditedManually && !profileUsername) {
      setProfileUsername(prefillHandle);
    }
    setProfileError(null);
    setMode('complete-profile');
  };

  const handleSocialChoice = async (provider: 'apple' | 'google') => {
    if (socialLoading !== null) return;
    setRegError(null);
    setLoginError(null);
    setSocialLoading(provider);
    try {
      const res =
        provider === 'apple' ? await signInWithApple() : await signInWithGoogle();
      if (res.status === 'needs_profile') {
        const rawName = (res.user?.displayName || '').trim();
        const parts = rawName.split(/\s+/).filter(Boolean);
        const derivedFirst = parts[0] || '';
        const derivedLast = parts.slice(1).join(' ');
        if (derivedFirst && !firstName) setFirstName(derivedFirst);
        if (derivedLast && !lastName) setLastName(derivedLast);
        const emailHint = (res.user?.email || '').split('@')[0] || '';
        const suggested =
          suggestUsername(derivedFirst, derivedLast) ||
          emailHint.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 18);
        enterCompleteProfile(provider, '', suggested);
      } else if (res.status === 'error') {
        const isClosed =
          res.errorCode === 'auth/popup-closed-by-user' ||
          res.errorCode === 'auth/cancelled-popup-request';
        const isNotEnabled = res.errorCode === 'auth/operation-not-allowed';
        const msg = isClosed
          ? provider === 'apple'
            ? t.auth.errApplePopupClosed
            : t.auth.errGooglePopupClosed
          : isNotEnabled && provider === 'apple'
          ? t.auth.errAppleNotEnabled
          : provider === 'apple'
          ? t.auth.errAppleAuth
          : t.auth.errGoogleAuth;
        if (mode === 'login') {
          setLoginError(msg);
        } else {
          setRegError(msg);
        }
      }
    } finally {
      setSocialLoading(null);
    }
  };

  const handleMethodSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmailOrPhone(regContact)) {
      setRegError(t.auth.errContactInvalid);
      return;
    }
    if (regPassword.trim().length < 6) {
      setRegError(t.auth.errPasswordShort);
      return;
    }
    setRegError(null);
    const trimmed = regContact.trim();
    if (trimmed.includes('@')) {
      const handleHint = trimmed
        .split('@')[0]
        .toLowerCase()
        .replace(/[^a-z0-9._-]/g, '')
        .slice(0, 18);
      enterCompleteProfile('email', '', handleHint);
    } else {
      enterCompleteProfile('phone', trimmed, '');
    }
  };

  const handleFirstNameChange = (val: string) => {
    setFirstName(val);
    if (!usernameEditedManually) {
      setProfileUsername(suggestUsername(val, lastName));
    }
    if (profileError) setProfileError(null);
  };

  const handleLastNameChange = (val: string) => {
    setLastName(val);
    if (!usernameEditedManually) {
      setProfileUsername(suggestUsername(firstName, val));
    }
    if (profileError) setProfileError(null);
  };

  const toggleProfileInterest = (interestId: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interestId) ? prev.filter((id) => id !== interestId) : [...prev, interestId]
    );
    if (profileError) setProfileError(null);
  };

  const handleCompleteProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingProfile) return;
    if (firstName.trim().length < 2) {
      setProfileError(t.auth.errFirstNameShort);
      return;
    }
    if (lastName.trim().length < 2) {
      setProfileError(t.auth.errLastNameShort);
      return;
    }
    const cleanHandle = profileUsername.trim().replace(/^@+/, '');
    if (cleanHandle.length < 3) {
      setProfileError(t.auth.errUsernameShort);
      return;
    }
    if (agePreview.age < 15 || agePreview.age > 30) {
      setProfileError(t.auth.errAgeRange);
      return;
    }
    const phoneDigits = phoneNumber.replace(/\D/g, '');
    if (phoneDigits.length < 8) {
      setProfileError(t.auth.errPhoneInvalid);
      return;
    }
    if (selectedInterests.length < 2) {
      setProfileError(t.auth.errPickTwoInterests);
      return;
    }
    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    if (!sanitizeUserText(fullName).safe || !sanitizeUserText(city).safe) {
      setProfileError(t.validation.unsafeContactInfo);
      return;
    }

    setIsSubmittingProfile(true);
    try {
      const res = await registerAccount({
        displayName: fullName,
        username: cleanHandle,
        birthDate,
        phoneNumber: phoneNumber.trim(),
        city: city.trim() || 'Paris',
        interests: selectedInterests,
      });
      if (!res.ok && res.errorKey) {
        setProfileError(t.validation[res.errorKey]);
        return;
      }
      setProfileError(null);
    } finally {
      setIsSubmittingProfile(false);
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = loginUsername.trim().toLowerCase().replace(/^@+/, '');
    if (cleaned.length < 3) {
      setLoginError(t.auth.errUsernameShort);
      return;
    }
    const found = profiles.find(
      (p) =>
        p.username.toLowerCase() === cleaned ||
        p.displayName.toLowerCase() === cleaned
    );
    if (!found) {
      setLoginError(t.auth.errUsernameNotFound);
      return;
    }
    setLoginError(null);
    signInWithProfile(found.id);
  };

  // --- SCREEN 1: Welcome Screen ---
  if (mode === 'welcome') {
    return (
      <div className="relative isolate min-h-[100dvh] w-full overflow-x-clip bg-[#17152B] text-white flex flex-col">
        <div aria-hidden="true" className="fixed inset-0 z-0">
          <SafeImage
            src={WELCOME_PHOTO_URL}
            alt={t.auth.backdropAlt}
            className="w-full h-full object-cover object-center scale-[1.03]"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(23,21,43,0.26) 0%, rgba(23,21,43,0.16) 36%, rgba(23,21,43,0.36) 72%, rgba(23,21,43,0.62) 100%)',
            }}
          />
          <div className="absolute -top-28 -left-24 w-80 h-80 rounded-full bg-[#7657F6] blur-[90px] opacity-10" />
          <div className="absolute top-[20%] -right-24 w-80 h-80 rounded-full bg-[#20C9B5] blur-[90px] opacity-10" />
          <div className="absolute -bottom-24 left-[20%] w-96 h-96 rounded-full bg-[#FF3E8A] blur-[90px] opacity-10" />
        </div>

        <header className="relative z-10 w-full max-w-6xl mx-auto px-5 pt-5 flex items-center justify-end">
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            transition={SPRING_SNAPPY}
            onClick={toggleLocale}
            aria-label={`${t.controls.language}: ${locale.toUpperCase()}`}
            className="min-h-[40px] px-3.5 py-2 rounded-full border border-white/20 bg-[#17152B]/60 backdrop-blur-md text-xs font-medium text-white hover:bg-[#17152B]/80 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Globe className="w-4 h-4 text-[#5CF5DE]" aria-hidden="true" />
            <span className="font-mono uppercase">{locale}</span>
          </motion.button>
        </header>

        <main className="relative z-10 flex-1 flex flex-col items-center justify-between w-full max-w-md md:max-w-lg mx-auto px-6 pt-6 pb-10 md:justify-center md:gap-10">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_ORGANIC}
            className="text-center space-y-3 pt-4 md:pt-0"
          >
            <VibeVennLogo />

            <h1 className="font-display text-6xl sm:text-7xl font-extrabold tracking-tight leading-none select-none drop-shadow-[0_6px_24px_rgba(0,0,0,0.45)]">
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage: 'linear-gradient(90deg, #8B6BFF 0%, #63B9EE 52%, #5CF5DE 100%)',
                }}
              >
                {t.brand.name}
              </span>
              <span className="text-[#FF6688]">.</span>
            </h1>

            <p className="text-base sm:text-lg font-semibold text-white max-w-sm mx-auto drop-shadow-[0_2px_14px_rgba(12,10,28,0.92)]">
              {t.brand.slogan}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_ORGANIC}
            className="w-full space-y-3.5 mt-8 md:mt-0"
          >
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              transition={SPRING_SNAPPY}
              onClick={() => {
                setRegError(null);
                setMode('register');
              }}
              className="w-full min-h-[54px] px-6 rounded-full text-white text-base font-semibold tracking-wide shadow-[0_12px_32px_-8px_rgba(255,62,138,0.65)] hover:brightness-105 cursor-pointer flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              style={{
                background: 'linear-gradient(90deg, #FF3E8A 0%, #FF8C42 100%)',
              }}
            >
              {t.auth.createAccount}
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              transition={SPRING_SNAPPY}
              onClick={() => {
                setLoginError(null);
                setMode('login');
              }}
              className="w-full rounded-full p-[1.5px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8C42]"
              style={{
                background: 'linear-gradient(90deg, #FF3E8A 0%, #FF8C42 100%)',
              }}
            >
              <span className="w-full min-h-[51px] px-6 rounded-full bg-[#17152B]/78 hover:bg-[#17152B]/65 backdrop-blur-md text-white text-base font-semibold flex items-center justify-center transition-colors">
                {t.auth.signIn}
              </span>
            </motion.button>

            <div className="pt-1 flex justify-center">
              <motion.button
                type="button"
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING_SNAPPY}
                onClick={continueAsGuest}
                className="min-h-[44px] px-4 py-2 rounded-full text-sm sm:text-base font-medium text-white hover:text-white drop-shadow-[0_2px_10px_rgba(12,10,28,0.85)] inline-flex items-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>{t.auth.continueGuest}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </motion.button>
            </div>
          </motion.div>
        </main>
      </div>
    );
  }

  const handleBackNavigation = () => {
    if (mode === 'complete-profile') {
      setMode('register');
    } else {
      setMode('welcome');
    }
  };

  // --- SCREENS 2, 3 & LOGIN: Dark Plum Auth Flow ---
  return (
    <div
      className="relative isolate min-h-[100dvh] w-full overflow-x-clip text-white flex flex-col"
      style={{
        background:
          'linear-gradient(155deg, #210E1F 0%, #171226 48%, #2C1423 100%)',
      }}
    >
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-28 -right-24 w-80 h-80 rounded-full bg-[#7657F6] blur-[100px] opacity-15" />
        <div className="absolute -bottom-24 left-[15%] w-96 h-96 rounded-full bg-[#FF3E8A] blur-[110px] opacity-18" />
        <div className="absolute bottom-10 right-[10%] w-72 h-72 rounded-full bg-[#FF8C42] blur-[100px] opacity-12" />
      </div>

      {/* Top Back Arrow & Language Switch */}
      <header className="relative z-10 w-full max-w-md mx-auto px-5 pt-4 flex items-center justify-between">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          transition={SPRING_SNAPPY}
          onClick={handleBackNavigation}
          aria-label={t.auth.backToWelcome}
          className="min-h-[44px] min-w-[44px] -ml-2 rounded-full flex items-center justify-center text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <ArrowLeft className="w-6 h-6" aria-hidden="true" />
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          transition={SPRING_SNAPPY}
          onClick={toggleLocale}
          aria-label={`${t.controls.language}: ${locale.toUpperCase()}`}
          className="min-h-[40px] px-3.5 py-2 rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-md text-xs font-medium text-white hover:bg-white/10 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Globe className="w-4 h-4 text-[#5CF5DE]" aria-hidden="true" />
          <span className="font-mono uppercase">{locale}</span>
        </motion.button>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-md mx-auto px-6 pt-3 pb-8 flex flex-col justify-center">
        {mode === 'register' && (
          <motion.section
            key="register-screen"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_ORGANIC}
            className="w-full space-y-6"
          >
            <div className="space-y-1.5">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight flex items-center gap-2.5">
                <span>{t.auth.registerTitle}</span>
                <SparkleStarsGlyph />
              </h1>
              <p className="text-sm sm:text-base text-white/65">
                {t.auth.registerSubtitle}
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <motion.button
                type="button"
                disabled={socialLoading !== null}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={SPRING_SNAPPY}
                onClick={() => void handleSocialChoice('apple')}
                className="w-full min-h-[54px] px-6 rounded-full bg-white hover:bg-white/95 disabled:opacity-70 text-[#111111] text-base font-semibold inline-flex items-center justify-center gap-3 shadow-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8C42]"
              >
                <AppleGlyph />
                <span>
                  {socialLoading === 'apple' ? t.auth.signingInApple : t.auth.continueApple}
                </span>
              </motion.button>

              <motion.button
                type="button"
                disabled={socialLoading !== null}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={SPRING_SNAPPY}
                onClick={() => void handleSocialChoice('google')}
                className="w-full min-h-[54px] px-6 rounded-full bg-white hover:bg-white/95 disabled:opacity-70 text-[#111111] text-base font-semibold inline-flex items-center justify-center gap-3 shadow-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8C42]"
              >
                <GoogleGlyph />
                <span>
                  {socialLoading === 'google' ? t.auth.signingInGoogle : t.auth.continueGoogle}
                </span>
              </motion.button>
            </div>

            <div className="flex items-center gap-4">
              <div className="h-px flex-1 bg-white/12" />
              <span className="text-sm font-medium text-white/60">{t.auth.orDivider}</span>
              <div className="h-px flex-1 bg-white/12" />
            </div>

            <form onSubmit={handleMethodSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="auth-reg-contact" className="sr-only">
                  {t.auth.emailOrPhoneLabel}
                </label>
                <div className="relative flex items-center rounded-full bg-white/[0.08] border border-white/[0.08] focus-within:border-[#FF3E8A]/80 transition-colors">
                  <Mail
                    className="w-5 h-5 text-white/55 ml-5 shrink-0 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-reg-contact"
                    type="text"
                    value={regContact}
                    onChange={(e) => {
                      setRegContact(e.target.value);
                      if (regError) setRegError(null);
                    }}
                    placeholder={t.auth.emailOrPhonePlaceholder}
                    className="w-full min-h-[54px] bg-transparent pl-3.5 pr-5 text-sm sm:text-base text-white placeholder:text-white/50 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-reg-password" className="sr-only">
                  {t.auth.passwordLabel}
                </label>
                <div className="relative flex items-center rounded-full bg-white/[0.08] border border-white/[0.08] focus-within:border-[#FF3E8A]/80 transition-colors">
                  <Lock
                    className="w-5 h-5 text-white/55 ml-5 shrink-0 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-reg-password"
                    type={showRegPassword ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => {
                      setRegPassword(e.target.value);
                      if (regError) setRegError(null);
                    }}
                    placeholder={t.auth.passwordPlaceholder}
                    className="w-full min-h-[54px] bg-transparent pl-3.5 pr-14 text-sm sm:text-base text-white placeholder:text-white/50 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label={showRegPassword ? t.auth.hidePassword : t.auth.showPassword}
                    className="absolute right-2 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
                  >
                    {showRegPassword ? (
                      <EyeOff className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <Eye className="w-5 h-5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {regError && (
                <p role="alert" className="text-xs font-medium text-[#FF7A96] px-3">
                  {regError}
                </p>
              )}

              <div className="pt-1.5">
                <motion.button
                  type="submit"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  className="w-full min-h-[54px] px-6 rounded-full text-white text-base font-semibold shadow-[0_14px_34px_-8px_rgba(255,62,138,0.6)] hover:brightness-105 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  style={{
                    background: 'linear-gradient(90deg, #FF3E8A 0%, #FF8C42 100%)',
                  }}
                >
                  {t.auth.submitSignUp}
                </motion.button>
              </div>
            </form>

            <p className="text-center text-sm text-white/65">
              <span>{t.auth.alreadyHaveAccount} </span>
              <button
                type="button"
                onClick={() => {
                  setLoginError(null);
                  setMode('login');
                }}
                className="min-h-[40px] px-1 font-semibold text-white hover:underline cursor-pointer"
              >
                {t.auth.signIn}
              </button>
            </p>
          </motion.section>
        )}

        {mode === 'complete-profile' && (
          <motion.section
            key="complete-profile-screen"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_ORGANIC}
            className="w-full space-y-4"
          >
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#5CF5DE]">
                {t.auth.methodPrefix} {methodLabel}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {t.auth.completeProfileTitle}
              </h1>
              <p className="text-xs sm:text-sm text-white/65">
                {t.auth.completeProfileSubtitle}
              </p>
            </div>

            <form onSubmit={handleCompleteProfileSubmit} className="space-y-3">
              {/* Prénom + Nom */}
              <div className="grid grid-cols-2 gap-3 items-end">
                <div className="space-y-1">
                  <label htmlFor="auth-profile-firstname" className="block text-xs font-medium text-white/80">
                    {t.auth.firstNameLabel}
                  </label>
                  <div className="relative flex items-center rounded-2xl bg-white/[0.08] border border-white/[0.08] focus-within:border-[#FF3E8A]/80">
                    <User className="w-4 h-4 text-white/50 ml-3 shrink-0 pointer-events-none" aria-hidden="true" />
                    <input
                      id="auth-profile-firstname"
                      type="text"
                      value={firstName}
                      onChange={(e) => handleFirstNameChange(e.target.value)}
                      placeholder={t.auth.firstNamePlaceholder}
                      className="w-full min-h-[44px] bg-transparent pl-2.5 pr-3 text-sm text-white placeholder:text-white/45 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="auth-profile-lastname" className="block text-xs font-medium text-white/80">
                    {t.auth.lastNameLabel}
                  </label>
                  <input
                    id="auth-profile-lastname"
                    type="text"
                    value={lastName}
                    onChange={(e) => handleLastNameChange(e.target.value)}
                    placeholder={t.auth.lastNamePlaceholder}
                    className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/[0.08] px-3.5 text-sm text-white placeholder:text-white/45 focus:outline-2 focus:outline-[#FF3E8A]"
                  />
                </div>
              </div>

              {/* Nom d'utilisateur + Date de naissance / Âge */}
              <div className="grid grid-cols-2 gap-3 items-end">
                <div className="space-y-1">
                  <label htmlFor="auth-profile-username" className="block text-xs font-medium text-white/80">
                    {t.auth.usernameLabel}
                  </label>
                  <input
                    id="auth-profile-username"
                    type="text"
                    value={profileUsername}
                    onChange={(e) => {
                      setUsernameEditedManually(true);
                      setProfileUsername(e.target.value);
                      if (profileError) setProfileError(null);
                    }}
                    placeholder={t.auth.usernamePlaceholder}
                    className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/[0.08] px-3.5 text-sm text-white placeholder:text-white/45 focus:outline-2 focus:outline-[#FF3E8A]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="auth-profile-birthdate" className="block text-xs font-medium text-white/80">
                    {t.auth.birthDateLabel}
                  </label>
                  <input
                    id="auth-profile-birthdate"
                    type="date"
                    value={birthDate}
                    onChange={(e) => {
                      setBirthDate(e.target.value);
                      if (profileError) setProfileError(null);
                    }}
                    className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/[0.08] px-3 text-sm text-white focus:outline-2 focus:outline-[#FF3E8A]"
                  />
                </div>
              </div>

              {isMinorPreview && (
                <p className="text-xs text-[#5CF5DE] flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.auth.minorShieldAutoNotice}</span>
                </p>
              )}

              {/* Numéro de téléphone + Ville */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="auth-profile-phone" className="block text-xs font-medium text-white/80">
                    {t.auth.phoneLabel}
                  </label>
                  <div className="relative flex items-center rounded-2xl bg-white/[0.08] border border-white/[0.08] focus-within:border-[#FF3E8A]/80">
                    <Phone className="w-4 h-4 text-white/50 ml-3 shrink-0 pointer-events-none" aria-hidden="true" />
                    <input
                      id="auth-profile-phone"
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => {
                        setPhoneNumber(e.target.value);
                        if (profileError) setProfileError(null);
                      }}
                      placeholder={t.auth.phonePlaceholder}
                      className="w-full min-h-[44px] bg-transparent pl-2.5 pr-3 text-sm text-white placeholder:text-white/45 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="auth-profile-city" className="block text-xs font-medium text-white/80">
                    {t.auth.cityLabel}
                  </label>
                  <div className="relative flex items-center rounded-2xl bg-white/[0.08] border border-white/[0.08] focus-within:border-[#FF3E8A]/80">
                    <MapPin className="w-4 h-4 text-white/50 ml-3 shrink-0 pointer-events-none" aria-hidden="true" />
                    <input
                      id="auth-profile-city"
                      type="text"
                      value={city}
                      onChange={(e) => {
                        setCity(e.target.value);
                        if (profileError) setProfileError(null);
                      }}
                      placeholder={t.auth.cityPlaceholder}
                      className="w-full min-h-[44px] bg-transparent pl-2.5 pr-3 text-sm text-white placeholder:text-white/45 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Centres d'intérêt */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-white/80">
                  {t.auth.interestsLabel}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {interests.map((interest) => {
                    const selected = selectedInterests.includes(interest.id);
                    return (
                      <button
                        key={interest.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleProfileInterest(interest.id)}
                        className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#7657F6] text-white'
                            : 'bg-white/[0.07] text-white/75 border border-white/10 hover:text-white'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>{localize(interest.label)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {profileError && (
                <p role="alert" className="text-xs font-medium text-[#FF7A96]">
                  {profileError}
                </p>
              )}

              <div className="pt-1.5">
                <motion.button
                  type="submit"
                  disabled={isSubmittingProfile}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  className="w-full min-h-[52px] px-6 rounded-full text-white text-base font-semibold shadow-[0_14px_34px_-8px_rgba(255,62,138,0.6)] hover:brightness-105 disabled:opacity-70 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  style={{
                    background: 'linear-gradient(90deg, #FF3E8A 0%, #FF8C42 100%)',
                  }}
                >
                  {t.auth.submitCompleteProfile}
                </motion.button>
              </div>
            </form>
          </motion.section>
        )}

        {mode === 'login' && (
          <motion.section
            key="login-screen"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_ORGANIC}
            className="w-full space-y-5"
          >
            <div className="space-y-1.5">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                {t.auth.signInTitle}
              </h1>
              <p className="text-sm sm:text-base text-white/65">
                {t.auth.signInSubtitle}
              </p>
            </div>

            <div className="space-y-3">
              <motion.button
                type="button"
                disabled={socialLoading !== null}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={SPRING_SNAPPY}
                onClick={() => void handleSocialChoice('apple')}
                className="w-full min-h-[52px] px-6 rounded-full bg-white hover:bg-white/95 disabled:opacity-70 text-[#111111] text-base font-semibold inline-flex items-center justify-center gap-3 shadow-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8C42]"
              >
                <AppleGlyph />
                <span>
                  {socialLoading === 'apple' ? t.auth.signingInApple : t.auth.continueApple}
                </span>
              </motion.button>

              <motion.button
                type="button"
                disabled={socialLoading !== null}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={SPRING_SNAPPY}
                onClick={() => void handleSocialChoice('google')}
                className="w-full min-h-[52px] px-6 rounded-full bg-white hover:bg-white/95 disabled:opacity-70 text-[#111111] text-base font-semibold inline-flex items-center justify-center gap-3 shadow-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8C42]"
              >
                <GoogleGlyph />
                <span>
                  {socialLoading === 'google' ? t.auth.signingInGoogle : t.auth.continueGoogle}
                </span>
              </motion.button>
            </div>

            <div className="flex items-center gap-4">
              <div className="h-px flex-1 bg-white/12" />
              <span className="text-sm font-medium text-white/60">{t.auth.orDivider}</span>
              <div className="h-px flex-1 bg-white/12" />
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="auth-login-username" className="sr-only">
                  {t.auth.usernameLabel}
                </label>
                <div className="relative flex items-center rounded-full bg-white/[0.08] border border-white/[0.08] focus-within:border-[#FF3E8A]/80 transition-colors">
                  <Mail
                    className="w-5 h-5 text-white/55 ml-5 shrink-0 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-login-username"
                    type="text"
                    value={loginUsername}
                    onChange={(e) => {
                      setLoginUsername(e.target.value);
                      if (loginError) setLoginError(null);
                    }}
                    placeholder={t.auth.usernamePlaceholder}
                    className="w-full min-h-[54px] bg-transparent pl-3.5 pr-5 text-sm sm:text-base text-white placeholder:text-white/50 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-login-password" className="sr-only">
                  {t.auth.passwordLabel}
                </label>
                <div className="relative flex items-center rounded-full bg-white/[0.08] border border-white/[0.08] focus-within:border-[#FF3E8A]/80 transition-colors">
                  <Lock
                    className="w-5 h-5 text-white/55 ml-5 shrink-0 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-login-password"
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder={t.auth.passwordPlaceholder}
                    className="w-full min-h-[54px] bg-transparent pl-3.5 pr-14 text-sm sm:text-base text-white placeholder:text-white/50 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? t.auth.hidePassword : t.auth.showPassword}
                    className="absolute right-2 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <Eye className="w-5 h-5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {loginError && (
                <p role="alert" className="text-xs font-medium text-[#FF7A96] px-3">
                  {loginError}
                </p>
              )}

              <div className="pt-1">
                <motion.button
                  type="submit"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  className="w-full min-h-[54px] px-6 rounded-full text-white text-base font-semibold shadow-[0_14px_34px_-8px_rgba(255,62,138,0.6)] hover:brightness-105 cursor-pointer"
                  style={{
                    background: 'linear-gradient(90deg, #FF3E8A 0%, #FF8C42 100%)',
                  }}
                >
                  {t.auth.submitSignIn}
                </motion.button>
              </div>
            </form>

            <div className="pt-2 space-y-2.5">
              <div className="flex items-center gap-4">
                <div className="h-px flex-1 bg-white/12" />
                <span className="text-xs font-medium text-white/60">{t.auth.quickAccountsLabel}</span>
                <div className="h-px flex-1 bg-white/12" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {profiles.slice(0, 3).map((profile) => {
                  const { age, ageGroup } = getAgeGroup(profile.birthDate);
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      onClick={() => signInWithProfile(profile.id)}
                      className="min-h-[48px] px-3 py-2 rounded-2xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-left flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <SafeImage
                        src={profile.avatarUrl}
                        alt={profile.displayName}
                        className="w-8 h-8 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{profile.displayName}</p>
                        <p className="text-[11px] text-white/60 truncate">
                          {age} {t.common.yearsOld} ·{' '}
                          {profile.role === 'admin' ? t.controls.roles.admin : ageGroup}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-center text-sm text-white/65">
              <span>{t.auth.noAccountYet} </span>
              <button
                type="button"
                onClick={() => {
                  setRegError(null);
                  setMode('register');
                }}
                className="min-h-[40px] px-1 font-semibold text-white hover:underline cursor-pointer"
              >
                {t.auth.submitSignUp}
              </button>
            </p>
          </motion.section>
        )}
      </main>
    </div>
  );
}
