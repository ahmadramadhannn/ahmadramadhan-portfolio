import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Hand,
  Map,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  JOURNEY_CHAPTERS,
  type JourneyChapter,
  type StorySpot,
} from '../data/portfolio';
import {
  JourneyEngine,
  type HotspotScreenPos,
} from '../scene/journeyEngine';
import { sound } from '../utils/audio';

interface JourneyViewProps {
  initialStage?: number;
  onBackHome: () => void;
  onOpenPortfolio: () => void;
  onStageHashChange?: (stage: number) => void;
}

const STORAGE_STAGE = 'ahmad_journey_stage_v3';
const STORAGE_DISCOVERED = 'ahmad_journey_discovered_v1';

function readInitialStage(propStage?: number): number {
  if (
    propStage &&
    Number.isFinite(propStage) &&
    propStage >= 1 &&
    propStage <= JOURNEY_CHAPTERS.length
  ) {
    return propStage;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_STAGE);
    const num = raw ? Number(raw) : 1;
    return Number.isFinite(num) && num >= 1 && num <= JOURNEY_CHAPTERS.length
      ? num
      : 1;
  } catch {
    return 1;
  }
}

function readSavedDiscovered(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_DISCOVERED);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveDiscovered(ids: Set<string>) {
  try {
    window.localStorage.setItem(STORAGE_DISCOVERED, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage errors
  }
}

export function JourneyView({
  initialStage,
  onBackHome,
  onOpenPortfolio,
  onStageHashChange,
}: JourneyViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<JourneyEngine | null>(null);
  const bubbleTimerRef = useRef<number>(0);

  const [currentStage, setCurrentStage] = useState<JourneyChapter>(() => {
    const idx = readInitialStage(initialStage) - 1;
    return JOURNEY_CHAPTERS[idx] ?? JOURNEY_CHAPTERS[0];
  });
  const [speechText, setSpeechText] = useState<string>('');
  const [speechVisible, setSpeechVisible] = useState(false);
  const [activeSpot, setActiveSpot] = useState<StorySpot | null>(null);
  const [beatIndex, setBeatIndex] = useState(0);
  const justOpenedSpotRef = useRef(false);
  const [hotspots, setHotspots] = useState<HotspotScreenPos[]>([]);
  const [discoveredIds, setDiscoveredIds] = useState<string[]>([]);
  const [allDiscoveredIds, setAllDiscoveredIds] = useState<Set<string>>(
    () => new Set(readSavedDiscovered())
  );
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [bubblePos, setBubblePos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [contextLost, setContextLost] = useState(false);
  const initialMountRef = useRef(true);

  const totalSpots = useMemo(
    () => JOURNEY_CHAPTERS.reduce((sum, ch) => sum + ch.storySpots.length, 0),
    []
  );

  const totalDiscoveredCount = useMemo(() => {
    let count = 0;
    for (const ch of JOURNEY_CHAPTERS) {
      for (const spot of ch.storySpots) {
        if (allDiscoveredIds.has(spot.id)) count += 1;
      }
    }
    return count;
  }, [allDiscoveredIds]);

  const showGreeting = (text: string, duration = 5000) => {
    window.clearTimeout(bubbleTimerRef.current);
    setActiveSpot(null);
    setBeatIndex(0);
    setSpeechText(text);
    setSpeechVisible(true);
    bubbleTimerRef.current = window.setTimeout(() => {
      setSpeechVisible(false);
    }, duration);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const savedIds = readSavedDiscovered();

    const engine = new JourneyEngine(
      container,
      currentStage.index,
      {
        onStageChange: (chapter, greeting, found) => {
          setCurrentStage(chapter);
          setDiscoveredIds(found);
          onStageHashChange?.(chapter.index);
          try {
            window.localStorage.setItem(STORAGE_STAGE, String(chapter.index));
          } catch {
            // ignore storage errors
          }
          if (initialMountRef.current) {
            initialMountRef.current = false;
          } else {
            sound.playStageChange();
          }
          showGreeting(greeting, 4600);
        },
        onSpotDiscover: (spot, found, justCompletedStage) => {
          window.clearTimeout(bubbleTimerRef.current);
          justOpenedSpotRef.current = true;
          setDiscoveredIds(found);
          setAllDiscoveredIds((prev) => {
            const next = new Set(prev);
            next.add(spot.id);
            saveDiscovered(next);
            return next;
          });
          setActiveSpot(spot);
          setBeatIndex(0);
          setSpeechText(spot.beats[0] ?? '');
          setSpeechVisible(true);
          if (justCompletedStage) {
            sound.playCelebration();
          } else {
            sound.playSpark(found.length);
          }
        },
        onHotspotsPos: (spots) => {
          setHotspots(spots);
        },
        onSpeech: (text) => {
          if (justOpenedSpotRef.current) {
            justOpenedSpotRef.current = false;
            return;
          }
          showGreeting(text, 5200);
        },
        onHeadScreenPos: (x, y, visible) => {
          setBubblePos({ x, y, visible });
        },
        onWave: () => {
          sound.playWave();
        },
        onJump: () => {
          sound.playJump();
        },
        onWebGLContextLost: () => setContextLost(true),
        onWebGLContextRestored: () => setContextLost(false),
      },
      savedIds
    );

    engineRef.current = engine;

    return () => {
      window.clearTimeout(bubbleTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!initialStage || initialMountRef.current) return;
    if (initialStage !== currentStage.index) {
      engineRef.current?.goToStage(initialStage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialStage]);

  const handleAdvanceBeat = () => {
    if (!activeSpot) {
      setSpeechVisible(false);
      return;
    }
    const next = beatIndex + 1;
    if (next < activeSpot.beats.length) {
      setBeatIndex(next);
      setSpeechText(activeSpot.beats[next]);
      sound.playSpark(next + 1);
      engineRef.current?.triggerBeatPulse(
        next % 2 === 1 ? 'wave' : activeSpot.reaction
      );
    } else {
      sound.playCloseModal();
      setActiveSpot(null);
      setBeatIndex(0);
      setSpeechVisible(false);
    }
  };

  useEffect(() => {
    if (!activeSpot && !chaptersOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        sound.playCloseModal();
        if (chaptersOpen) {
          setChaptersOpen(false);
        } else if (activeSpot) {
          setActiveSpot(null);
          setSpeechVisible(false);
        }
      } else if (event.key === 'Enter' && activeSpot && !chaptersOpen) {
        event.preventDefault();
        handleAdvanceBeat();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.setMuted(next);
    if (!next) {
      sound.playClick();
    }
  };

  const handleSelectStage = (stageNumber: number) => {
    setChaptersOpen(false);
    if (stageNumber === currentStage.index) {
      sound.playClick();
      return;
    }
    engineRef.current?.goToStage(stageNumber);
  };

  const handleReset = () => {
    setChaptersOpen(false);
    if (currentStage.index === 1) {
      sound.playClick();
      return;
    }
    engineRef.current?.goToStage(1);
  };

  const handleClearProgress = () => {
    sound.playClick();
    const empty = new Set<string>();
    setAllDiscoveredIds(empty);
    setDiscoveredIds([]);
    saveDiscovered(empty);
    engineRef.current?.clearDiscovered();
    showGreeting('Fresh start! All memories are glowing again.', 3400);
  };

  const handleBackHome = () => {
    sound.playBack();
    onBackHome();
  };

  const handleOpenPortfolio = () => {
    sound.playNav();
    onOpenPortfolio();
  };

  const hasPrev = currentStage.index > 1;
  const hasNext = currentStage.index < JOURNEY_CHAPTERS.length;
  const progressRatio =
    (currentStage.index - 1) / (JOURNEY_CHAPTERS.length - 1);
  const overallPercent = Math.round((totalDiscoveredCount / totalSpots) * 100);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#f6e2be] select-none">
      {/* Isolated WebGL stage canvas (drag left/right to orbit!) */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D character and diorama — drag to rotate or tap glowing spots"
      />

      {/* Graceful fallback if WebGL context is lost */}
      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#fffbf2] p-6 text-center">
          <div className="max-w-md rounded-2xl border border-[#eadbc0] bg-white p-8 shadow-lg">
            <h2 className="font-display text-2xl font-semibold text-[#2a1f18] mb-2">
              3D view paused
            </h2>
            <p className="text-sm text-[#6b5748] mb-6">
              Your browser temporarily paused graphics rendering. You can jump
              to Info &amp; Projects or return to the welcome screen.
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={handleOpenPortfolio}
                className="rounded-lg bg-[#e68a00] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
              >
                Info &amp; Projects
              </button>
              <button
                type="button"
                onClick={handleBackHome}
                className="rounded-lg border border-[#d9c39b] px-4 py-2 text-sm font-semibold text-[#2a1f18] cursor-pointer"
              >
                Back to menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive floating pins anchored directly to real 3D props inside the scene */}
      {!contextLost &&
        !chaptersOpen &&
        hotspots.map((spot) =>
          spot.visible ? (
            <button
              key={spot.id}
              type="button"
              onClick={() => engineRef.current?.triggerSpot(spot.id)}
              style={{
                left: `${Math.min(
                  Math.max(spot.x, 60),
                  (typeof window !== 'undefined' ? window.innerWidth : 1200) - 60
                )}px`,
                top: `${Math.min(
                  Math.max(spot.y, 76),
                  (typeof window !== 'undefined' ? window.innerHeight : 800) - 96
                )}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className={`absolute z-10 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] sm:text-xs font-semibold shadow-[0_6px_18px_rgba(35,24,15,0.2)] transition-transform duration-150 hover:scale-110 active:scale-95 cursor-pointer whitespace-nowrap ${
                spot.discovered
                  ? 'bg-[#0f8b7c] text-white ring-2 ring-white/90'
                  : 'bg-[#fffbf2] text-[#2a1f18] ring-2 ring-[#f59e0b] hover:bg-[#fef3d6]'
              }`}
            >
              {spot.discovered ? (
                <Check className="h-3 w-3 shrink-0" strokeWidth={3} />
              ) : (
                <Sparkles className="h-3 w-3 shrink-0 text-[#e68a00]" />
              )}
              <span>{spot.label}</span>
            </button>
          ) : null
        )}

      {/* Friendly interactive speech bubble floating cleanly above the character's head */}
      {!chaptersOpen && speechVisible && bubblePos.visible && speechText && (
        <div
          className={`${
            activeSpot ? 'pointer-events-auto' : 'pointer-events-none'
          } absolute z-20 transition-opacity duration-200`}
          style={{
            left: `${Math.min(
              Math.max(bubblePos.x, 165),
              (typeof window !== 'undefined' ? window.innerWidth : 1000) - 165
            )}px`,
            top: `${Math.max(bubblePos.y - 28, 92)}px`,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="relative w-[min(320px,calc(100vw-2rem))] rounded-2xl border border-[#e3d2b0] bg-[#fffbf2]/98 px-4 py-3 text-left text-xs sm:text-sm leading-relaxed text-[#2a1f18] shadow-[0_12px_32px_rgba(35,24,15,0.22)] animate-fade-up">
            {activeSpot && (
              <p className="text-[11px] font-semibold text-[#c26d00] mb-1 tabular-nums">
                {activeSpot.label} · {beatIndex + 1}/{activeSpot.beats.length}
              </p>
            )}
            <p className={activeSpot ? 'font-normal' : 'text-center font-medium'}>
              {speechText}
            </p>
            {activeSpot && (
              <div className="mt-2.5 flex items-center justify-between border-t border-[#eadbc0] pt-2">
                <div className="flex items-center gap-1">
                  {activeSpot.beats.map((_, i) => (
                    <span
                      key={i}
                      aria-hidden="true"
                      className={`h-1.5 rounded-full transition-all ${
                        i === beatIndex
                          ? 'w-4 bg-[#e68a00]'
                          : i < beatIndex
                            ? 'w-1.5 bg-[#0f8b7c]'
                            : 'w-1.5 bg-[#d9c39b]'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  {activeSpot.liveUrl && (
                    <a
                      href={activeSpot.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => sound.playChapterUnlock()}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0f8b7c] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0c7467] transition-colors whitespace-nowrap"
                    >
                      {activeSpot.liveLabel ?? 'Live'}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {activeSpot.externalUrl && (
                    <a
                      href={activeSpot.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => sound.playClick()}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#d9c39b] bg-white px-2.5 py-1 text-xs font-semibold text-[#2a1f18] hover:bg-[#fef3d6] transition-colors whitespace-nowrap"
                    >
                      {activeSpot.externalLabel ?? 'Open'}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleAdvanceBeat}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#e68a00] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#cf7b00] transition-colors cursor-pointer"
                  >
                    {beatIndex + 1 < activeSpot.beats.length ? (
                      <>
                        Next
                        <ChevronRight className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        Done
                        <Check className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
            <span
              aria-hidden="true"
              className="absolute left-1/2 -bottom-1.5 h-3 w-3 -translate-x-1/2 rotate-45 border-r border-b border-[#e3d2b0] bg-[#fffbf2]"
            />
          </div>
        </div>
      )}

      {/* Clean Minimal Top Bar with Quick-Jump Chapters Button */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 p-3 sm:p-5">
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-[#e3d2b0] bg-[#fffbf2]/94 px-2 py-1.5 shadow-sm min-w-0">
          <button
            type="button"
            onClick={handleBackHome}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs sm:text-sm font-semibold text-[#2a1f18] hover:bg-[#fff2d4] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Menu</span>
          </button>
          <span aria-hidden="true" className="h-4 w-px bg-[#e3d2b0] shrink-0" />
          <button
            type="button"
            onClick={() => {
              sound.playOpenModal();
              setChaptersOpen(true);
            }}
            aria-expanded={chaptersOpen}
            aria-label="Open chapters quick jump menu"
            className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs sm:text-sm leading-tight whitespace-nowrap hover:bg-[#fff2d4] transition-colors cursor-pointer tabular-nums min-w-0"
          >
            <Map className="h-3.5 w-3.5 text-[#c26d00] shrink-0" />
            <span className="font-semibold text-[#c26d00]">
              0{currentStage.index}/0{JOURNEY_CHAPTERS.length}
            </span>
            <span className="font-semibold text-[#2a1f18] truncate">
              {currentStage.stageLabel}
            </span>
            <span className="hidden md:inline text-[#6b5748]">
              · {currentStage.activityLabel}
            </span>
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-[#e3d2b0] bg-[#fffbf2]/94 px-2 py-1.5 shadow-sm shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playOpenModal();
              setChaptersOpen(true);
            }}
            title="View saved memory progress across all chapters"
            className="px-2 py-1 rounded-lg text-xs font-semibold text-[#5e4a3b] hover:bg-[#fff2d4] transition-colors tabular-nums whitespace-nowrap cursor-pointer"
          >
            <span className="text-[#c26d00]">{discoveredIds.length}</span>/
            {currentStage.storySpots.length}
            <span className="hidden sm:inline"> found</span>
          </button>
          <span aria-hidden="true" className="h-4 w-px bg-[#e3d2b0]" />
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Unmute sound' : 'Mute sound'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5e4a3b] hover:bg-[#fff2d4] hover:text-[#2a1f18] transition-colors cursor-pointer"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Restart from childhood"
            title="Restart from childhood"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5e4a3b] hover:bg-[#fff2d4] hover:text-[#2a1f18] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Slim Vertical Top-to-Bottom Stage Rail (sm+ screens, with teal dots for completed chapters!) */}
      <div
        aria-label="Stage timeline"
        className="pointer-events-auto absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-20 hidden sm:flex flex-col items-center"
      >
        <div className="relative flex flex-col items-center justify-between h-56 w-6">
          <div className="absolute top-1.5 bottom-1.5 left-1/2 -translate-x-1/2 w-[2px] rounded-full bg-[#2a1f18]/22" />
          <div
            className="absolute top-1.5 left-1/2 -translate-x-1/2 w-[2px] rounded-full bg-[#e68a00] transition-all duration-300"
            style={{ height: `${Math.round(progressRatio * 94)}%` }}
          />
          {JOURNEY_CHAPTERS.map((chapter) => {
            const isCurrent = currentStage.index === chapter.index;
            const foundInChapter = chapter.storySpots.filter((s) =>
              allDiscoveredIds.has(s.id)
            ).length;
            const isCompleted =
              chapter.storySpots.length > 0 &&
              foundInChapter === chapter.storySpots.length;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => handleSelectStage(chapter.index)}
                aria-label={`Stage ${chapter.index}: ${chapter.stageLabel} (${foundInChapter}/${chapter.storySpots.length} found)`}
                className="group relative z-10 flex items-center justify-center h-5 w-5 cursor-pointer"
              >
                <span
                  className={`block rounded-full transition-all duration-200 ${
                    isCurrent
                      ? 'h-3.5 w-3.5 bg-[#e68a00] ring-2 ring-white shadow'
                      : isCompleted
                        ? 'h-2.5 w-2.5 bg-[#0f8b7c] ring-2 ring-white/90 group-hover:scale-125'
                        : 'h-2.5 w-2.5 bg-white/92 ring-1 ring-[#2a1f18]/30 group-hover:scale-125 group-hover:bg-[#f5b700]'
                  }`}
                />
                <span className="pointer-events-none absolute right-6 rounded-md bg-[#2a1f18]/90 px-2 py-0.5 text-[11px] font-medium text-white whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100 tabular-nums">
                  {chapter.stageLabel} · {foundInChapter}/{chapter.storySpots.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick-Jump Chapters & Saved Memory Progress Modal (works on mobile & desktop!) */}
      {chaptersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="chapters-modal-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#23180f]/55 p-4 sm:p-6"
          onClick={() => {
            sound.playCloseModal();
            setChaptersOpen(false);
          }}
        >
          <div
            className="relative w-full max-w-lg max-h-[86vh] flex flex-col overflow-hidden rounded-2xl border border-[#e3d2b0] bg-[#fffbf2] shadow-2xl animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#eadbc0] px-6 py-5">
              <div>
                <h2
                  id="chapters-modal-title"
                  className="font-display text-2xl font-semibold tracking-tight text-[#2a1f18]"
                >
                  Chapters &amp; progress
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#6b5748] tabular-nums">
                  {totalDiscoveredCount} of {totalSpots} memories discovered ({overallPercent}%)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playCloseModal();
                  setChaptersOpen(false);
                }}
                aria-label="Close chapters menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#eadbc0] bg-white text-[#2a1f18] hover:bg-[#fff2d4] transition-colors cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="px-6 pt-3 pb-1">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#eadbc0]">
                <div
                  className="h-full rounded-full bg-[#0f8b7c] transition-all duration-300"
                  style={{ width: `${overallPercent}%` }}
                />
              </div>
            </div>

            <div className="overflow-y-auto px-4 py-3 space-y-1.5">
              {JOURNEY_CHAPTERS.map((chapter) => {
                const isCurrent = currentStage.index === chapter.index;
                const foundInChapter = chapter.storySpots.filter((s) =>
                  allDiscoveredIds.has(s.id)
                ).length;
                const isCompleted =
                  chapter.storySpots.length > 0 &&
                  foundInChapter === chapter.storySpots.length;

                return (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => handleSelectStage(chapter.index)}
                    className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-[#e68a00] bg-[#fef3d6]'
                        : 'border-[#eadbc0] bg-white hover:bg-[#fff7e6]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-semibold shrink-0 tabular-nums ${
                          isCompleted
                            ? 'bg-[#0f8b7c] text-white'
                            : isCurrent
                              ? 'bg-[#e68a00] text-white'
                              : 'bg-[#fff5e1] text-[#6b5748]'
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="h-4 w-4" strokeWidth={2.75} />
                        ) : (
                          `0${chapter.index}`
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#2a1f18] truncate">
                          {chapter.stageLabel}
                        </p>
                        <p className="text-xs text-[#6b5748] truncate">
                          {chapter.activityLabel}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                        isCompleted ? 'text-[#0f8b7c]' : 'text-[#6b5748]'
                      }`}
                    >
                      {foundInChapter}/{chapter.storySpots.length}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#eadbc0] px-6 py-3.5 text-xs">
              <button
                type="button"
                onClick={handleOpenPortfolio}
                className="inline-flex items-center gap-1.5 font-semibold text-[#2a1f18] hover:text-[#e68a00] transition-colors cursor-pointer"
              >
                Open Info &amp; Projects
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              {totalDiscoveredCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearProgress}
                  className="font-semibold text-[#6b5748] hover:text-[#d95236] transition-colors cursor-pointer"
                >
                  Clear saved progress
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Single Clean Bottom Interaction Bar — Play with the character + step stages! */}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 sm:bottom-5 z-20 flex justify-center px-3">
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 rounded-2xl border border-[#e3d2b0] bg-[#fffbf2]/95 p-1.5 shadow-[0_12px_30px_rgba(35,24,15,0.18)]">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => handleSelectStage(currentStage.index - 1)}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-semibold text-[#2a1f18] hover:bg-[#fff2d4] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          <span aria-hidden="true" className="h-5 w-px bg-[#e3d2b0]" />

          <button
            type="button"
            onClick={() => engineRef.current?.triggerWave()}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-[#2a1f18] hover:bg-[#fff2d4] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Hand className="h-4 w-4 text-[#e68a00]" />
            Wave
          </button>

          <button
            type="button"
            onClick={() => engineRef.current?.triggerJump()}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-[#2a1f18] hover:bg-[#fff2d4] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4 text-[#e68a00]" />
            Jump
          </button>

          <span aria-hidden="true" className="h-5 w-px bg-[#e3d2b0]" />

          {hasNext ? (
            <button
              type="button"
              onClick={() => handleSelectStage(currentStage.index + 1)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#e68a00] px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#cf7b00] transition-colors cursor-pointer whitespace-nowrap"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenPortfolio}
              className="inline-flex items-center gap-1 rounded-xl bg-[#2a1f18] px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#3f3025] transition-colors cursor-pointer whitespace-nowrap"
            >
              Projects
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
