import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AdminView } from './components/admin/AdminView';
import { WelcomeAuthScreen } from './components/auth/WelcomeAuthScreen';
import { LeftStudioSidebar } from './components/layout/LeftStudioSidebar';
import { RightContextRail } from './components/layout/RightContextRail';
import { TopNav } from './components/layout/TopNav';
import { CreateModal } from './components/modals/CreateModal';
import { ReportModal } from './components/modals/ReportModal';
import { DiscoverView } from './components/pillars/DiscoverView';
import { MessagesView } from './components/pillars/MessagesView';
import { SidequestView } from './components/pillars/SidequestView';
import { UnfilteredView } from './components/pillars/UnfilteredView';
import { VibeFeedView } from './components/pillars/VibeFeedView';
import { ProfileView } from './components/profile/ProfileView';
import { OfflineBanner } from './components/pwa/OfflineBanner';
import { PWAInstallPrompt } from './components/pwa/PWAInstallPrompt';
import { AnimatedPillarView, SPRING_SNAPPY } from './components/ui/MotionPrimitives';
import { useVibe, VibeProvider } from './context/VibeContext';

function AppShell() {
  const { activePillar, authStatus, toastMessage } = useVibe();

  if (authStatus === 'welcome') {
    return (
      <MotionConfig reducedMotion="user">
        <WelcomeAuthScreen />
        <OfflineBanner />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate min-h-screen bg-[#F6F6FB] text-[#17152B] dark:bg-[#0D0C1D] dark:text-[#F4F4FA] pb-10 transition-colors duration-200 overflow-x-clip">
        {/* Ambient Glows inspired by the 3 luminous VIBE spheres */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          <motion.div
            animate={{ x: [0, 28, -12, 0], y: [0, 20, -10, 0], scale: [1, 1.06, 0.97, 1] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-32 -left-28 w-[440px] h-[440px] md:w-[560px] md:h-[560px] rounded-full bg-[#7657F6] blur-[90px] opacity-[0.14] dark:opacity-[0.18] will-change-transform"
          />
          <motion.div
            animate={{ x: [0, -24, 14, 0], y: [0, 26, -14, 0], scale: [1, 0.96, 1.05, 1] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-[16%] -right-28 w-[400px] h-[400px] md:w-[520px] md:h-[520px] rounded-full bg-[#20C9B5] blur-[90px] opacity-[0.14] dark:opacity-[0.16] will-change-transform"
          />
          <motion.div
            animate={{ x: [0, 22, -18, 0], y: [0, -24, 12, 0], scale: [1, 1.05, 0.96, 1] }}
            transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -bottom-36 left-[18%] w-[420px] h-[420px] md:w-[540px] md:h-[540px] rounded-full bg-[#FF3E8A] blur-[90px] opacity-[0.12] dark:opacity-[0.15] will-change-transform"
          />
        </div>

        <TopNav />

        <main className="relative z-10 max-w-[1440px] mx-auto px-4 md:px-6 pt-5">
          <div className="grid grid-cols-1 lg:grid-cols-[68px_minmax(0,1fr)] xl:grid-cols-[68px_minmax(0,1fr)_300px] gap-5 items-start">
            <LeftStudioSidebar />

            <div className="min-w-0">
              <PWAInstallPrompt />
              {activePillar === 'sidequest' && (
                <AnimatedPillarView key="sidequest">
                  <SidequestView />
                </AnimatedPillarView>
              )}
              {activePillar === 'vibe' && (
                <AnimatedPillarView key="vibe">
                  <VibeFeedView />
                </AnimatedPillarView>
              )}
              {activePillar === 'discover' && (
                <AnimatedPillarView key="discover">
                  <DiscoverView />
                </AnimatedPillarView>
              )}
              {activePillar === 'messages' && (
                <AnimatedPillarView key="messages">
                  <MessagesView />
                </AnimatedPillarView>
              )}
              {activePillar === 'unfiltered' && (
                <AnimatedPillarView key="unfiltered">
                  <UnfilteredView />
                </AnimatedPillarView>
              )}
              {activePillar === 'profile' && (
                <AnimatedPillarView key="profile">
                  <ProfileView />
                </AnimatedPillarView>
              )}
              {activePillar === 'admin' && (
                <AnimatedPillarView key="admin">
                  <AdminView />
                </AnimatedPillarView>
              )}
            </div>

            <div className="hidden xl:block sticky top-20">
              <RightContextRail />
            </div>
          </div>
        </main>

        <CreateModal />
        <ReportModal />

        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={
            toastMessage
              ? 'fixed bottom-6 right-4 md:right-6 z-50 pointer-events-none'
              : 'sr-only'
          }
        >
          <AnimatePresence>
            {toastMessage && (
              <motion.div
                key={toastMessage}
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.96 }}
                transition={SPRING_SNAPPY}
                className="rounded-xl bg-[#17152B] dark:bg-white text-white dark:text-[#17152B] px-4 py-3 text-xs font-medium shadow-xl border border-white/10"
              >
                {toastMessage}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <OfflineBanner />
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <VibeProvider>
      <AppShell />
    </VibeProvider>
  );
}
