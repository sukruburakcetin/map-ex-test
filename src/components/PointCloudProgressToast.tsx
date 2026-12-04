/** @jsx jsx */
import { React, jsx } from 'jimu-core';
import { bottomClearance, navigationSelector } from './fullscreenUtilityPlacement';
import { toastContainer, toastCancel, toastMessage } from '../styles/widgetLayout';

const controlsSelector = `.mapillary-zoom-container, .mapillary-bearing-indicator-container, .mly-utility-dock, ${navigationSelector}`;

export function PointCloudProgressToast({ children, cancelLabel, onCancel }: {
  children: React.ReactNode;
  cancelLabel: string;
  onCancel: () => void;
}) {
  const toast = React.useRef<HTMLDivElement>(null);

  React.useLayoutEffect(() => {
    const card = toast.current;
    const viewer = card?.parentElement;
    if (!card || !viewer) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const bounds = viewer.getBoundingClientRect();
      const rect = card.getBoundingClientRect();
      if (!bounds.height || !rect.height) return;
      const scaleY = bounds.height / viewer.offsetHeight || 1;
      const controls = Array.from(viewer.querySelectorAll(controlsSelector))
        .filter(control => getComputedStyle(control).visibility === 'visible')
        .map(control => control.getBoundingClientRect())
        .filter(control => control.width && control.height);
      const bottom = bottomClearance(rect.right, rect.width, rect.height, bounds.bottom - 40 * scaleY, controls);
      card.style.bottom = `${(bounds.bottom - Math.max(bounds.top + rect.height, bottom)) / scaleY}px`;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const resize = new ResizeObserver(schedule);
    resize.observe(viewer);
    resize.observe(card);
    const changes = new MutationObserver(records => {
      if (records.some(record => record.type === 'attributes'
        ? record.target instanceof Element && record.target.matches(controlsSelector)
        : [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)].some(node =>
          node instanceof Element && (node.matches(controlsSelector) || node.querySelector(controlsSelector))))) schedule();
    });
    changes.observe(viewer, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    update();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      changes.disconnect();
    };
  }, []);

  return <div ref={toast} style={{
    ...toastContainer, maxWidth: 'min(280px, calc(100% - 16px))',
    gap: 6, padding: '3px 5px 3px 8px', fontSize: 10, borderRadius: 8,
  }}>
    <div role="status" style={toastMessage}>{children}</div>
    <button type="button" onClick={onCancel} style={toastCancel}>{cancelLabel}</button>
  </div>;
}
