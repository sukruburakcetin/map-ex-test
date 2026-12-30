/** @jsx jsx */
import { React, jsx } from 'jimu-core';
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { distanceMeters } from '../../utils/geoUtils';
import { ImageInformationController, type ImageInformationHost, type ImagePosition, type InformationViewer, type ImageInformationView } from './ImageInformation';

export const imageInformationPageLabels = {
  'image-info': 'imageInfoTitle',
  'image-alignment': 'imageInfoAlignment',
  'image-capture': 'imageInfoCaptureDetails',
  'image-organization': 'imageInfoOrganization',
  'image-technical': 'imageInfoTechnical',
} as const;

export type ImageInformationPage = keyof typeof imageInformationPageLabels;

interface Props {
  page: ImageInformationPage | null;
  renderPageLink: (page: ImageInformationPage) => React.ReactNode;
  host?: ImageInformationHost;
  viewer?: InformationViewer | null;
  active: boolean;
  mapView?: object;
}

/** Metadata subscriptions stay active across the Image Info pages. */
export const ImageInformationSection = React.memo(function ImageInformationSection({ host, viewer, active, mapView, page, renderPageLink }: Props) {
  const { t, formatLocale } = useWidgetLocale();
  const open = page !== null;
  const [view, setView] = React.useState<ImageInformationView>({ kind: 'empty' });
  const [position, setPosition] = React.useState<ImagePosition | null>(null);
  const section = React.useRef<HTMLElement>(null);
  const owner = React.useRef<{ host: ImageInformationHost; controller: ImageInformationController } | null>(null);
  React.useEffect(() => {
    if (!open || !active || !host || !viewer) return;
    if (owner.current?.host !== host) {
      owner.current?.controller.dispose();
      owner.current = { host, controller: new ImageInformationController(host) };
    }
    const controller = owner.current.controller;
    controller.start(viewer, setView, section.current?.ownerDocument);
    return () => {
      controller.stop();
      setView({ kind: 'empty' });
    };
  }, [host, viewer, open, active]);
  React.useEffect(() => () => owner.current?.controller.dispose(), []);

  const data = view.data;
  React.useEffect(() => {
    const update = () => {
      const next = open && active && viewer && data?.id ? host?.mapPosition?.(viewer, data.id) ?? null : null;
      setPosition(previous => previous?.lat === next?.lat && previous?.lon === next?.lon ? previous : next);
    };
    update();
    if (open && active && data?.id) return host?.watchMapPosition?.(update);
  }, [active, data?.id, host, mapView, open, viewer]);

  if (!host || !page) return null;
  const unavailable = t('imageInfoUnavailable');
  const format = new Intl.NumberFormat(formatLocale, { maximumFractionDigits: 1 });
  const coords = new Intl.NumberFormat(formatLocale, { maximumFractionDigits: 6, useGrouping: false });
  const pointLabel = (point: ImagePosition) => `${coords.format(point.lat)}, ${coords.format(point.lon)}`;
  const unit = (number: number, measure: 'meter' | 'degree') => measure === 'degree' ? `${format.format(number)}°` : new Intl.NumberFormat(formatLocale, {
    style: 'unit', unit: measure, maximumFractionDigits: 1
  }).format(number);
  const projection = data?.projection?.toLowerCase();
  const spherical = projection === 'spherical' || projection === 'equirectangular';
  const formatLabel = data?.panorama === true || spherical ? t('imageInfoPanorama') :
    data?.panorama === false || projection === 'perspective' || projection === 'fisheye' ? t('imageInfoFlat') : null;
  const projectionLabel = projection === 'perspective' ? t('imageInfoPerspective') :
    projection === 'fisheye' ? t('imageInfoFisheye') : spherical ? t('imageInfoEquirectangular') : data?.projection;
  const captured = data?.capturedAt != null ? new Intl.DateTimeFormat(formatLocale, {
    dateStyle: 'medium', timeZone: 'UTC'
  }).format(new Date(data.capturedAt)) : unavailable;
  const clock = data?.capturedAt != null ? new Intl.DateTimeFormat(formatLocale, {
    timeStyle: 'medium', timeZone: 'UTC'
  }).format(new Date(data.capturedAt)) : null;
  const panorama = data?.panorama === true || spherical;
  const dimensions = data?.width && data.height
    ? `${format.format(data.width)} × ${format.format(data.height)} · ${format.format(data.width * data.height / 1000000)} MP` : null;
  const original = data?.originalPosition;
  const processed = data?.processedPosition;
  const difference = original && processed ? distanceMeters(original.lat, original.lon, processed.lat, processed.lon) : null;
  const row = (label: string, content: string | null | undefined, help?: string) => content == null ? null :
    <div className="mly-image-information-row" key={label} title={help}><dt>{label}</dt><dd><bdi>{content}</bdi></dd></div>;
  const hasAlignment = !!(original || processed);
  const hasCapture = !!(dimensions || data?.make || data?.model || typeof data?.onFoot === 'boolean');
  return <section ref={section} className="mly-task-content mly-image-information" aria-label={t(imageInformationPageLabels[page])}>
    {active && <React.Fragment>
      <div className="mly-image-information-content">
        {view.kind !== 'ready' && <div role="status">{t(view.kind === 'deferred' ? 'imageInfoDeferred' : view.kind === 'error' ? 'imageInfoError' : view.kind === 'empty' ? 'imageInfoNoImage' : 'imageInfoLoading')}</div>}
        {data && <React.Fragment>
          {page === 'image-info' && <dl className="mx-capture">
            <div className="mx-capture-date">
              <dt>{t('imageInfoCaptured')}</dt>
              <dd><bdi>{captured}</bdi>{clock && <bdi>{clock}</bdi>}</dd>
            </div>
            {formatLabel && <div className="mx-capture-format">
              <dt>{t('imageInfoFormat')}</dt>
              <dd>
                <svg aria-hidden="true" viewBox="0 0 64 40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path fill="currentColor" fillOpacity=".09" d={panorama ?
                    'M7 4 Q32 13 57 4 V32 Q32 23 7 32Z' : 'M10 5H54Q57 5 57 8V31Q57 34 54 34H10Q7 34 7 31V8Q7 5 10 5Z'}/>
                  <path d="M8 26L20 16L29 23L39 14L56 26"/><circle cx="29" cy="15" r="2.5"/>
                  {panorama && <path d="M3 30C-2 40 66 40 61 30M34 33L38 36.8L34 39"/>}
                </svg>
                <bdi>{formatLabel}</bdi>
              </dd>
            </div>}
            {data.contributor && <div className="mx-capture-fact">
              <dt><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/></svg>{t('imageInfoContributor')}</dt>
              <dd><bdi>{data.contributor}</bdi></dd>
            </div>}
            {position && <div className="mx-capture-fact">
              <dt><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>{t('imageInfoMapPosition')}</dt>
              <dd><bdi dir="ltr">{pointLabel(position)}</bdi></dd>
            </div>}
          </dl>}
          {page === 'image-alignment' && (hasAlignment ?
            <dl>
              {row(t('imageInfoOriginalGps'), original && pointLabel(original))}
              {row(t('imageInfoProcessedPosition'), processed && pointLabel(processed))}
              {row(t('imageInfoPositionDifference'), difference === null ? null : unit(difference, 'meter'))}
            </dl>
            : unavailable)}
          {page === 'image-capture' && (hasCapture ?
            <dl>
              {row(t('imageInfoCamera'), [data.make, data.model].filter(Boolean).join(' · ') || null)}
              {row(t('imageInfoDimensions'), dimensions, t('imageInfoOriginalNote'))}
              {row(t('imageInfoCaptureMethod'), data.onFoot === true ? t('imageInfoFoot') : data.onFoot === false ? t('imageInfoOther') : null)}
            </dl>
            : unavailable)}
          {page === 'image-organization' && (data.organization ?
            <dl>{row(t('imageInfoOrganization'), data.organization)}</dl> : unavailable)}
          {page === 'image-technical' &&
            <dl>
              {row(t('imageInfoId'), data.id)}
              {row(t('imageInfoSequenceId'), data.sequenceId)}
              {row(t('imageInfoProjection'), projectionLabel)}
              {row(t('imageInfoOriginalHeading'), data.originalHeading == null ? null : unit(data.originalHeading, 'degree'))}
              {row(t('imageInfoProcessedHeading'), data.processedHeading == null ? null : unit(data.processedHeading, 'degree'))}
              {row(t('imageInfoOriginalAltitude'), data.originalAltitude == null ? null : unit(data.originalAltitude, 'meter'))}
              {row(t('imageInfoProcessedAltitude'), data.processedAltitude == null ? null : unit(data.processedAltitude, 'meter'))}
              {row(t('imageInfoQuality'), data.quality == null ? null : new Intl.NumberFormat(formatLocale, { style: 'percent', maximumFractionDigits: 1 }).format(data.quality))}
            </dl>
          }
        </React.Fragment>}
        {view.kind === 'error' && <button className="mly-text-action" type="button" onClick={() => owner.current?.controller.refresh()}>{t('uiRetry')}</button>}
      </div>
      {page === 'image-info' && data && <nav className="mly-task-list mx-capture-links" aria-label={t('imageInfoTitle')}>
        {hasAlignment && renderPageLink('image-alignment')}
        {hasCapture && renderPageLink('image-capture')}
        {data.organization && renderPageLink('image-organization')}
        {renderPageLink('image-technical')}
      </nav>}
    </React.Fragment>}
  </section>;
});
