import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { CreateModalTab, useVibe } from '../../context/VibeContext';
import { useDialogAccessibility } from '../../hooks/useDialogAccessibility';
import {
  getAgeGroup,
  sanitizeUserText,
  validatePostInput,
  validateQuestInput,
} from '../../logic/vibeRules';
import { QuestDifficulty, QuestScope, SensitivityLevel } from '../../types/vibe';
import { EASE_SMOOTH, SPRING_SHEET, SPRING_SNAPPY } from '../ui/MotionPrimitives';

export function CreateModal() {
  const {
    createOpen,
    createInitialTab,
    state: { communities },
    currentUser,
    t,
    localize,
    closeCreate,
    createPost,
    createQuest,
    createDiscussion,
    setActivePillar,
  } = useVibe();

  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogAccessibility({
    isOpen: createOpen,
    onClose: closeCreate,
    containerRef: dialogRef,
  });

  const isMinor = getAgeGroup(currentUser.birthDate).ageGroup === '15-17';

  const [tab, setTab] = useState<CreateModalTab>(createInitialTab);
  const [postBody, setPostBody] = useState('');
  const [communityId, setCommunityId] = useState(communities[0]?.id || '');
  const [postSensitivity, setPostSensitivity] = useState<SensitivityLevel>('standard');

  const [questTitle, setQuestTitle] = useState('');
  const [questDesc, setQuestDesc] = useState('');
  const [questScope, setQuestScope] = useState<QuestScope>('daily');
  const [questDifficulty, setQuestDifficulty] = useState<QuestDifficulty>('easy');

  const [discTitle, setDiscTitle] = useState('');
  const [discPrompt, setDiscPrompt] = useState('');
  const [discSensitivity, setDiscSensitivity] = useState<SensitivityLevel>('standard');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (createOpen) {
      setTab(createInitialTab);
      setErrorMsg(null);
    }
  }, [createOpen, createInitialTab]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (tab === 'post') {
      const check = validatePostInput(postBody, communityId);
      if (!check.valid && check.errorKey) {
        setErrorMsg(t.validation[check.errorKey]);
        return;
      }
      if (!sanitizeUserText(postBody).safe) {
        setErrorMsg(t.validation.unsafeContactInfo);
        return;
      }
      const result = createPost(
        postBody,
        communityId,
        isMinor ? 'standard' : postSensitivity
      );
      if (result && !result.ok && result.errorKey) {
        setErrorMsg(t.validation[result.errorKey]);
        return;
      }
      setPostBody('');
      setPostSensitivity('standard');
      setActivePillar('vibe');
      closeCreate();
      return;
    }

    if (tab === 'quest') {
      const check = validateQuestInput(questTitle, questDesc);
      if (!check.valid && check.errorKey) {
        setErrorMsg(t.validation[check.errorKey]);
        return;
      }
      createQuest({
        title: questTitle,
        description: questDesc,
        scope: questScope,
        difficulty: questDifficulty,
        category: t.modals.defaultQuestCategory,
      });
      setQuestTitle('');
      setQuestDesc('');
      setActivePillar('sidequest');
      closeCreate();
      return;
    }

    if (!discTitle.trim() || !discPrompt.trim()) {
      setErrorMsg(t.validation.requiredText);
      return;
    }
    if (discTitle.trim().length < 5 || discPrompt.trim().length < 8) {
      setErrorMsg(t.validation.minLength);
      return;
    }
    if (!sanitizeUserText(discTitle).safe || !sanitizeUserText(discPrompt).safe) {
      setErrorMsg(t.validation.unsafeContactInfo);
      return;
    }
    const result = createDiscussion(
      discTitle,
      discPrompt,
      isMinor ? 'standard' : discSensitivity
    );
    if (result && !result.ok && result.errorKey) {
      setErrorMsg(t.validation[result.errorKey]);
      return;
    }
    setDiscTitle('');
    setDiscPrompt('');
    setDiscSensitivity('standard');
    setActivePillar('unfiltered');
    closeCreate();
  };

  return (
    <AnimatePresence>
      {createOpen && (
        <motion.div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: EASE_SMOOTH }}
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={SPRING_SHEET}
            className="w-full md:max-w-lg max-h-[85dvh] overflow-y-auto rounded-t-3xl md:rounded-2xl bg-white dark:bg-[#201D3A] border border-black/10 dark:border-white/10 p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:pb-6 space-y-5 shadow-lg md:shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 id="create-modal-title" className="font-display text-lg font-bold">
                {t.modals.createTitle}
              </h2>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                transition={SPRING_SNAPPY}
                onClick={closeCreate}
                aria-label={t.pwa.close}
                className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#282447] cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </motion.button>
            </div>

            {/* Segmented Type Selector */}
            <div className="flex sm:grid sm:grid-cols-3 gap-1 p-1 rounded-xl bg-[#F6F6FB] dark:bg-[#17152B] overflow-x-auto flex-nowrap scrollbar-none">
              {(
                [
                  { id: 'post', label: t.modals.tabPost },
                  { id: 'quest', label: t.modals.tabQuest },
                  { id: 'discussion', label: t.modals.tabDiscussion },
                ] as const
              ).map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setErrorMsg(null);
                    }}
                    className={`relative min-h-[44px] min-w-[44px] shrink-0 sm:shrink px-3 sm:px-2 py-1.5 rounded-lg text-xs font-medium transition-[color,background-color,border-color,transform] duration-100 cursor-pointer whitespace-nowrap sm:truncate touch-manipulation active:scale-95 ${
                      active
                        ? 'text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#17152B] dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="create-tab-pill"
                        transition={SPRING_SNAPPY}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-lg bg-[#7657F6]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === 'post' && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="create-post-community" className="block text-xs font-medium">
                      {t.vibe.selectCommunity}
                    </label>
                    <select
                      id="create-post-community"
                      value={communityId}
                      onChange={(e) => setCommunityId(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-black/10 dark:border-white/15 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-sm"
                    >
                      {communities.map((c) => (
                        <option key={c.id} value={c.id}>
                          {localize(c.name)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="create-post-body" className="block text-xs font-medium">
                      {t.modals.tabPost}
                    </label>
                    <textarea
                      id="create-post-body"
                      rows={4}
                      value={postBody}
                      onChange={(e) => setPostBody(e.target.value)}
                      placeholder={t.vibe.composerPlaceholder}
                      className="w-full p-3 rounded-xl border border-black/10 dark:border-white/15 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-sm"
                    />
                  </div>
                  {!isMinor && (
                    <div className="space-y-1.5">
                      <label htmlFor="create-post-sens" className="block text-xs font-medium">
                        {t.modals.sensitivityLabel}
                      </label>
                      <select
                        id="create-post-sens"
                        value={postSensitivity}
                        onChange={(e) => setPostSensitivity(e.target.value as SensitivityLevel)}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-black/10 dark:border-white/15 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-sm"
                      >
                        <option value="standard">{t.modals.sensitivityStandard}</option>
                        <option value="mature_18_plus">{t.modals.sensitivityMature}</option>
                      </select>
                    </div>
                  )}
                </>
              )}

              {tab === 'quest' && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="create-quest-title" className="block text-xs font-medium">
                      {t.modals.questTitleLabel}
                    </label>
                    <input
                      id="create-quest-title"
                      type="text"
                      value={questTitle}
                      onChange={(e) => setQuestTitle(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-black/10 dark:border-white/15 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="create-quest-desc" className="block text-xs font-medium">
                      {t.modals.questDescLabel}
                    </label>
                    <textarea
                      id="create-quest-desc"
                      rows={3}
                      value={questDesc}
                      onChange={(e) => setQuestDesc(e.target.value)}
                      className="w-full p-3 rounded-xl border border-black/10 dark:border-white/15 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label htmlFor="create-quest-scope" className="block text-xs font-medium">
                        {t.modals.questScopeLabel}
                      </label>
                      <select
                        id="create-quest-scope"
                        value={questScope}
                        onChange={(e) => setQuestScope(e.target.value as QuestScope)}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-black/10 dark:border-white/15 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-sm"
                      >
                        <option value="daily">{t.sidequest.filters.daily}</option>
                        <option value="weekly">{t.sidequest.filters.weekly}</option>
                        <option value="global">{t.sidequest.filters.global}</option>
                        <option value="friend">{t.sidequest.filters.friend}</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="create-quest-diff" className="block text-xs font-medium">
                        {t.modals.questDifficultyLabel}
                      </label>
                      <select
                        id="create-quest-diff"
                        value={questDifficulty}
                        onChange={(e) => setQuestDifficulty(e.target.value as QuestDifficulty)}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-black/10 dark:border-white/15 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-sm"
                      >
                        <option value="easy">{t.sidequest.smallChallengeLabel} (+5 XP)</option>
                        <option value="medium">{t.sidequest.grandChallengeLabel} (+25 XP)</option>
                        <option value="hard">{t.sidequest.difficulty.hard} (+25 XP)</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {tab === 'discussion' && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="create-disc-title" className="block text-xs font-medium">
                      {t.modals.discussionTitleLabel}
                    </label>
                    <input
                      id="create-disc-title"
                      type="text"
                      value={discTitle}
                      onChange={(e) => setDiscTitle(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-black/10 dark:border-white/15 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="create-disc-prompt" className="block text-xs font-medium">
                      {t.modals.discussionPromptLabel}
                    </label>
                    <textarea
                      id="create-disc-prompt"
                      rows={3}
                      value={discPrompt}
                      onChange={(e) => setDiscPrompt(e.target.value)}
                      className="w-full p-3 rounded-xl border border-black/10 dark:border-white/15 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-sm"
                    />
                  </div>
                  {!isMinor && (
                    <div className="space-y-1.5">
                      <label htmlFor="create-disc-sens" className="block text-xs font-medium">
                        {t.modals.sensitivityLabel}
                      </label>
                      <select
                        id="create-disc-sens"
                        value={discSensitivity}
                        onChange={(e) => setDiscSensitivity(e.target.value as SensitivityLevel)}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-black/10 dark:border-white/15 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-sm"
                      >
                        <option value="standard">{t.modals.sensitivityStandard}</option>
                        <option value="mature_18_plus">{t.modals.sensitivityMature}</option>
                      </select>
                    </div>
                  )}
                </>
              )}

              {errorMsg && (
                <p role="alert" className="text-xs font-medium text-[#C81E4B] dark:text-[#FF7A96]">
                  {errorMsg}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeCreate}
                  className="min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl border border-black/10 dark:border-white/15 text-sm font-medium cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                >
                  {t.modals.cancel}
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                  className="min-h-[44px] min-w-[44px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#7657F6] to-[#6241E8] hover:from-[#6B4AF0] hover:to-[#5635DC] text-white text-sm font-medium cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100 shadow-[0_6px_18px_-6px_rgba(98,65,232,0.5)]"
                >
                  {t.modals.submit}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
