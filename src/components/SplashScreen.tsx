/** @jsx jsx */

import { React, jsx } from 'jimu-core';
import type { SplashScreenProps } from './types';

export const SplashScreen: React.FC<SplashScreenProps> = ({ showIntro, filtersLoaded, onDismiss }) => {
  // ViewerSurface owns the artwork and readiness message. Keep the startup watchdog independent.
  React.useEffect(() => {
    if (!showIntro || filtersLoaded || !onDismiss) return;
    const timer = setTimeout(onDismiss, 8000);
    return () => clearTimeout(timer);
  }, [showIntro, filtersLoaded, onDismiss]);

  return null;
};
