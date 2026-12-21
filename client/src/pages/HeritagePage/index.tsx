import React from 'react';
import HeritageHero from './components/HeritageHero';
import WhatIsMaiGanHua from './components/WhatIsMaiGanHua';
import HistoryTimeline from './components/HistoryTimeline';
import ProcessSection from './components/ProcessSection';
import ValueSection from './components/ValueSection';
import CareSection from './components/CareSection';
import HeritageClosing from './components/HeritageClosing';

const HeritagePage: React.FC = () => {
  return (
    <>
      <HeritageHero />
      <WhatIsMaiGanHua />
      <HistoryTimeline />
      <ProcessSection />
      <ValueSection />
      <CareSection />
      <HeritageClosing />
    </>
  );
};

export default HeritagePage;
