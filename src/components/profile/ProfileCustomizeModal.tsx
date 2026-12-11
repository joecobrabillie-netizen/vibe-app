import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Eye,
  ImagePlus,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import {
  BANNER_PRESETS,
  BannerPresetId,
  hasProfileDraftChanges,
  MAX_BIO_LENGTH,
  MAX_INTEREST_TAGS,
  MAX_LOCATION_LENGTH,
  MAX_TAG_LENGTH,
  normalizeInterestTags,
  normalizeUsernameInput,
  ProfileCustomizationDraft,
  ProfileValidationErrorKey,
  STUDIO_AVATAR_PRESETS,
  SUGGESTED_INTEREST_TAGS,
  validateProfileCustomizationDraft,
} from '../../logic/profileCustomization';
import { compressImageFileToDataUrl } from '../../utils/imageCompress';
import { SafeImage } from '../ui/SafeImage';
import {
  getBannerPresetClass,
  getTagClassName,
  ProfileIdentityCard,
} from './ProfileIdentityCard';

interface ProfileCustomizeModalProps {
  open: boolean;
  onClose: () => void;
  initialDraft: ProfileCustomizationDraft;
  age: number;
  rankLabel: string;
  isCertified: boolean;
}

export function ProfileCustomizeModal({
  open,
  onClose,
  initialDraft,
  age,
  rankLabel,
  isCertified,
}: ProfileCustomizeModalProps) {
  const { t, locale, saveProfileCustomization, showToast } = useVibe();
  const [draft, setDraft] = useState<ProfileCustomizationDraft>(initialDraft);
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
  const [tagInput, setTagInput] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState<'banner' | 'avatar' | null>(null);

  const bannerFileRef = useRef<HTMLInputElement | null>(null);
  const avatarFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(initialDraft);
      setActiveTab('edit');
      setTagInput('');
      setErrorText(null);
      setIsSaving(false);
    }
  }, [open, initialDraft]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, isSaving, onClose]);

  const hasChanges = useMemo(
    () => hasProfileDraftChanges(initialDraft, draft),
    [initialDraft, draft]
  );

  if (!open) return null;

  const mapErrorKey = (key?: ProfileValidationErrorKey, serverError?: string): string => {
    switch (key) {
      case 'usernameInvalid':
        return t.profile.errUsernameInvalid;
      case 'displayNameShort':
        return t.profile.errDisplayNameShort;
      case 'bioUnsafe':
        return t.profile.errBioUnsafe;
      case 'preciseAddress':
        return t.profile.errPreciseAddress;
      case 'unsafeContactInfo':
        return t.validation.unsafeContactInfo;
      case 'invalidImage':
        return t.profile.errInvalidImage;
      default:
        return serverError || t.profile.errSaveFailed;
    }
  };

  const handleBannerUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorText(null);
    setIsProcessingImage('banner');
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1080, 360, 0.82);
      setDraft((prev) => ({ ...prev, bannerUrl: dataUrl }));
    } catch {
      setErrorText(t.profile.errInvalidImage);
    } finally {
      setIsProcessingImage(null);
    }
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorText(null);
    setIsProcessingImage('avatar');
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 320, 320, 0.84);
      setDraft((prev) => ({ ...prev, avatarUrl: dataUrl }));
    } catch {
      setErrorText(t.profile.errInvalidImage);
    } finally {
      setIsProcessingImage(null);
    }
  };

  const handleAddTag = (rawValue?: string) => {
    const value = (rawValue ?? tagInput).trim();
    if (!value) return;
    const nextTags = normalizeInterestTags([...draft.interestTags, value]);
    setDraft((prev) => ({ ...prev, interestTags: nextTags }));
    if (rawValue === undefined) {
      setTagInput('');
    }
    setErrorText(null);
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setDraft((prev) => ({
      ...prev,
      interestTags: prev.interestTags.filter(
        (tag) => tag.toLowerCase() !== tagToRemove.toLowerCase()
      ),
    }));
  };

  const handleToggleSuggestedTag = (label: string) => {
    const exists = draft.interestTags.some((tag) => tag.toLowerCase() === label.toLowerCase());
    if (exists) {
      handleRemoveTag(label);
    } else {
      handleAddTag(label);
    }
  };

  const handleOpenPreview = () => {
    const check = validateProfileCustomizationDraft(draft);
    if (!check.ok) {
      setErrorText(mapErrorKey(check.errorKey));
      return;
    }
    setErrorText(null);
    setActiveTab('preview');
  };

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setErrorText(null);

    const check = validateProfileCustomizationDraft(draft);
    if (!check.ok) {
      setErrorText(mapErrorKey(check.errorKey));
      return;
    }

    setIsSaving(true);
    try {
      const res = await saveProfileCustomization(check.sanitized);
      if (!res.ok) {
        setErrorText(mapErrorKey(res.errorKey, res.serverError));
        return;
      }
      showToast(t.profile.savedProfileToast);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#14141F]/65 md:backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-customize-title"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <div
        className="vibe-card w-full max-w-2xl max-h-[85dvh] rounded-2xl bg-[#FAF6F0] dark:bg-[#17152B] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="shrink-0 border-b-2 border-[#14141F] dark:border-white/15 px-4 sm:px-6 py-3.5 bg-[#FFFDF9] dark:bg-[#1D1B2E] space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <h2
                id="profile-customize-title"
                className="font-display text-lg sm:text-xl font-bold tracking-tight flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#FF4D8D] shrink-0" aria-hidden="true" />
                <span>{t.profile.customizeTitle}</span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {t.profile.customizeSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              aria-label={t.modals.cancel}
              className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#FAF6F0] dark:bg-[#25223C] inline-flex items-center justify-center cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Edit / Preview Switcher */}
          <div
            role="tablist"
            aria-label={t.profile.customizeTitle}
            className="grid grid-cols-2 gap-2 p-1 rounded-xl border-2 border-[#14141F] dark:border-white/15 bg-[#FAF6F0] dark:bg-[#14141F]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'edit'}
              onClick={() => setActiveTab('edit')}
              className={`min-h-[44px] px-3 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation active:scale-95 transition-[background-color,color,transform] duration-100 ${
                activeTab === 'edit'
                  ? 'bg-[#14141F] text-white dark:bg-[#FFE4B8] dark:text-[#14141F]'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.profile.tabEdit}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'preview'}
              onClick={handleOpenPreview}
              className={`min-h-[44px] px-3 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation active:scale-95 transition-[background-color,color,transform] duration-100 ${
                activeTab === 'preview'
                  ? 'bg-[#14141F] text-white dark:bg-[#FFE4B8] dark:text-[#14141F]'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.profile.tabPreview}</span>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <form
          id="profile-customize-form"
          onSubmit={handleSave}
          className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 space-y-5"
        >
          {activeTab === 'preview' ? (
            <div className="space-y-4">
              <div className="rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#FFF3C4] dark:bg-[#3A3018] px-3.5 py-2.5 text-xs font-semibold text-[#14141F] dark:text-[#FDE68A] flex items-center gap-2">
                <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.profile.previewHint}</span>
              </div>

              <ProfileIdentityCard
                displayName={draft.displayName.trim() || initialDraft.displayName}
                username={normalizeUsernameInput(draft.username) || initialDraft.username}
                bio={draft.bio}
                avatarUrl={draft.avatarUrl || initialDraft.avatarUrl}
                bannerUrl={draft.bannerUrl}
                bannerPreset={draft.bannerPreset}
                locationLabel={draft.locationLabel}
                interestTags={draft.interestTags}
                age={age}
                yearsOldLabel={t.common.yearsOld}
                rankLabel={rankLabel}
                isCertified={isCertified}
                vibeurCertifiedLabel={t.sidequest.vibeurCertifiedBadge}
                vibeurBadgeAria={t.sidequest.vibeurBadgeAria}
                previewBadgeLabel={t.profile.unsavedChangesBadge}
              />
            </div>
          ) : (
            <>
              {/* Live Mini Header Preview while editing */}
              <div className="rounded-2xl border-2 border-[#14141F] dark:border-white/20 overflow-hidden bg-[#FFFDF9] dark:bg-[#1D1B2E] shadow-[3px_3px_0_#14141F] dark:shadow-none">
                <div
                  className={`relative h-20 sm:h-24 w-full border-b-2 border-[#14141F] dark:border-white/15 overflow-hidden ${
                    draft.bannerUrl
                      ? 'bg-[#FAF6F0] dark:bg-[#17152B]'
                      : getBannerPresetClass(draft.bannerPreset).bg
                  }`}
                >
                  {draft.bannerUrl && (
                    <img
                      src={draft.bannerUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span className="absolute top-2 left-2.5 px-2 py-0.5 rounded-md border-[1.5px] border-[#14141F] bg-[#FFFDF9]/95 text-[#14141F] text-[10px] font-bold">
                    {t.profile.livePreviewTitle}
                  </span>
                </div>
                <div className="relative z-10 px-4 pb-3 pt-2 flex items-center gap-3">
                  <SafeImage
                    src={draft.avatarUrl || initialDraft.avatarUrl}
                    alt={draft.displayName || initialDraft.displayName}
                    className="-mt-9 w-14 h-14 rounded-full object-cover border-2 border-[#14141F] dark:border-white/30 bg-[#FAF6F0] dark:bg-[#17152B] shadow-[2px_2px_0_#14141F] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold truncate leading-snug">
                      {draft.displayName.trim() || initialDraft.displayName}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                      @{normalizeUsernameInput(draft.username) || initialDraft.username}
                      {draft.locationLabel.trim() ? ` · ${draft.locationLabel.trim()}` : ''}
                    </p>
                  </div>
                </div>
              </div>

              {/* Banner Customization */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                    {t.profile.bannerSectionLabel}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      ref={bannerFileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleBannerUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => bannerFileRef.current?.click()}
                      disabled={isProcessingImage !== null}
                      className="min-h-[44px] px-3 rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#FFFDF9] dark:bg-[#25223C] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                    >
                      {isProcessingImage === 'banner' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{t.profile.uploadBannerBtn}</span>
                    </button>
                    {draft.bannerUrl && (
                      <button
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, bannerUrl: '' }))}
                        className="min-h-[44px] px-3 rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#FFE4D6] dark:bg-[#4E261A] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.profile.resetBannerBtn}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {BANNER_PRESETS.map((preset) => {
                    const selected = !draft.bannerUrl && draft.bannerPreset === preset.id;
                    const visual = getBannerPresetClass(preset.id);
                    const label = locale === 'fr' ? preset.labelFr : preset.labelEn;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            bannerUrl: '',
                            bannerPreset: preset.id as BannerPresetId,
                          }))
                        }
                        className={`min-h-[54px] rounded-xl border-2 p-2 text-left flex flex-col justify-between cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100 ${visual.bg} ${
                          selected
                            ? 'border-[#14141F] dark:border-white ring-2 ring-[#FF4D8D] shadow-[2px_2px_0_#14141F]'
                            : 'border-[#14141F]/60 dark:border-white/20'
                        }`}
                      >
                        <span className="flex justify-end">
                          {selected && (
                            <span className="w-4 h-4 rounded-full bg-[#14141F] text-white inline-flex items-center justify-center">
                              <Check className="w-2.5 h-2.5" aria-hidden="true" />
                            </span>
                          )}
                        </span>
                        <span className="text-[11px] font-bold text-[#14141F] dark:text-white leading-tight">
                          {label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Profile Photo */}
              <div className="space-y-2.5">
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                  {t.profile.avatarSectionLabel}
                </label>
                <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl border-2 border-[#14141F] dark:border-white/15 bg-[#FFFDF9] dark:bg-[#1D1B2E]">
                  <SafeImage
                    src={draft.avatarUrl || initialDraft.avatarUrl}
                    alt={draft.displayName || initialDraft.displayName}
                    className="w-14 h-14 rounded-full object-cover border-2 border-[#14141F] dark:border-white/25 shrink-0"
                  />
                  <input
                    ref={avatarFileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => avatarFileRef.current?.click()}
                    disabled={isProcessingImage !== null}
                    className="vibe-btn-brutal min-h-[44px] px-3.5 rounded-xl bg-[#EDE9FE] dark:bg-[#2F2359] text-[#14141F] dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer touch-manipulation active:scale-95"
                  >
                    {isProcessingImage === 'avatar' ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Camera className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{t.profile.uploadAvatarBtn}</span>
                  </button>

                  <div className="flex items-center gap-2 ml-auto">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:inline">
                      {t.profile.studioAvatarsLabel}
                    </span>
                    {STUDIO_AVATAR_PRESETS.map((preset) => {
                      const active = draft.avatarUrl === preset.url;
                      return (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, avatarUrl: preset.url }))}
                          aria-label={`${t.profile.studioAvatarsLabel}: ${preset.label}`}
                          className={`min-h-[44px] min-w-[44px] p-0.5 rounded-full border-2 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100 ${
                            active
                              ? 'border-[#FF4D8D] ring-2 ring-[#FF4D8D]/40'
                              : 'border-[#14141F]/40 dark:border-white/20'
                          }`}
                        >
                          <SafeImage
                            src={preset.url}
                            alt={preset.label}
                            className="w-9 h-9 rounded-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Display Name & Username */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-display-name"
                    className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200"
                  >
                    {t.profile.displayNameLabel}
                  </label>
                  <input
                    id="profile-display-name"
                    type="text"
                    value={draft.displayName}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, displayName: e.target.value.slice(0, 60) }));
                      setErrorText(null);
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#FFFDF9] dark:bg-[#1D1B2E] text-base sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#7657F6]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-username"
                    className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200"
                  >
                    {t.profile.usernameLabel}
                  </label>
                  <div className="relative flex items-center">
                    <span
                      aria-hidden="true"
                      className="absolute left-3.5 text-sm font-bold text-slate-500 dark:text-slate-400"
                    >
                      @
                    </span>
                    <input
                      id="profile-username"
                      type="text"
                      value={draft.username}
                      onChange={(e) => {
                        setDraft((prev) => ({
                          ...prev,
                          username: normalizeUsernameInput(e.target.value),
                        }));
                        setErrorText(null);
                      }}
                      className="w-full min-h-[44px] pl-8 pr-3.5 py-2 rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#FFFDF9] dark:bg-[#1D1B2E] text-base sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#7657F6]"
                    />
                  </div>
                </div>
              </div>

              {/* Bio */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="profile-bio"
                    className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200"
                  >
                    {t.profile.bioLabel}
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {draft.bio.length}/{MAX_BIO_LENGTH}
                  </span>
                </div>
                <textarea
                  id="profile-bio"
                  rows={3}
                  value={draft.bio}
                  onChange={(e) => {
                    setDraft((prev) => ({
                      ...prev,
                      bio: e.target.value.slice(0, MAX_BIO_LENGTH),
                    }));
                    setErrorText(null);
                  }}
                  placeholder={t.profile.bioPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#FFFDF9] dark:bg-[#1D1B2E] text-base sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#7657F6] resize-none"
                />
              </div>

              {/* Optional Broad Location (Privacy-Safe) */}
              <div className="space-y-1.5">
                <label
                  htmlFor="profile-location"
                  className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200"
                >
                  {t.profile.locationLabel}
                </label>
                <div className="relative flex items-center">
                  <MapPin
                    className="w-4 h-4 text-[#FF5A5F] absolute left-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="profile-location"
                    type="text"
                    value={draft.locationLabel}
                    onChange={(e) => {
                      setDraft((prev) => ({
                        ...prev,
                        locationLabel: e.target.value.slice(0, MAX_LOCATION_LENGTH),
                      }));
                      setErrorText(null);
                    }}
                    placeholder={t.profile.locationPlaceholder}
                    className="w-full min-h-[44px] pl-10 pr-11 py-2 rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#FFFDF9] dark:bg-[#1D1B2E] text-base sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#7657F6]"
                  />
                  {draft.locationLabel && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({ ...prev, locationLabel: '' }));
                        setErrorText(null);
                      }}
                      aria-label={t.profile.clearLocationAria}
                      className="absolute right-1 min-h-[40px] min-w-[40px] rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-[#14141F] dark:hover:text-white cursor-pointer touch-manipulation"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {t.profile.locationPrivacyHint}
                </p>
              </div>

              {/* Colorful Interest Tags */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="profile-interest-tag-input"
                    className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200"
                  >
                    {t.profile.tagsSectionLabel}
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {draft.interestTags.length}/{MAX_INTEREST_TAGS} · {t.profile.tagsLimitHint}
                  </span>
                </div>

                {/* Current Tags */}
                {draft.interestTags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {draft.interestTags.map((tag, idx) => (
                      <span
                        key={`${tag.toLowerCase()}-${idx}`}
                        className={`inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg border-[1.5px] border-[#14141F] dark:border-white/20 text-xs font-bold shadow-[2px_2px_0_#14141F] dark:shadow-none ${getTagClassName(
                          tag,
                          idx
                        )}`}
                      >
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(tag)}
                          aria-label={`${t.profile.removeTagAria} ${tag}`}
                          className="w-6 h-6 rounded-md inline-flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer touch-manipulation"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Add Custom Tag */}
                <div className="flex items-center gap-2">
                  <input
                    id="profile-interest-tag-input"
                    type="text"
                    value={tagInput}
                    maxLength={MAX_TAG_LENGTH}
                    disabled={draft.interestTags.length >= MAX_INTEREST_TAGS}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    placeholder={t.profile.tagsPlaceholder}
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#FFFDF9] dark:bg-[#1D1B2E] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#7657F6] disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddTag()}
                    disabled={!tagInput.trim() || draft.interestTags.length >= MAX_INTEREST_TAGS}
                    className="vibe-btn-brutal min-h-[44px] px-4 rounded-xl bg-[#DCFCE7] dark:bg-[#163F2E] text-[#14141F] dark:text-[#A7F3D0] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer touch-manipulation active:scale-95 disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>{t.profile.addTagBtn}</span>
                  </button>
                </div>

                {/* Suggested Tags */}
                <div className="space-y-1.5 pt-1">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {t.profile.tagsSuggestionsLabel}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGGESTED_INTEREST_TAGS.map((item) => {
                      const label = locale === 'fr' ? item.fr : item.en;
                      const selected = draft.interestTags.some(
                        (tag) => tag.toLowerCase() === label.toLowerCase()
                      );
                      return (
                        <button
                          key={item.fr}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => handleToggleSuggestedTag(label)}
                          disabled={!selected && draft.interestTags.length >= MAX_INTEREST_TAGS}
                          className={`min-h-[36px] px-2.5 py-1 rounded-lg border-[1.5px] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100 disabled:opacity-45 ${
                            selected
                              ? 'border-[#14141F] bg-[#14141F] text-white dark:border-white/30 dark:bg-[#FFE4B8] dark:text-[#14141F]'
                              : 'border-[#14141F]/35 dark:border-white/15 bg-[#FFFDF9] dark:bg-[#1D1B2E] text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {selected ? (
                            <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                          ) : (
                            <Plus className="w-3 h-3 shrink-0" aria-hidden="true" />
                          )}
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {errorText && (
            <div
              role="alert"
              className="rounded-xl border-2 border-[#C81E4B] bg-[#FFE4EC] dark:bg-[#4A1728] px-3.5 py-2.5 text-xs font-semibold text-[#9F1239] dark:text-[#FDA4AF] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorText}</span>
            </div>
          )}
        </form>

        {/* Modal Footer */}
        <div className="shrink-0 border-t-2 border-[#14141F] dark:border-white/15 px-3 sm:px-6 py-3 bg-[#FFFDF9] dark:bg-[#1D1B2E] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="min-h-[44px] px-3 sm:px-4 rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#FAF6F0] dark:bg-[#25223C] text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
          >
            {t.modals.cancel}
          </button>

          <div className="flex items-center gap-2 min-w-0">
            {activeTab === 'edit' ? (
              <button
                type="button"
                onClick={handleOpenPreview}
                disabled={isSaving}
                className="vibe-btn-brutal min-h-[44px] px-3 sm:px-4 rounded-xl bg-[#E0F2FE] dark:bg-[#193552] text-[#14141F] dark:text-[#BAE6FD] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer touch-manipulation active:scale-95"
              >
                <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.profile.tabPreview}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('edit')}
                disabled={isSaving}
                className="vibe-btn-brutal min-h-[44px] px-3 sm:px-4 rounded-xl bg-[#EDE9FE] dark:bg-[#2F2359] text-[#14141F] dark:text-[#DDD6FE] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer touch-manipulation active:scale-95"
              >
                <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.profile.tabEdit}</span>
              </button>
            )}

            <button
              type="submit"
              form="profile-customize-form"
              disabled={isSaving}
              className="vibe-btn-brutal min-h-[44px] px-3.5 sm:px-5 rounded-xl bg-gradient-to-r from-[#FF3E8A] via-[#FF6B5A] to-[#FF962E] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer touch-manipulation active:scale-95 disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{isSaving ? t.profile.savingProfileBtn : t.profile.saveProfileBtn}</span>
              {hasChanges && !isSaving && (
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-[#FFF3C4] border border-[#14141F] shrink-0"
                />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
