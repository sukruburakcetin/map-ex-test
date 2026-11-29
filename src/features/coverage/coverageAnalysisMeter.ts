import { React } from 'jimu-core';

export type CoverageAnalysisMeter =
  | { kind: 'elapsed' | 'cooldown'; at: number }
  | { kind: 'classification'; percent: number };

/** Tick inside the panel so waiting doesn't re-render the widget or map. */
export function useCoverageAnalysisSeconds(meter?: CoverageAnalysisMeter): number | undefined {
  const kind = meter?.kind;
  const at = meter && meter.kind !== 'classification' ? meter.at : undefined;
  const [now, setNow] = React.useState(Date.now);
  React.useEffect(() => {
    if (at === undefined) return;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (kind !== 'elapsed' && time >= at) clearInterval(timer);
    };
    const timer = setInterval(tick, 250);
    tick();
    return () => clearInterval(timer);
  }, [at, kind]);
  if (at === undefined) return undefined;
  return Math.max(0, kind === 'elapsed' ? Math.floor((now - at) / 1000) : Math.ceil((at - now) / 1000));
}
