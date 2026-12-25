import { useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Compass,
  Copy,
  Layers,
  Mail,
  Menu,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ABOUT_IMAGE_URL,
  EDUCATION_HISTORY,
  matchesProjectCategory,
  PROFILE,
  PROJECT_FILTERS,
  PROJECTS,
  SKILL_GROUPS,
  type ProjectCategory,
  type ProjectItem,
} from '../data/portfolio';
import { sound } from '../utils/audio';
import {
  ConfettiCanvas,
  type ConfettiCanvasHandle,
} from './ConfettiCanvas';
import { ContactModal } from './ContactModal';

interface PortfolioViewProps {
  initialSection?: string;
  initialProjectId?: string;
  onBackHome: () => void;
  onStartJourney: () => void;
  onProjectHashChange?: (projectId: string | null) => void;
}

const ACCENT_STYLES: Record<
  ProjectItem['accentTheme'],
  { bg: string; fg: string; pattern: string }
> = {
  amber: {
    bg: 'bg-[#fef3d6]',
    fg: 'text-[#a35a00]',
    pattern: 'from-[#fde29b] via-[#fef5de] to-[#fff9ec]',
  },
  teal: {
    bg: 'bg-[#e3f5f1]',
    fg: 'text-[#0b6c60]',
    pattern: 'from-[#bfeae1] via-[#e6f7f3] to-[#f3fbf9]',
  },
  coral: {
    bg: 'bg-[#fde9e4]',
    fg: 'text-[#b23f27]',
    pattern: 'from-[#facbc0] via-[#feeae5] to-[#fff5f2]',
  },
  sage: {
    bg: 'bg-[#eaf2e3]',
    fg: 'text-[#3c6223]',
    pattern: 'from-[#cfe3be] via-[#ebf3e4] to-[#f6faf2]',
  },
};

export function PortfolioView({
  initialSection,
  initialProjectId,
  onBackHome,
  onStartJourney,
  onProjectHashChange,
}: PortfolioViewProps) {
  const [activeFilter, setActiveFilter] = useState<ProjectCategory>('all');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(() => {
    if (!initialProjectId) return null;
    return PROJECTS.find((p) => p.id === initialProjectId) ?? null;
  });
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [muted, setMuted] = useState(() => sound.isMuted());
  const viewedProjectsRef = useRef<Set<string>>(new Set());
  const confettiRef = useRef<ConfettiCanvasHandle | null>(null);

  const filteredProjects = PROJECTS.filter((project) =>
    matchesProjectCategory(project, activeFilter)
  );

  useEffect(() => {
    if (!initialProjectId) return;
    const match = PROJECTS.find((p) => p.id === initialProjectId);
    if (match) {
      setActiveProject(match);
    }
  }, [initialProjectId]);

  useEffect(() => {
    if (!initialSection) return;
    const timer = window.setTimeout(() => {
      const target = document.getElementById(initialSection);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [initialSection]);

  useEffect(() => {
    if (!activeProject) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        sound.playCloseModal();
        setActiveProject(null);
        onProjectHashChange?.(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProject, onProjectHashChange]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.setMuted(next);
    if (!next) {
      sound.playClick();
    }
  };

  const handleSelectFilter = (category: ProjectCategory) => {
    if (category !== activeFilter) {
      sound.playSelect();
    } else {
      sound.playClick();
    }
    setActiveFilter(category);
  };

  const getClickOrigin = (event?: MouseEvent<HTMLElement>) => {
    if (!event) return { x: undefined, y: undefined };
    if (event.clientX === 0 && event.clientY === 0) {
      const rect = event.currentTarget.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
    return { x: event.clientX, y: event.clientY };
  };

  const handleOpenProject = (
    project: ProjectItem,
    event?: MouseEvent<HTMLElement>
  ) => {
    setActiveProject(project);
    onProjectHashChange?.(project.id);
    const { x, y } = getClickOrigin(event);
    const seen = viewedProjectsRef.current;
    const isNew = !seen.has(project.id);
    seen.add(project.id);
    const hitMilestone =
      isNew && (seen.size === PROJECTS.length || (seen.size > 0 && seen.size % 5 === 0));

    if (hitMilestone) {
      sound.playMilestone();
      confettiRef.current?.burst({ x, y, kind: 'milestone', accent: project.accentTheme });
    } else {
      sound.playOpenModal();
      confettiRef.current?.burst({ x, y, kind: 'project', accent: project.accentTheme });
    }
  };

  const handleCloseProject = () => {
    sound.playCloseModal();
    setActiveProject(null);
    onProjectHashChange?.(null);
  };

  const handleEnterJourney = () => {
    sound.playChapterUnlock();
    onStartJourney();
  };

  const handleGoHome = () => {
    sound.playBack();
    onBackHome();
  };

  const handleCopyEmail = async (event?: MouseEvent<HTMLButtonElement>) => {
    sound.playCopy();
    const { x, y } = getClickOrigin(event);
    confettiRef.current?.burst({ x, y, kind: 'copy' });
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    }
  };

  const handleImageError = (id: string) => {
    setBrokenImages((prev) => ({ ...prev, [id]: true }));
  };

  const handleProjectAction = (project: ProjectItem) => {
    if (project.id === 'journey-island') {
      setActiveProject(null);
      sound.playChapterUnlock();
      onStartJourney();
    } else {
      sound.playCloseModal();
      setActiveProject(null);
    }
  };

  return (
    <div className="min-h-screen bg-sun-canvas text-sun-ink">
      <ConfettiCanvas ref={confettiRef} />
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-sun-border bg-sun-canvas/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={handleGoHome}
            className="font-display text-xl font-semibold tracking-tight text-sun-ink hover:text-sun-amber transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {PROFILE.name}
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-sun-muted"
          >
            {[
              { id: 'about', label: 'About' },
              { id: 'education', label: 'Education' },
              { id: 'projects', label: 'Projects' },
              { id: 'note', label: 'Note' },
              { id: 'skills', label: 'Skills' },
              { id: 'contact', label: 'Contact' },
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => sound.playNav()}
                className="hover:text-sun-ink transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Sound toggle + primary action + mobile menu toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-sun-border bg-white text-sun-muted hover:text-sun-ink hover:bg-sun-surface transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleEnterJourney}
              className="inline-flex items-center gap-2 rounded-lg bg-sun-amber px-3.5 sm:px-4 py-2 text-sm font-semibold text-white hover:bg-[#cf7b00] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-ink"
            >
              <Compass className="h-4 w-4" />
              <span className="hidden sm:inline">3D Journey</span>
              <span className="sm:hidden">3D</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setMobileMenuOpen((prev) => !prev);
              }}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-portfolio-nav"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open navigation menu'}
              className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-sun-border bg-white text-sun-ink hover:bg-sun-surface transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-portfolio-nav"
            aria-label="Mobile navigation"
            className="md:hidden border-t border-sun-border bg-sun-canvas px-6 py-4"
          >
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'about', label: 'About' },
                { id: 'education', label: 'Education' },
                { id: 'projects', label: 'Projects' },
                { id: 'note', label: 'Note' },
                { id: 'skills', label: 'Skills' },
                { id: 'contact', label: 'Contact' },
              ].map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => {
                    sound.playNav();
                    setMobileMenuOpen(false);
                  }}
                  className="rounded-lg border border-sun-border bg-white px-3.5 py-2.5 text-sm font-semibold text-sun-ink hover:bg-sun-surface transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-6">
        {/* Split-Screen Hero / About */}
        <section
          id="about"
          className="pt-12 pb-10 sm:pt-16 sm:pb-14 scroll-mt-24"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm text-sun-muted mb-4">
                {PROFILE.location}
                <span aria-hidden="true" className="mx-2">
                  ·
                </span>
                Born {PROFILE.birthDate}
              </p>

              <h1
                className="font-display font-semibold tracking-tight text-sun-ink leading-[1.08] mb-6"
                style={{ fontSize: 'clamp(2.35rem, 4.4vw, 3.85rem)' }}
              >
                Always curious about how things work — and how tech helps people.
              </h1>

              <div className="space-y-4 text-base leading-[1.68] text-sun-muted max-w-[62ch] mb-8">
                {PROFILE.aboutParagraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="#projects"
                  onClick={() => sound.playNav()}
                  className="inline-flex items-center gap-2 rounded-lg bg-sun-ink px-5 py-2.5 text-sm font-semibold text-sun-canvas hover:bg-[#3e2f25] transition-colors whitespace-nowrap"
                >
                  Browse projects
                  <ArrowRight className="h-4 w-4" />
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-2 rounded-lg border border-sun-border-strong bg-white px-5 py-2.5 text-sm font-semibold text-sun-ink hover:bg-sun-surface transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="h-4 w-4 text-sun-teal" />
                      Email copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-sun-muted" />
                      Copy email
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="h-full min-h-[280px] overflow-hidden rounded-2xl border border-sun-border bg-sun-surface">
                {!brokenImages['about'] ? (
                  <img
                    src={ABOUT_IMAGE_URL}
                    alt="Warm sunlit desk with open sketchbook, brass pen, laptop, and small plant"
                    referrerPolicy="no-referrer"
                    decoding="async"
                    onError={() => handleImageError('about')}
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#fde68a] to-[#fef3c7] p-8 text-center">
                    <Sparkles className="h-8 w-8 text-sun-amber mb-3" />
                    <p className="font-display text-xl text-sun-ink">
                      {PROFILE.name}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-column Highlights Row placed full-width below the hero split */}
          <div className="mt-10 sm:mt-12 grid grid-cols-2 lg:grid-cols-4 gap-6 border-t border-b border-sun-border py-6">
            {PROFILE.highlights.map((item) => (
              <div key={item.label}>
                <p className="text-xs text-sun-muted mb-1">{item.label}</p>
                <p className="font-display text-xl font-semibold text-sun-ink tabular-nums">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Education Timeline */}
        <section
          id="education"
          className="py-12 sm:py-16 scroll-mt-20"
        >
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-sun-ink mb-2">
              Education &amp; student journey
            </h2>
            <p className="text-base text-sun-muted leading-relaxed">
              I have enjoyed every stage of being a student — because for me,
              there is no finish line for learning, not even close.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 border-t border-sun-border pt-8">
            {EDUCATION_HISTORY.map((item) => (
              <div key={item.id} className="flex flex-col">
                <p className="font-mono text-xs text-sun-amber mb-2 tabular-nums">
                  {item.order}. · {item.level}
                </p>
                <h3 className="font-display text-xl font-semibold leading-snug text-sun-ink mb-2">
                  {item.school}
                </h3>
                <p className="text-sm leading-relaxed text-sun-muted">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Simple Projects List */}
        <section id="projects" className="border-t border-sun-border py-12 sm:py-16 scroll-mt-20">
          <div className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-sun-ink mb-2">
                Projects
              </h2>
              <p className="text-base text-sun-muted">
                A simple list of what I have built so far — growing as I keep learning.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter projects by category"
              className="flex flex-wrap items-center gap-1 border-b border-sun-border sm:border-b-0 shrink-0"
            >
              {PROJECT_FILTERS.map((filter) => {
                const isActive = activeFilter === filter.id;
                const count = PROJECTS.filter((project) =>
                  matchesProjectCategory(project, filter.id)
                ).length;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectFilter(filter.id)}
                    className={`relative px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-amber rounded-t-md ${
                      isActive
                        ? 'text-sun-ink'
                        : 'text-sun-muted hover:text-sun-ink'
                    }`}
                  >
                    <span>{filter.label}</span>
                    <span
                      className={`ml-1.5 font-mono text-xs tabular-nums ${
                        isActive ? 'text-sun-amber' : 'text-sun-muted/70'
                      }`}
                    >
                      {count}
                    </span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-sun-amber"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            role="tabpanel"
            aria-live="polite"
            className="divide-y divide-sun-border border-t border-b border-sun-border"
          >
            {filteredProjects.length > 0 ? (
              filteredProjects.map((project, index) => {
                const accent = ACCENT_STYLES[project.accentTheme];
                const number = String(index + 1).padStart(2, '0');
                return (
                  <article
                    key={project.id}
                    className="group flex flex-col sm:flex-row sm:items-center gap-5 py-6 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={(event) => handleOpenProject(project, event)}
                      className="flex flex-1 flex-col sm:flex-row sm:items-center gap-5 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-amber rounded-xl"
                    >
                      <div
                        className={`h-24 w-full sm:h-20 sm:w-32 shrink-0 overflow-hidden rounded-xl border border-sun-border bg-gradient-to-br ${accent.pattern}`}
                      >
                        {project.imageUrl && !brokenImages[project.id] ? (
                          <img
                            src={project.imageUrl}
                            alt={project.title}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            decoding="async"
                            onError={() => handleImageError(project.id)}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Layers className={`h-5 w-5 ${accent.fg}`} />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-sun-muted mb-1 tabular-nums">
                          {number}
                          <span aria-hidden="true" className="mx-2">·</span>
                          {project.categoryLabel}
                          <span aria-hidden="true" className="mx-2">·</span>
                          {project.year}
                        </p>
                        <h3 className="font-display text-2xl font-semibold tracking-tight text-sun-ink group-hover:text-sun-amber transition-colors">
                          {project.title}
                        </h3>
                        <p className="mt-1 text-sm text-sun-muted leading-relaxed">
                          {project.summary}
                        </p>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0 sm:pl-4">
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(event) => {
                            sound.playChapterUnlock();
                            const { x, y } = getClickOrigin(event);
                            confettiRef.current?.burst({
                              x,
                              y,
                              kind: 'milestone',
                              accent: project.accentTheme,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-sun-teal px-4 py-2 text-sm font-semibold text-white hover:bg-[#0c7467] transition-colors whitespace-nowrap"
                        >
                          {project.liveLabel ?? 'Live View'}
                          <ArrowUpRight className="h-4 w-4" />
                        </a>
                      )}
                      {project.repoUrl ? (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(event) => {
                            sound.playClick();
                            const { x, y } = getClickOrigin(event);
                            confettiRef.current?.burst({
                              x,
                              y,
                              kind: 'project',
                              accent: project.accentTheme,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-sun-border-strong bg-white px-4 py-2 text-sm font-semibold text-sun-ink hover:bg-sun-surface transition-colors whitespace-nowrap"
                        >
                          GitHub
                          <ArrowUpRight className="h-4 w-4" />
                        </a>
                      ) : project.id === 'journey-island' ? (
                        <button
                          type="button"
                          onClick={handleEnterJourney}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-sun-border-strong bg-white px-4 py-2 text-sm font-semibold text-sun-ink hover:bg-sun-surface transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Open 3D
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="py-10 text-center">
                <p className="text-sm text-sun-muted mb-3">
                  No projects in this category yet.
                </p>
                <button
                  type="button"
                  onClick={() => handleSelectFilter('all')}
                  className="text-sm font-semibold text-sun-amber hover:text-sun-ink transition-colors cursor-pointer"
                >
                  Show all projects
                </button>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-sun-muted">
            <p>More projects will be added here as I keep building and learning.</p>
            {activeFilter !== 'all' && (
              <button
                type="button"
                onClick={() => handleSelectFilter('all')}
                className="font-semibold text-sun-amber hover:text-sun-ink transition-colors cursor-pointer whitespace-nowrap"
              >
                Show all ({PROJECTS.length})
              </button>
            )}
          </div>
        </section>

        {/* Warm Closing Note & Invitation */}
        <section
          id="note"
          aria-label="A warm note and invitation"
          className="border-t border-sun-border py-12 sm:py-16 scroll-mt-20"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs text-sun-amber mb-2">
                A note from Bintaro
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-sun-ink leading-tight">
                Thanks for walking through what I have been building.
              </h2>
            </div>

            <div className="lg:col-span-7 space-y-4 text-base leading-[1.72] text-sun-muted max-w-[60ch]">
              <p>
                Every project above started from something small and real — a
                borrowed laptop, a curious question, a neighborhood habit, or
                simply wanting to play a game with someone I care about. None of
                them are meant to be finished monuments; they are stepping
                stones from a student who genuinely enjoys figuring things out.
              </p>
              <p>
                If one of these ideas made you smile, sparked a question, or
                reminded you of a problem worth solving, you are always warmly
                welcome to reach out. No formal pitch needed — a friendly hello
                is more than enough.
              </p>
              <p className="pt-2 font-display text-xl font-medium text-sun-ink">
                There is no finish line for learning — not even close.
                <span className="mt-1 block font-sans text-sm font-normal text-sun-muted">
                  — {PROFILE.shortName}, still curious and still growing
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    sound.playOpenModal();
                    setIsContactOpen(true);
                  }}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-sun-amber hover:text-sun-ink transition-colors cursor-pointer"
                >
                  Write a quick note
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleEnterJourney}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-sun-muted hover:text-sun-ink transition-colors cursor-pointer"
                >
                  Visit the 3D sunrise terrace
                  <Compass className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Skills & Toolbox */}
        <section
          id="skills"
          className="border-t border-sun-border py-12 sm:py-16 scroll-mt-20"
        >
          <div className="mb-10 max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-sun-ink mb-2">
              Skills &amp; craft
            </h2>
            <p className="text-base text-sun-muted">
              The tools and habits I reach for when turning a bright idea into a
              real product.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
            {SKILL_GROUPS.map((group) => (
              <div key={group.number} className="pt-2">
                <p className="font-mono text-xs text-sun-amber mb-2 tabular-nums">
                  {group.number}.
                </p>
                <h3 className="font-display text-2xl font-semibold text-sun-ink mb-3">
                  {group.title}
                </h3>
                <p className="text-sm leading-relaxed text-sun-muted mb-5">
                  {group.description}
                </p>
                <ul className="space-y-2 border-t border-sun-border pt-4 text-sm text-sun-ink">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Warm CTA & Contact */}
        <section
          id="contact"
          className="border-t border-sun-border py-14 sm:py-20 scroll-mt-20"
        >
          <div className="rounded-3xl border border-sun-border bg-sun-surface p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-sun-ink mb-3">
                Want to explore the story or say hello?
              </h2>
              <p className="text-base leading-relaxed text-sun-muted">
                Walk through my childhood-to-today journey in the interactive
                semi-3D island, or send a note anytime at{' '}
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="font-medium text-sun-ink underline decoration-sun-amber/60 underline-offset-4 hover:text-sun-amber"
                >
                  {PROFILE.email}
                </a>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleEnterJourney}
                className="inline-flex items-center gap-2 rounded-lg bg-sun-amber px-5 py-3 text-sm font-semibold text-white hover:bg-[#cf7b00] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Compass className="h-4 w-4" />
                Play 3D Journey
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playOpenModal();
                  setIsContactOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-sun-border-strong bg-white px-5 py-3 text-sm font-semibold text-sun-ink hover:bg-sun-canvas transition-colors whitespace-nowrap cursor-pointer"
              >
                <Mail className="h-4 w-4 text-sun-muted" />
                Send a message
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-sun-border bg-sun-canvas">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-6 py-8 text-sm text-sun-muted">
          <p>© {new Date().getFullYear()} {PROFILE.name}</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={handleGoHome}
              className="hover:text-sun-ink transition-colors cursor-pointer whitespace-nowrap"
            >
              Back to welcome
            </button>
            <button
              type="button"
              onClick={handleEnterJourney}
              className="hover:text-sun-ink transition-colors cursor-pointer whitespace-nowrap"
            >
              3D Journey
            </button>
          </div>
        </div>
      </footer>

      {/* Project Detail Modal */}
      {activeProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#23180f]/60 p-4 sm:p-6"
          onClick={handleCloseProject}
        >
          <div
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-sun-border bg-sun-canvas shadow-2xl animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleCloseProject}
              aria-label="Close project details"
              className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-sun-ink shadow-md hover:bg-sun-surface transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {activeProject.imageUrl && !brokenImages[activeProject.id] && (
              <div className="aspect-[16/9] w-full overflow-hidden border-b border-sun-border bg-sun-surface">
                <img
                  src={activeProject.imageUrl}
                  alt={activeProject.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-8">
              <p className="mb-2 text-xs text-sun-muted tabular-nums">
                {activeProject.categoryLabel}
                <span aria-hidden="true" className="mx-2">
                  ·
                </span>
                {activeProject.year}
                <span aria-hidden="true" className="mx-2">
                  ·
                </span>
                {activeProject.role}
              </p>

              <h3
                id="project-modal-title"
                className="font-display text-3xl font-semibold tracking-tight text-sun-ink mb-4"
              >
                {activeProject.title}
              </h3>

              <p className="text-base leading-relaxed text-sun-muted mb-6">
                {activeProject.description}
              </p>

              <div className="border-t border-sun-border pt-5 mb-6">
                <h4 className="text-sm font-semibold text-sun-ink mb-3">
                  Key highlights
                </h4>
                <ul className="space-y-2 text-sm text-sun-muted">
                  {activeProject.highlights.map((highlight) => (
                    <li key={highlight} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 rounded-full bg-sun-amber shrink-0"
                      />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="text-xs text-sun-muted mb-6">
                Built with: {activeProject.stack.join(' · ')}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                {activeProject.liveUrl && (
                  <a
                    href={activeProject.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(event) => {
                      sound.playChapterUnlock();
                      const { x, y } = getClickOrigin(event);
                      confettiRef.current?.burst({
                        x,
                        y,
                        kind: 'milestone',
                        accent: activeProject.accentTheme,
                      });
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-sun-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0c7467] transition-colors"
                  >
                    {activeProject.liveLabel ?? 'Live View'}
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}

                {activeProject.repoUrl ? (
                  <a
                    href={activeProject.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(event) => {
                      sound.playClick();
                      const { x, y } = getClickOrigin(event);
                      confettiRef.current?.burst({
                        x,
                        y,
                        kind: 'project',
                        accent: activeProject.accentTheme,
                      });
                    }}
                    className={
                      activeProject.liveUrl
                        ? 'inline-flex items-center gap-2 rounded-lg border border-sun-border-strong bg-white px-5 py-2.5 text-sm font-semibold text-sun-ink hover:bg-sun-surface transition-colors'
                        : 'inline-flex items-center gap-2 rounded-lg bg-sun-amber px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#cf7b00] transition-colors'
                    }
                  >
                    {activeProject.linkLabel}
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                ) : activeProject.id === 'journey-island' ? (
                  <button
                    type="button"
                    onClick={() => handleProjectAction(activeProject)}
                    className="inline-flex items-center gap-2 rounded-lg bg-sun-amber px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#cf7b00] transition-colors cursor-pointer"
                  >
                    <Compass className="h-4 w-4" />
                    {activeProject.linkLabel}
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={handleCloseProject}
                  className="inline-flex items-center gap-2 rounded-lg border border-sun-border-strong bg-white px-5 py-2.5 text-sm font-semibold text-sun-ink hover:bg-sun-surface transition-colors cursor-pointer"
                >
                  Close preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ContactModal
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
        onSubmitted={(origin) => {
          confettiRef.current?.burst({
            x: origin?.x,
            y: origin?.y,
            kind: 'milestone',
            accent: 'teal',
          });
        }}
        onCopied={(origin) => {
          confettiRef.current?.burst({
            x: origin?.x,
            y: origin?.y,
            kind: 'copy',
          });
        }}
      />
    </div>
  );
}
