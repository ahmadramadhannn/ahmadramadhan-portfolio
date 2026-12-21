import { useState } from 'react';
import { JourneyView } from './components/JourneyView';
import { LandingPortal } from './components/LandingPortal';
import { PortfolioView } from './components/PortfolioView';

type ActiveView = 'welcome' | 'portfolio' | 'journey';

export default function App() {
  const [view, setView] = useState<ActiveView>('welcome');

  if (view === 'portfolio') {
    return (
      <PortfolioView
        onBackHome={() => setView('welcome')}
        onStartJourney={() => setView('journey')}
      />
    );
  }

  if (view === 'journey') {
    return (
      <JourneyView
        onBackHome={() => setView('welcome')}
        onOpenPortfolio={() => setView('portfolio')}
      />
    );
  }

  return (
    <LandingPortal
      onSelectPortfolio={() => setView('portfolio')}
      onSelectJourney={() => setView('journey')}
    />
  );
}
