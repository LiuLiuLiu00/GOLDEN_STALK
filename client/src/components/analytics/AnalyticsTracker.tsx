import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ensureIdentity, trackPageView } from '@client/src/lib/analytics';

const AnalyticsTracker: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    ensureIdentity();
  }, []);

  useEffect(() => {
    trackPageView(location.pathname);
  }, [location.pathname]);

  return null;
};

export default AnalyticsTracker;
