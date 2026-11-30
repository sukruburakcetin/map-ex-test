/** @jsx jsx */
import { useWidgetLocale } from '../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import type { SplashScreenProps } from './types';
import { MAPILLARY_IMAGE } from '../utils/mapillary-image-base64';
import { getSplashOverlayStyle, nextSplashScene, splashAnimationCss } from '../styles/splashScreen';

/** Street-level artwork and the existing, independent startup lifecycle. */
export const SplashScreen: React.FC<SplashScreenProps> = ({ showIntro, filtersLoaded, onDismiss, folderUrl }) => {
  const { t, direction } = useWidgetLocale();
  const [sceneUrl, setSceneUrl] = React.useState<string>();
  const selectedFolder = React.useRef<string | undefined>(undefined);

  React.useEffect(() => {
    if (!showIntro) {
      selectedFolder.current = undefined;
      return;
    }
    if (!folderUrl || selectedFolder.current === folderUrl) return;
    selectedFolder.current = folderUrl;
    let storage: Storage | undefined;
    try { storage = window.localStorage; } catch { /* Embedded browsers may block storage. */ }
    setSceneUrl(nextSplashScene(folderUrl, document.baseURI, storage));
  }, [showIntro, folderUrl]);

  React.useEffect(() => {
    if (!showIntro || filtersLoaded || !onDismiss) return;
    const timer = setTimeout(onDismiss, 8000);
    return () => clearTimeout(timer);
  }, [showIntro, filtersLoaded, onDismiss]);

  if (!showIntro) return null;
  return <div dir={direction} className="mly-intro" style={getSplashOverlayStyle(filtersLoaded)}>
    <style>{splashAnimationCss}</style>
    <div className="mly-intro-layout">
      <div className="mly-intro-scene" aria-hidden="true" style={sceneUrl ? { backgroundImage: `url(${JSON.stringify(sceneUrl)})` } : undefined}/>
      <div className="mly-intro-brand">
        <img src={MAPILLARY_IMAGE} alt="" width={42} height={42}/>
        <span>{t('uiMapillaryExplorer')}</span>
      </div>
      <div className="mly-intro-copy">
        <h2>{t('uiFindYourPointOfView')}</h2>
        <span className="mly-intro-status" role="status">
          {!filtersLoaded && <span className="mly-intro-loading" aria-hidden="true"/>}
          {filtersLoaded ? t('uiReadyToExplore') : t('uiPreparingYourTools')}
        </span>
      </div>
    </div>
  </div>;
};
