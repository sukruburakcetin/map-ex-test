/** @jsx jsx */
import { useWidgetLocale } from '../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import type { SplashScreenProps } from './types';

export const SplashScreen: React.FC<SplashScreenProps> = ({ showIntro, filtersLoaded, onDismiss }) => {
  const { t } = useWidgetLocale();
  React.useEffect(() => {
    if (!showIntro || filtersLoaded || !onDismiss) return;
    const timer = setTimeout(onDismiss, 8000);
    return () => clearTimeout(timer);
  }, [showIntro, filtersLoaded, onDismiss]);

  return showIntro && !filtersLoaded
    ? <div className="mx-prepare" role="status">{t('uiPreparingYourTools')}</div>
    : null;
};
