import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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
  Moon,
  Phone,
  Shield,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { useCanHover } from '../../hooks/useCanHover';
import { getAgeGroup, sanitizeUserText } from '../../logic/vibeRules';
import { SafeImage } from '../ui/SafeImage';
import { VibeLogoMark } from '../ui/VibeLogoMark';
import { SPRING_ORGANIC, SPRING_SNAPPY } from '../ui/MotionPrimitives';

type AuthPanelMode = 'welcome' | 'register' | 'complete-profile' | 'login';
type SignupMethod = 'apple' | 'google' | 'email' | 'phone';

function SynthSticker() {
  return (
    <svg
      viewBox="0 0 120 82"
      className="w-24 sm:w-28 h-auto drop-shadow-[3px_3px_0_#14141F]"
      aria-hidden="true"
    >
      <rect x="4" y="4" width="112" height="74" rx="12" fill="#FFFDF7" stroke="#14141F" strokeWidth="3" />
      <rect x="11" y="11" width="98" height="60" rx="8" fill="#FF9642" stroke="#14141F" strokeWidth="2.5" />
      {/* Top Control Strip */}
      <rect x="16" y="16" width="38" height="14" rx="4" fill="#7D5CFF" stroke="#14141F" strokeWidth="2" />
      <circle cx="66" cy="23" r="4.5" fill="#57E6B1" stroke="#14141F" strokeWidth="2" />
      <circle cx="79" cy="23" r="4.5" fill="#FFD86B" stroke="#14141F" strokeWidth="2" />
      <circle cx="92" cy="23" r="4.5" fill="#FF5D8F" stroke="#14141F" strokeWidth="2" />
      {/* Keys */}
      <rect x="16" y="36" width="88" height="29" rx="4" fill="#FFFFFF" stroke="#14141F" strokeWidth="2" />
      <line x1="27" y1="36" x2="27" y2="65" stroke="#14141F" strokeWidth="1.5" />
      <line x1="38" y1="36" x2="38" y2="65" stroke="#14141F" strokeWidth="1.5" />
      <line x1="49" y1="36" x2="49" y2="65" stroke="#14141F" strokeWidth="1.5" />
      <line x1="60" y1="36" x2="60" y2="65" stroke="#14141F" strokeWidth="1.5" />
      <line x1="71" y1="36" x2="71" y2="65" stroke="#14141F" strokeWidth="1.5" />
      <line x1="82" y1="36" x2="82" y2="65" stroke="#14141F" strokeWidth="1.5" />
      <line x1="93" y1="36" x2="93" y2="65" stroke="#14141F" strokeWidth="1.5" />
      {/* Black Keys */}
      <rect x="23" y="36" width="7" height="17" rx="1.5" fill="#14141F" />
      <rect x="34" y="36" width="7" height="17" rx="1.5" fill="#14141F" />
      <rect x="56" y="36" width="7" height="17" rx="1.5" fill="#14141F" />
      <rect x="67" y="36" width="7" height="17" rx="1.5" fill="#14141F" />
      <rect x="78" y="36" width="7" height="17" rx="1.5" fill="#14141F" />
    </svg>
  );
}

function FlowerSticker() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="w-10 h-10 drop-shadow-[2px_2px_0_#14141F]"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="21" fill="#FFFDF7" stroke="#14141F" strokeWidth="2.5" />
      <g fill="#FF734D" stroke="#14141F" strokeWidth="2">
        <circle cx="24" cy="11" r="5" />
        <circle cx="24" cy="37" r="5" />
        <circle cx="11" cy="24" r="5" />
        <circle cx="37" cy="24" r="5" />
        <circle cx="14.8" cy="14.8" r="5" />
        <circle cx="33.2" cy="14.8" r="5" />
        <circle cx="14.8" cy="33.2" r="5" />
        <circle cx="33.2" cy="33.2" r="5" />
      </g>
      <circle cx="24" cy="24" r="6.5" fill="#FFD86B" stroke="#14141F" strokeWidth="2" />
    </svg>
  );
}

function StarSticker() {
  return (
    <svg
      viewBox="0 0 44 44"
      className="w-9 h-9 drop-shadow-[2px_2px_0_#14141F]"
      aria-hidden="true"
    >
      <path
        d="M22 4L27.2 15.8L40 17.5L30.6 26.4L33 39L22 32.8L11 39L13.4 26.4L4 17.5L16.8 15.8L22 4Z"
        fill="#FFF6CC"
        stroke="#14141F"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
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
    theme,
    toggleTheme,
    t,
    localize,
    firebaseUser,
    needsCloudOnboarding,
    signInWithGoogle,
    signInWithProfile,
    registerAccount,
    continueAsGuest,
  } = useVibe();

  const canHover = useCanHover();
  const [mode, setMode] = useState<AuthPanelMode>(() =>
    needsCloudOnboarding ? 'complete-profile' : 'welcome'
  );
  const [signupMethod, setSignupMethod] = useState<SignupMethod>(() =>
    needsCloudOnboarding ? 'google' : 'email'
  );
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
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
  const [forgotHintOpen, setForgotHintOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const loginInputRef = useRef<HTMLInputElement | null>(null);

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
    setSignupMethod('google');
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
    if (provider === 'apple') {
      enterCompleteProfile('apple');
      return;
    }

    setRegError(null);
    setLoginError(null);
    setIsGoogleLoading(true);
    try {
      const res = await signInWithGoogle();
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
        enterCompleteProfile('google', '', suggested);
      } else if (res.status === 'error') {
        const isClosed =
          res.errorCode === 'auth/popup-closed-by-user' ||
          res.errorCode === 'auth/cancelled-popup-request';
        const msg = isClosed ? t.auth.errGooglePopupClosed : t.auth.errGoogleAuth;
        if (mode === 'login') {
          setLoginError(msg);
        } else {
          setRegError(msg);
        }
      }
    } finally {
      setIsGoogleLoading(false);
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
    const lookup = cleaned.includes('@') ? cleaned.split('@')[0] : cleaned;
    if (lookup.length < 3) {
      setLoginError(t.auth.errUsernameShort);
      return;
    }
    const found = profiles.find(
      (p) =>
        p.username.toLowerCase() === lookup ||
        p.username.toLowerCase().startsWith(`${lookup}.`) ||
        p.displayName.toLowerCase() === lookup
    );
    if (!found) {
      setLoginError(t.auth.errUsernameNotFound);
      return;
    }
    setLoginError(null);
    setForgotHintOpen(false);
    signInWithProfile(found.id);
  };

  const handleBackNavigation = () => {
    setSlideDirection(-1);
    if (mode === 'complete-profile') {
      setMode('register');
    } else if (mode === 'register') {
      setMode('login');
    } else {
      setMode('welcome');
    }
  };

  // --- UNIFIED NEOBRUTALIST AUTH FLOW (Welcome, Login, Register, Complete Profile) ---
  const communityTags = [
    t.auth.tagSynths,
    t.auth.tagScreenprint,
    t.auth.tagWebDesign,
    t.auth.tagPhoto,
  ];

    const stepVariants = {
      enter: (dir: number) => ({
        x: dir > 0 ? '22%' : '-18%',
        opacity: 0,
        scale: 0.98,
      }),
      center: {
        x: 0,
        opacity: 1,
        scale: 1,
      },
      exit: (dir: number) => ({
        x: dir > 0 ? '-18%' : '22%',
        opacity: 0,
        scale: 0.97,
      }),
    };

    return (
      <div className="relative min-h-[100dvh] w-full overflow-x-clip bg-[#FAF6F0] dark:bg-[#141326]">
        <AnimatePresence mode="wait" custom={slideDirection} initial={false}>
          {mode === 'welcome' ? (
            <motion.div
              key="step-1-discovery"
              custom={slideDirection}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="min-h-[100dvh] w-full flex flex-col justify-between bg-[#FFD86B] dark:bg-[#221D3A] text-[#14141F] dark:text-[#F4F4FA] px-5 sm:px-10 lg:px-14 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:py-8"
            >
              {/* Top-left: VIBE + star/flower + subtitle (+ discreet FR switcher top-right) */}
              <header className="w-full max-w-6xl mx-auto flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#14141F] dark:text-white">
                    <span>{t.brand.name}</span>
                    <svg
                      viewBox="0 0 28 28"
                      className="w-6 h-6 text-[#14141F] dark:text-[#FFD86B]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      aria-hidden="true"
                    >
                      <path
                        d="M14 3L16.8 10.6L24.5 13.5L16.8 16.4L14 24L11.2 16.4L3.5 13.5L11.2 10.6L14 3Z"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <p className="text-sm sm:text-base font-semibold text-[#14141F]/85 dark:text-slate-300">
                    {t.auth.showcaseSubtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={toggleLocale}
                  aria-label={`${t.controls.language}: ${locale.toUpperCase()}`}
                  className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-[#FFE99E] dark:bg-[#1A1730] text-xs font-extrabold text-[#14141F] dark:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 touch-manipulation active:scale-95 transition-transform duration-100"
                >
                  <span className="font-mono uppercase">{locale}</span>
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </header>

              {/* Center: Floating Neobrutalist Community Cards + Retro Stickers */}
              <main className="relative w-full max-w-4xl mx-auto my-auto py-8 sm:py-10">
                {/* Retro Flower Sticker (top-center) */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.7, rotate: -14 }}
                  animate={{ opacity: 1, scale: 1, rotate: -8 }}
                  transition={{ ...SPRING_ORGANIC, delay: 0.12 }}
                  className="hidden sm:block absolute left-[45%] -top-3 z-20 pointer-events-none"
                >
                  <FlowerSticker />
                </motion.div>

                {/* Retro Synthesizer Sticker (top-right) */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.75, rotate: 12 }}
                  animate={{ opacity: 1, scale: 1, rotate: -5 }}
                  transition={{ ...SPRING_ORGANIC, delay: 0.18 }}
                  className="hidden md:block absolute right-10 -top-6 z-20 pointer-events-none"
                >
                  <SynthSticker />
                </motion.div>

                {/* Retro Star Sticker (bottom-left) */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.7, rotate: -18 }}
                  animate={{ opacity: 1, scale: 1, rotate: 8 }}
                  transition={{ ...SPRING_ORGANIC, delay: 0.22 }}
                  className="hidden sm:block absolute left-2 bottom-10 z-20 pointer-events-none"
                >
                  <StarSticker />
                </motion.div>

                <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-4 items-center">
                  {/* Card 1: Atelier Print & Visuels */}
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={canHover ? { y: -6, scale: 1.015 } : undefined}
                    transition={SPRING_SNAPPY}
                    className="md:col-span-7 rounded-2xl border-2 border-[#14141F] bg-[#FFF099] dark:bg-[#352F1E] p-4 sm:p-5 shadow-[3px_3px_0_#14141F] md:shadow-[5px_5px_0_#14141F] text-[#14141F] dark:text-white flex items-center justify-between gap-4"
                  >
                    <div className="space-y-2.5 min-w-0">
                      <h1 className="font-display text-lg sm:text-xl font-extrabold leading-tight">
                        Atelier Print &amp; Visuels
                      </h1>
                      <p className="text-xs sm:text-sm text-[#14141F]/80 dark:text-slate-300 leading-snug">
                        Sérigraphie, fanzines, photo argentique
                      </p>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 dark:bg-[#1F1C33] border-2 border-[#14141F] text-xs font-bold tabular-nums">
                        <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>2 180 {t.auth.membersLabel}</span>
                      </span>
                    </div>
                    <SafeImage
                      src="/src/assets/images/vibe_community_art_lab_1796588027921.jpg"
                      alt="Atelier Print & Visuels"
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover border-2 border-[#14141F] shrink-0"
                    />
                  </motion.div>

                  {/* Card 2: Midnight Synths */}
                  <motion.div
                    initial={{ opacity: 0, y: 22 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={canHover ? { y: -6, scale: 1.015 } : undefined}
                    transition={SPRING_SNAPPY}
                    className="md:col-span-7 md:col-start-6 md:-mt-6 rounded-2xl border-2 border-[#14141F] bg-[#D8C2FF] dark:bg-[#2F244D] p-4 sm:p-5 shadow-[3px_3px_0_#14141F] md:shadow-[5px_5px_0_#14141F] text-[#14141F] dark:text-white flex items-center justify-between gap-4"
                  >
                    <div className="space-y-2.5 min-w-0">
                      <h2 className="font-display text-lg sm:text-xl font-extrabold leading-tight">
                        Midnight Synths
                      </h2>
                      <p className="text-xs sm:text-sm text-[#14141F]/80 dark:text-slate-300 leading-snug">
                        Échanges de boucles lo-fi, synthés analogiques
                      </p>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 dark:bg-[#1F1C33] border-2 border-[#14141F] text-xs font-bold tabular-nums">
                        <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>1 420 {t.auth.membersLabel}</span>
                      </span>
                    </div>
                    <SafeImage
                      src="/src/assets/images/vibe_post_studio_music_1796588027795.jpg"
                      alt="Midnight Synths"
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover border-2 border-[#14141F] shrink-0"
                    />
                  </motion.div>

                  {/* Card 3: Open Builders 15-30 + Tilted Mini Sticker */}
                  <div className="relative md:col-span-7 md:col-start-3 md:-mt-4">
                    <motion.div
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={canHover ? { y: -6, scale: 1.015 } : undefined}
                      transition={SPRING_SNAPPY}
                      className="rounded-2xl border-2 border-[#14141F] bg-[#D8F3EF] dark:bg-[#1C3A38] p-4 sm:p-5 shadow-[3px_3px_0_#14141F] md:shadow-[5px_5px_0_#14141F] text-[#14141F] dark:text-white space-y-2.5"
                    >
                      <h2 className="font-display text-lg sm:text-xl font-extrabold leading-tight">
                        Open Builders 15–30
                      </h2>
                      <p className="text-xs sm:text-sm text-[#14141F]/80 dark:text-slate-300 leading-snug">
                        Projets web, hackathons et design systems
                      </p>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 dark:bg-[#1F1C33] border-2 border-[#14141F] text-xs font-bold tabular-nums">
                        <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>980 {t.auth.membersLabel}</span>
                      </span>
                    </motion.div>

                    {/* Mini Sticker "Atelier Print & Visuels" */}
                    <motion.div
                      initial={{ opacity: 0, rotate: -10, scale: 0.85 }}
                      animate={{ opacity: 1, rotate: -6, scale: 1 }}
                      whileHover={canHover ? { rotate: 0, scale: 1.04 } : undefined}
                      transition={SPRING_SNAPPY}
                      className="hidden sm:flex items-center gap-2.5 rounded-2xl border-2 border-[#14141F] bg-white px-3 py-2 shadow-[3px_3px_0_#14141F] text-[#14141F] absolute -right-14 -bottom-5 z-20"
                    >
                      <SafeImage
                        src="/src/assets/images/vibe_post_studio_music_1796588027795.jpg"
                        alt="Sticker Atelier"
                        className="w-9 h-9 rounded-lg object-cover border border-[#14141F]"
                      />
                      <div className="leading-tight">
                        <p className="font-display text-xs font-extrabold">Atelier Print &amp; Visuels</p>
                        <p className="text-[10px] font-medium text-slate-600">
                          {t.auth.miniStickerSubtitle}
                        </p>
                      </div>
                    </motion.div>
                  </div>
                </div>
              </main>

              {/* Bottom Footer: Headline + Topic Pills + Primary CTA "Se connecter ->" */}
              <footer className="w-full max-w-6xl mx-auto space-y-4">
                <p className="font-display text-base sm:text-lg font-extrabold text-[#14141F] dark:text-white max-w-md leading-snug">
                  {t.auth.showcaseFooterText}
                </p>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    {communityTags.map((tag) => (
                      <span
                        key={tag}
                        className="px-3.5 py-1.5 rounded-full border-2 border-[#14141F] dark:border-white/25 bg-[#FFE69A] dark:bg-[#1B1830] text-xs font-bold text-[#14141F] dark:text-slate-200"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={continueAsGuest}
                      className="min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-xl text-xs font-bold text-[#14141F]/80 dark:text-slate-300 hover:text-[#14141F] dark:hover:text-white underline underline-offset-4 cursor-pointer whitespace-nowrap touch-manipulation active:scale-95 transition-transform duration-100"
                    >
                      {t.auth.continueGuest}
                    </button>

                    <motion.button
                      type="button"
                      whileHover={canHover ? { x: 2 } : undefined}
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => {
                        setLoginError(null);
                        setSlideDirection(1);
                        setMode('login');
                      }}
                      className="vibe-btn-brutal min-h-[46px] min-w-[44px] px-5 py-2.5 rounded-xl bg-[#FFE69A] hover:bg-white dark:bg-[#FF6B4A] text-sm font-extrabold text-[#14141F] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 touch-manipulation active:scale-95 transition-transform duration-100"
                    >
                      <span>{t.auth.signIn}</span>
                      <ArrowRight className="w-4 h-4 stroke-[2.25]" aria-hidden="true" />
                    </motion.button>
                  </div>
                </div>
              </footer>
            </motion.div>
          ) : mode === 'login' ? (
            <motion.div
              key="step-2-login"
              custom={slideDirection}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="min-h-[100dvh] w-full flex flex-col justify-between bg-[#FAF6F0] dark:bg-[#141326] text-[#14141F] dark:text-[#F4F4FA] px-5 sm:px-10 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:py-8"
            >
              {/* Top Bar: Discreet Back button (top-left) + Mode clair & FR (top-right) */}
              <header className="w-full max-w-6xl mx-auto flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleBackNavigation}
                  aria-label={t.auth.backToWelcome}
                  className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1C35] text-xs font-bold text-[#14141F] dark:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap touch-manipulation active:scale-95 transition-transform duration-100"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.auth.backLabel}</span>
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={theme === 'dark' ? t.controls.lightMode : t.controls.darkMode}
                    className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1C35] text-xs font-bold text-[#14141F] dark:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap touch-manipulation active:scale-95 transition-transform duration-100"
                  >
                    <span>{theme === 'dark' ? t.controls.lightMode : t.controls.darkMode}</span>
                    {theme === 'dark' ? (
                      <Sun className="w-3.5 h-3.5 text-[#FFD86B]" aria-hidden="true" />
                    ) : (
                      <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleLocale}
                    aria-label={`${t.controls.language}: ${locale.toUpperCase()}`}
                    className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1C35] text-xs font-bold text-[#14141F] dark:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap touch-manipulation active:scale-95 transition-transform duration-100"
                  >
                    <span className="font-mono uppercase">{locale}</span>
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </header>

              {/* Centered Login Column with Staggered Reveal */}
              <motion.main
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="w-full max-w-[400px] mx-auto my-auto py-8 space-y-5"
              >
                {/* Brand Mark + Heading */}
                <div className="text-center space-y-2.5">
                  <div className="inline-flex items-center justify-center gap-2.5">
                    <VibeLogoMark className="w-11 h-11" />
                    <span className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#14141F] dark:text-white">
                      {t.brand.name}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h1 className="font-display text-2xl sm:text-[26px] font-extrabold tracking-tight">
                      {t.auth.loginHeroTitle}
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                      {t.auth.loginHeroSubtitle}
                    </p>
                  </div>
                </div>

                {/* Google Sign-In Button */}
                <motion.button
                  type="button"
                  disabled={isGoogleLoading}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => void handleSocialChoice('google')}
                  className="vibe-btn-brutal w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-white dark:bg-[#1E1C35] disabled:opacity-70 text-[#14141F] dark:text-white text-sm font-bold inline-flex items-center justify-center gap-2.5 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                >
                  <GoogleGlyph />
                  <span>{isGoogleLoading ? t.auth.signingInGoogle : t.auth.continueGoogle}</span>
                </motion.button>

                {/* Divider */}
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-black/15 dark:bg-white/15" />
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t.auth.orContinueEmail}
                  </span>
                  <div className="h-px flex-1 bg-black/15 dark:bg-white/15" />
                </div>

                {/* Email & Password Form */}
                <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-login-username"
                      className="block text-xs font-bold text-[#14141F] dark:text-slate-200"
                    >
                      {t.auth.emailAddressLabel}
                    </label>
                    <input
                      ref={loginInputRef}
                      id="auth-login-username"
                      type="text"
                      value={loginUsername}
                      onChange={(e) => {
                        setLoginUsername(e.target.value);
                        if (loginError) setLoginError(null);
                      }}
                      placeholder={t.auth.emailAddressPlaceholder}
                      className="w-full min-h-[46px] px-3.5 rounded-xl border-2 border-[#14141F] dark:border-white/25 bg-white dark:bg-[#1E1C35] text-base sm:text-sm text-[#14141F] dark:text-white placeholder:text-slate-400 focus:outline-2 focus:outline-[#FF6B4A]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-login-password"
                      className="block text-xs font-bold text-[#14141F] dark:text-slate-200"
                    >
                      {t.auth.passwordLabel}
                    </label>
                    <div className="relative flex items-center rounded-xl border-2 border-[#14141F] dark:border-white/25 bg-white dark:bg-[#1E1C35] focus-within:outline-2 focus-within:outline-[#FF6B4A]">
                      <input
                        id="auth-login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder={t.auth.passwordPlaceholder}
                        className="w-full min-h-[46px] bg-transparent pl-3.5 pr-14 text-base sm:text-sm text-[#14141F] dark:text-white placeholder:text-slate-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={showLoginPassword ? t.auth.hidePassword : t.auth.showPassword}
                        className="absolute right-0.5 min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-[#14141F] dark:hover:text-white cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setForgotHintOpen((prev) => !prev)}
                        className="min-h-[44px] px-2 inline-flex items-center text-xs font-semibold text-[#14141F] dark:text-slate-300 underline underline-offset-2 hover:text-[#D92662] cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                      >
                        {t.auth.forgotPassword}
                      </button>
                    </div>
                  </div>

                  {forgotHintOpen && (
                    <p className="rounded-xl border border-[#14141F]/25 dark:border-white/20 bg-[#FFF099]/60 dark:bg-white/10 px-3 py-2 text-xs text-[#14141F] dark:text-slate-200">
                      {t.auth.forgotPasswordHint}
                    </p>
                  )}

                  {loginError && (
                    <p role="alert" className="text-xs font-semibold text-[#C81E4B] dark:text-[#FF7A96]">
                      {loginError}
                    </p>
                  )}

                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.98 }}
                    transition={SPRING_SNAPPY}
                    className="vibe-btn-brutal w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#FF6B4A] hover:bg-[#FF5733] text-[#14141F] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                  >
                    <span>{t.auth.continueCta}</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.25]" aria-hidden="true" />
                  </motion.button>
                </form>

                {/* Sign-up Prompt */}
                <p className="text-center text-xs text-slate-600 dark:text-slate-300">
                  <span>{t.auth.noAccountYet} </span>
                  <button
                    type="button"
                    onClick={() => {
                      setRegError(null);
                      setSlideDirection(1);
                      setMode('register');
                    }}
                    className="min-h-[44px] px-2 inline-flex items-center font-bold text-[#14141F] dark:text-white underline underline-offset-2 hover:text-[#D92662] cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                  >
                    {t.auth.submitSignUp}
                  </button>
                </p>

                {/* Quick Demo Profile Selector */}
                <div className="pt-1 space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-black/12 dark:bg-white/12" />
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {t.auth.quickAccountsLabel}
                    </span>
                    <div className="h-px flex-1 bg-black/12 dark:bg-white/12" />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {profiles.slice(0, 3).map((profile) => {
                      const { ageGroup } = getAgeGroup(profile.birthDate);
                      return (
                        <button
                          key={profile.id}
                          type="button"
                          onClick={() => signInWithProfile(profile.id)}
                          className="min-h-[44px] min-w-[44px] px-2 py-1.5 rounded-xl border-2 border-[#14141F]/25 dark:border-white/20 bg-white dark:bg-[#1E1C35] hover:border-[#14141F] dark:hover:border-white/40 text-left flex items-center gap-2 transition-transform duration-100 cursor-pointer touch-manipulation active:scale-95"
                        >
                          <SafeImage
                            src={profile.avatarUrl}
                            alt={profile.displayName}
                            className="w-7 h-7 rounded-full object-cover border border-[#14141F] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{profile.displayName}</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              {profile.role === 'admin' ? t.controls.roles.admin : ageGroup}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.main>

              {/* Bottom Legal Links */}
              <footer className="w-full max-w-6xl mx-auto text-center space-y-2 pt-2">
                {legalOpen && (
                  <p className="max-w-md mx-auto rounded-xl border border-[#14141F]/20 dark:border-white/15 bg-white/85 dark:bg-[#1E1C35] px-3.5 py-2 text-[11px] text-slate-600 dark:text-slate-300">
                    {t.auth.legalNotice}
                  </p>
                )}
                <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={() => setLegalOpen((prev) => !prev)}
                    className="min-h-[44px] px-2 inline-flex items-center underline underline-offset-2 hover:text-[#14141F] dark:hover:text-white cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                  >
                    {t.auth.termsLink}
                  </button>
                  <span aria-hidden="true">•</span>
                  <button
                    type="button"
                    onClick={() => setLegalOpen((prev) => !prev)}
                    className="min-h-[44px] px-2 inline-flex items-center underline underline-offset-2 hover:text-[#14141F] dark:hover:text-white cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                  >
                    {t.auth.privacyLink}
                  </button>
                </div>
              </footer>
            </motion.div>
          ) : (
            <motion.div
              key={mode === 'register' ? 'step-2b-register' : 'step-3-complete-profile'}
              custom={slideDirection}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="min-h-[100dvh] w-full flex flex-col justify-between bg-[#FAF6F0] dark:bg-[#141326] text-[#14141F] dark:text-[#F4F4FA] px-5 sm:px-10 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:py-8"
            >
              {/* Top Bar: Back button (top-left) + Theme & Language (top-right) */}
              <header className="w-full max-w-6xl mx-auto flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleBackNavigation}
                  aria-label={t.auth.backToWelcome}
                  className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1C35] text-xs font-bold text-[#14141F] dark:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap touch-manipulation active:scale-95 transition-transform duration-100"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.auth.backLabel}</span>
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={theme === 'dark' ? t.controls.lightMode : t.controls.darkMode}
                    className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1C35] text-xs font-bold text-[#14141F] dark:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap touch-manipulation active:scale-95 transition-transform duration-100"
                  >
                    <span>{theme === 'dark' ? t.controls.lightMode : t.controls.darkMode}</span>
                    {theme === 'dark' ? (
                      <Sun className="w-3.5 h-3.5 text-[#FFD86B]" aria-hidden="true" />
                    ) : (
                      <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleLocale}
                    aria-label={`${t.controls.language}: ${locale.toUpperCase()}`}
                    className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1C35] text-xs font-bold text-[#14141F] dark:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap touch-manipulation active:scale-95 transition-transform duration-100"
                  >
                    <span className="font-mono uppercase">{locale}</span>
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </header>

              {mode === 'register' ? (
                <motion.main
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full max-w-[400px] mx-auto my-auto py-8 space-y-5"
                >
                  {/* Brand Mark + Heading */}
                  <div className="text-center space-y-2.5">
                    <div className="inline-flex items-center justify-center gap-2.5">
                      <VibeLogoMark className="w-11 h-11" />
                      <span className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#14141F] dark:text-white">
                        {t.brand.name}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <h1 className="font-display text-2xl sm:text-[26px] font-extrabold tracking-tight">
                        {t.auth.registerTitle}
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                        {t.auth.registerSubtitle}
                      </p>
                    </div>
                  </div>

                  {/* Social Sign-Up Buttons */}
                  <div className="space-y-2.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => {
                        setSlideDirection(1);
                        void handleSocialChoice('apple');
                      }}
                      className="vibe-btn-brutal w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-white dark:bg-[#1E1C35] text-[#14141F] dark:text-white text-sm font-bold inline-flex items-center justify-center gap-2.5 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                    >
                      <AppleGlyph />
                      <span>{t.auth.continueApple}</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      disabled={isGoogleLoading}
                      whileTap={{ scale: 0.98 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => {
                        setSlideDirection(1);
                        void handleSocialChoice('google');
                      }}
                      className="vibe-btn-brutal w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-white dark:bg-[#1E1C35] disabled:opacity-70 text-[#14141F] dark:text-white text-sm font-bold inline-flex items-center justify-center gap-2.5 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                    >
                      <GoogleGlyph />
                      <span>{isGoogleLoading ? t.auth.signingInGoogle : t.auth.continueGoogle}</span>
                    </motion.button>
                  </div>

                  {/* Divider */}
                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-black/15 dark:bg-white/15" />
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t.auth.orDivider}
                    </span>
                    <div className="h-px flex-1 bg-black/15 dark:bg-white/15" />
                  </div>

                  {/* Email/Phone + Password Form */}
                  <form onSubmit={handleMethodSubmit} className="space-y-3.5">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="auth-reg-contact"
                        className="block text-xs font-bold text-[#14141F] dark:text-slate-200"
                      >
                        {t.auth.emailOrPhoneLabel}
                      </label>
                      <div className="relative flex items-center rounded-xl border-2 border-[#14141F] dark:border-white/25 bg-white dark:bg-[#1E1C35] focus-within:outline-2 focus-within:outline-[#FF6B4A]">
                        <Mail
                          className="w-4 h-4 text-slate-500 dark:text-slate-400 ml-3.5 shrink-0 pointer-events-none"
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
                          className="w-full min-h-[46px] bg-transparent pl-2.5 pr-3.5 text-base sm:text-sm text-[#14141F] dark:text-white placeholder:text-slate-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="auth-reg-password"
                        className="block text-xs font-bold text-[#14141F] dark:text-slate-200"
                      >
                        {t.auth.passwordLabel}
                      </label>
                      <div className="relative flex items-center rounded-xl border-2 border-[#14141F] dark:border-white/25 bg-white dark:bg-[#1E1C35] focus-within:outline-2 focus-within:outline-[#FF6B4A]">
                        <Lock
                          className="w-4 h-4 text-slate-500 dark:text-slate-400 ml-3.5 shrink-0 pointer-events-none"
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
                          className="w-full min-h-[46px] bg-transparent pl-2.5 pr-14 text-base sm:text-sm text-[#14141F] dark:text-white placeholder:text-slate-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((prev) => !prev)}
                          aria-label={showRegPassword ? t.auth.hidePassword : t.auth.showPassword}
                          className="absolute right-0.5 min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-[#14141F] dark:hover:text-white cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                        >
                          {showRegPassword ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    {regError && (
                      <p role="alert" className="text-xs font-semibold text-[#C81E4B] dark:text-[#FF7A96]">
                        {regError}
                      </p>
                    )}

                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.98 }}
                      transition={SPRING_SNAPPY}
                      className="vibe-btn-brutal w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#FF6B4A] hover:bg-[#FF5733] text-[#14141F] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                    >
                      <span>{t.auth.submitSignUp}</span>
                      <ArrowRight className="w-4 h-4 stroke-[2.25]" aria-hidden="true" />
                    </motion.button>
                  </form>

                  {/* Switch to Login */}
                  <p className="text-center text-xs text-slate-600 dark:text-slate-300">
                    <span>{t.auth.alreadyHaveAccount} </span>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginError(null);
                        setSlideDirection(-1);
                        setMode('login');
                      }}
                      className="min-h-[44px] px-2 inline-flex items-center font-bold text-[#14141F] dark:text-white underline underline-offset-2 hover:text-[#D92662] cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                    >
                      {t.auth.signIn}
                    </button>
                  </p>
                </motion.main>
              ) : (
                <motion.main
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full max-w-[460px] mx-auto my-auto py-6 space-y-5"
                >
                  {/* Brand Mark + Heading */}
                  <div className="text-center space-y-2">
                    <div className="inline-flex items-center justify-center gap-2">
                      <VibeLogoMark className="w-9 h-9" />
                      <span className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#14141F] dark:text-white">
                        {t.brand.name}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-[#D94E2E] dark:text-[#FF9E80]">
                        {t.auth.methodPrefix} {methodLabel}
                      </p>
                      <h1 className="font-display text-2xl sm:text-[26px] font-extrabold tracking-tight">
                        {t.auth.completeProfileTitle}
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                        {t.auth.completeProfileSubtitle}
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleCompleteProfileSubmit} className="space-y-3.5">
                    {/* Prénom + Nom */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="auth-profile-firstname"
                          className="block text-xs font-bold text-[#14141F] dark:text-slate-200"
                        >
                          {t.auth.firstNameLabel}
                        </label>
                        <div className="relative flex items-center rounded-xl border-2 border-[#14141F] dark:border-white/25 bg-white dark:bg-[#1E1C35] focus-within:outline-2 focus-within:outline-[#FF6B4A]">
                          <User
                            className="w-4 h-4 text-slate-500 dark:text-slate-400 ml-3 shrink-0 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="auth-profile-firstname"
                            type="text"
                            value={firstName}
                            onChange={(e) => handleFirstNameChange(e.target.value)}
                            placeholder={t.auth.firstNamePlaceholder}
                            className="w-full min-h-[44px] bg-transparent pl-2.5 pr-3 text-base sm:text-sm text-[#14141F] dark:text-white placeholder:text-slate-400 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="auth-profile-lastname"
                          className="block text-xs font-bold text-[#14141F] dark:text-slate-200"
                        >
                          {t.auth.lastNameLabel}
                        </label>
                        <input
                          id="auth-profile-lastname"
                          type="text"
                          value={lastName}
                          onChange={(e) => handleLastNameChange(e.target.value)}
                          placeholder={t.auth.lastNamePlaceholder}
                          className="w-full min-h-[44px] px-3.5 rounded-xl border-2 border-[#14141F] dark:border-white/25 bg-white dark:bg-[#1E1C35] text-base sm:text-sm text-[#14141F] dark:text-white placeholder:text-slate-400 focus:outline-2 focus:outline-[#FF6B4A]"
                        />
                      </div>
                    </div>

                    {/* Nom d'utilisateur + Date de naissance */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="auth-profile-username"
                          className="block text-xs font-bold text-[#14141F] dark:text-slate-200"
                        >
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
                          className="w-full min-h-[44px] px-3.5 rounded-xl border-2 border-[#14141F] dark:border-white/25 bg-white dark:bg-[#1E1C35] text-base sm:text-sm text-[#14141F] dark:text-white placeholder:text-slate-400 focus:outline-2 focus:outline-[#FF6B4A]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="auth-profile-birthdate"
                          className="block text-xs font-bold text-[#14141F] dark:text-slate-200"
                        >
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
                          className="w-full min-h-[44px] px-3 rounded-xl border-2 border-[#14141F] dark:border-white/25 bg-white dark:bg-[#1E1C35] text-base sm:text-sm text-[#14141F] dark:text-white dark:[color-scheme:dark] focus:outline-2 focus:outline-[#FF6B4A]"
                        />
                      </div>
                    </div>

                    {isMinorPreview && (
                      <p className="rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#D8F3EF] dark:bg-[#1C3A38] px-3 py-2 text-xs font-semibold text-[#14141F] dark:text-[#A7F3D0] flex items-center gap-2">
                        <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t.auth.minorShieldAutoNotice}</span>
                      </p>
                    )}

                    {/* Numéro de téléphone + Ville */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="auth-profile-phone"
                          className="block text-xs font-bold text-[#14141F] dark:text-slate-200"
                        >
                          {t.auth.phoneLabel}
                        </label>
                        <div className="relative flex items-center rounded-xl border-2 border-[#14141F] dark:border-white/25 bg-white dark:bg-[#1E1C35] focus-within:outline-2 focus-within:outline-[#FF6B4A]">
                          <Phone
                            className="w-4 h-4 text-slate-500 dark:text-slate-400 ml-3 shrink-0 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="auth-profile-phone"
                            type="tel"
                            value={phoneNumber}
                            onChange={(e) => {
                              setPhoneNumber(e.target.value);
                              if (profileError) setProfileError(null);
                            }}
                            placeholder={t.auth.phonePlaceholder}
                            className="w-full min-h-[44px] bg-transparent pl-2.5 pr-3 text-base sm:text-sm text-[#14141F] dark:text-white placeholder:text-slate-400 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="auth-profile-city"
                          className="block text-xs font-bold text-[#14141F] dark:text-slate-200"
                        >
                          {t.auth.cityLabel}
                        </label>
                        <div className="relative flex items-center rounded-xl border-2 border-[#14141F] dark:border-white/25 bg-white dark:bg-[#1E1C35] focus-within:outline-2 focus-within:outline-[#FF6B4A]">
                          <MapPin
                            className="w-4 h-4 text-slate-500 dark:text-slate-400 ml-3 shrink-0 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="auth-profile-city"
                            type="text"
                            value={city}
                            onChange={(e) => {
                              setCity(e.target.value);
                              if (profileError) setProfileError(null);
                            }}
                            placeholder={t.auth.cityPlaceholder}
                            className="w-full min-h-[44px] bg-transparent pl-2.5 pr-3 text-base sm:text-sm text-[#14141F] dark:text-white placeholder:text-slate-400 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Centres d'intérêt */}
                    <div className="space-y-2">
                      <span className="block text-xs font-bold text-[#14141F] dark:text-slate-200">
                        {t.auth.interestsLabel}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {interests.map((interest) => {
                          const selected = selectedInterests.includes(interest.id);
                          return (
                            <button
                              key={interest.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => toggleProfileInterest(interest.id)}
                              className={`min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl border-2 border-[#14141F] dark:border-white/25 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100 ${
                                selected
                                  ? 'bg-[#FFD86B] dark:bg-[#6E44FF] text-[#14141F] dark:text-white shadow-[2px_2px_0_#14141F] dark:shadow-[2px_2px_0_rgba(0,0,0,0.5)]'
                                  : 'bg-white dark:bg-[#1E1C35] text-[#14141F] dark:text-slate-200 hover:bg-[#FFF6D6] dark:hover:bg-[#282545]'
                              }`}
                            >
                              {selected && <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />}
                              <span>{localize(interest.label)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {profileError && (
                      <p role="alert" className="text-xs font-semibold text-[#C81E4B] dark:text-[#FF7A96]">
                        {profileError}
                      </p>
                    )}

                    <motion.button
                      type="submit"
                      disabled={isSubmittingProfile}
                      whileTap={{ scale: 0.98 }}
                      transition={SPRING_SNAPPY}
                      className="vibe-btn-brutal w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#FF6B4A] hover:bg-[#FF5733] disabled:opacity-70 text-[#14141F] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                    >
                      <span>{t.auth.submitCompleteProfile}</span>
                      <ArrowRight className="w-4 h-4 stroke-[2.25]" aria-hidden="true" />
                    </motion.button>
                  </form>
                </motion.main>
              )}

              {/* Bottom Legal Links */}
              <footer className="w-full max-w-6xl mx-auto text-center space-y-2 pt-2">
                {legalOpen && (
                  <p className="max-w-md mx-auto rounded-xl border border-[#14141F]/20 dark:border-white/15 bg-white/85 dark:bg-[#1E1C35] px-3.5 py-2 text-[11px] text-slate-600 dark:text-slate-300">
                    {t.auth.legalNotice}
                  </p>
                )}
                <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={() => setLegalOpen((prev) => !prev)}
                    className="min-h-[44px] px-2 inline-flex items-center underline underline-offset-2 hover:text-[#14141F] dark:hover:text-white cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                  >
                    {t.auth.termsLink}
                  </button>
                  <span aria-hidden="true">•</span>
                  <button
                    type="button"
                    onClick={() => setLegalOpen((prev) => !prev)}
                    className="min-h-[44px] px-2 inline-flex items-center underline underline-offset-2 hover:text-[#14141F] dark:hover:text-white cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                  >
                    {t.auth.privacyLink}
                  </button>
                </div>
              </footer>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
}
