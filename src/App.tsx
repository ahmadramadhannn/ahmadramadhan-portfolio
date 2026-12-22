import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { JOURNEY_CHAPTERS } from './data/portfolio';
import { LandingPortal } from './components/LandingPortal';
import { PortfolioView } from './components/PortfolioView';

const JourneyView = lazy(() =>
  import('./components/JourneyView').then((module) => ({
    default: module.JourneyView,
  }))
);

type ActiveView = 'welcome' | 'portfolio' | 'journey';

interface ParsedRoute {
  view: ActiveView;
  section?: string;
  projectId?: string;
  stage?: number;
}

const PORTFOLIO_SECTIONS = new Set([
  'about',
  'education',
  'projects',
  'note',
  'skills',
  'contact',
]);

function parseHashRoute(hash: string): ParsedRoute {
  const clean = hash.replace(/^#/, '').trim();
  if (!clean || clean === 'welcome') {
    return { view: 'welcome' };
  }
  if (clean === 'portfolio') {
    return { view: 'portfolio' };
  }
  if (PORTFOLIO_SECTIONS.has(clean)) {
    return { view: 'portfolio', section: clean };
  }
  if (clean.startsWith('project/')) {
    const projectId = decodeURIComponent(clean.slice('project/'.length));
    return projectId ? { view: 'portfolio', projectId } : { view: 'portfolio' };
  }
  if (clean === 'journey') {
    return { view: 'journey' };
  }
  if (clean.startsWith('journey/')) {
    const rawStage = Number(clean.slice('journey/'.length));
    if (
      Number.isFinite(rawStage) &&
      rawStage >= 1 &&
      rawStage <= JOURNEY_CHAPTERS.length
    ) {
      return { view: 'journey', stage: Math.round(rawStage) };
    }
    return { view: 'journey' };
  }
  return { view: 'welcome' };
}

function setHash(nextHash: string, replace = false) {
  const normalized = nextHash.startsWith('#') ? nextHash : `#${nextHash}`;
  if (window.location.hash === normalized) return;
  if (replace) {
    window.history.replaceState(null, '', normalized);
  } else {
    window.location.hash = normalized;
  }
}

export default function App() {
  const [route, setRoute] = useState<ParsedRoute>(() =>
    typeof window !== 'undefined'
      ? parseHashRoute(window.location.hash)
      : { view: 'welcome' }
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateHome = useCallback(() => {
    setHash('welcome');
    setRoute({ view: 'welcome' });
  }, []);

  const navigatePortfolio = useCallback((section?: string) => {
    const target = section && PORTFOLIO_SECTIONS.has(section) ? section : 'portfolio';
    setHash(target);
    setRoute({ view: 'portfolio', section: section && PORTFOLIO_SECTIONS.has(section) ? section : undefined });
  }, []);

  const navigateJourney = useCallback((stage?: number) => {
    const target =
      stage && stage >= 1 && stage <= JOURNEY_CHAPTERS.length
        ? `journey/${stage}`
        : 'journey';
    setHash(target);
    setRoute({ view: 'journey', stage });
  }, []);

  const handleStageHashChange = useCallback((stage: number) => {
    setHash(`journey/${stage}`, true);
  }, []);

  const handleProjectHashChange = useCallback((projectId: string | null) => {
    if (projectId) {
      setHash(`project/${encodeURIComponent(projectId)}`, true);
    } else {
      setHash('projects', true);
    }
  }, []);

  if (route.view === 'portfolio') {
    return (
      <PortfolioView
        initialSection={route.section}
        initialProjectId={route.projectId}
        onBackHome={navigateHome}
        onStartJourney={() => navigateJourney()}
        onProjectHashChange={handleProjectHashChange}
      />
    );
  }

  if (route.view === 'journey') {
    return (
      <Suspense
        fallback={
          <div className="flex h-[100dvh] w-full items-center justify-center bg-[#f6e2be] text-sm font-semibold text-[#6b5748]">
            Preparing your 3D journey…
          </div>
        }
      >
        <JourneyView
          initialStage={route.stage}
          onBackHome={navigateHome}
          onOpenPortfolio={() => navigatePortfolio('projects')}
          onStageHashChange={handleStageHashChange}
        />
      </Suspense>
    );
  }

  return (
    <LandingPortal
      onSelectPortfolio={() => navigatePortfolio()}
      onSelectJourney={() => navigateJourney()}
    />
  );
}
