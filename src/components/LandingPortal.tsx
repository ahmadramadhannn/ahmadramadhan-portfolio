import { useState } from 'react';
import { ArrowRight, BookOpen, Compass, Volume2, VolumeX } from 'lucide-react';
import { LANDING_BG_URL, PROFILE } from '../data/portfolio';
import { sound } from '../utils/audio';

interface LandingPortalProps {
  onSelectPortfolio: () => void;
  onSelectJourney: () => void;
}

export function LandingPortal({
  onSelectPortfolio,
  onSelectJourney,
}: LandingPortalProps) {
  const [imgError, setImgError] = useState(false);
  const [muted, setMuted] = useState(() => sound.isMuted());

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.setMuted(next);
    if (!next) {
      sound.playClick();
    }
  };

  return (
    <main className="relative min-h-[100dvh] w-full overflow-hidden flex items-center justify-center bg-[#f6e8c8]">
      <button
        type="button"
        onClick={handleToggleMute}
        aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
        title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
        className="absolute right-5 top-5 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#fffbf2]/88 text-[#2a1f18] shadow-md hover:bg-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
      >
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>
      {/* Sunlit meadow panoramic backdrop */}
      {!imgError ? (
        <img
          src={LANDING_BG_URL}
          alt="Warm golden-hour rolling hills and winding sunlit path"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 h-full w-full object-cover object-center select-none"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#bae6fd] via-[#fde68a] to-[#86efac]"
        />
      )}

      {/* Measured warm contrast scrim so text stays effortlessly readable */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#23180f]/45 via-[#2a1f18]/35 to-[#23180f]/60"
      />

      {/* Centered welcome invitation: Name + 2 clear options */}
      <div className="relative z-10 w-full max-w-4xl mx-auto px-6 py-12 sm:py-16 flex flex-col items-center text-center">
        <p className="text-sm sm:text-base font-medium tracking-wide text-[#fff7e6] mb-3 animate-fade-up">
          Welcome to the world of
        </p>

        <h1
          className="font-display font-semibold text-white tracking-tight leading-[1.05] mb-5 animate-fade-up"
          style={{
            fontSize: 'clamp(2.75rem, 6.5vw, 5.25rem)',
            textShadow: '0 4px 28px rgba(35, 24, 15, 0.35)',
          }}
        >
          {PROFILE.name}
        </h1>

        <p
          className="max-w-xl text-base sm:text-lg leading-relaxed text-[#fff8eb] mb-10 sm:mb-12 animate-fade-up"
          style={{
            animationDelay: '70ms',
            textShadow: '0 2px 14px rgba(35, 24, 15, 0.4)',
          }}
        >
          {PROFILE.greeting} Pick how you would like to explore today.
        </p>

        {/* Exactly 2 primary joyful choices */}
        <div
          className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 animate-fade-up"
          style={{ animationDelay: '140ms' }}
        >
          {/* Option 1: Info & Projects */}
          <button
            type="button"
            onClick={() => {
              sound.playNav();
              onSelectPortfolio();
            }}
            className="group relative flex flex-col items-start text-left rounded-2xl bg-[#fffbf2]/95 hover:bg-white text-[#2a1f18] p-6 sm:p-7 shadow-[0_18px_45px_rgba(35,24,15,0.22)] transition-all duration-200 hover:-translate-y-1 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#f59e0b] cursor-pointer"
          >
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#fef0c7] text-[#c26d00]">
              <BookOpen className="h-5 w-5" strokeWidth={2} />
            </div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#2a1f18] mb-2">
              Info &amp; Projects
            </h2>
            <p className="text-sm leading-relaxed text-[#6b5748] mb-5">
              Read my story, skills, and explore the web and creative projects I
              am working on.
            </p>
            <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-[#c26d00] whitespace-nowrap">
              Open portfolio
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </span>
          </button>

          {/* Option 2: Interactive Semi-3D Journey */}
          <button
            type="button"
            onClick={() => {
              sound.playChapterUnlock();
              onSelectJourney();
            }}
            className="group relative flex flex-col items-start text-left rounded-2xl bg-[#e68a00] hover:bg-[#d97d00] text-white p-6 sm:p-7 shadow-[0_18px_45px_rgba(35,24,15,0.28)] transition-all duration-200 hover:-translate-y-1 focus:outline-none focus-visible:ring-4 focus-visible:ring-white cursor-pointer"
          >
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 text-white">
              <Compass className="h-5 w-5" strokeWidth={2} />
            </div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-white mb-2">
              My 3D Journey
            </h2>
            <p className="text-sm leading-relaxed text-[#fff8e8] mb-5">
              Play through my journey from childhood curiosity to right now in a
              sunlit interactive world.
            </p>
            <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-white whitespace-nowrap">
              Start adventure
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </span>
          </button>
        </div>
      </div>
    </main>
  );
}
