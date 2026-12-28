import type { React } from 'jimu-core';

/** Move focus within the current strip or page. Native Enter and Space activate. */
export function browseButtons(selector: string, vertical = false) {
  return (event: React.KeyboardEvent<HTMLDivElement>) => {
    const { currentTarget, key } = event;
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const previous = vertical ? 'ArrowUp' : 'ArrowLeft';
    const next = vertical ? 'ArrowDown' : 'ArrowRight';
    if (![previous, next, 'Home', 'End'].includes(key)) return;
    const buttons = Array.from(currentTarget.querySelectorAll<HTMLButtonElement>(selector)).filter(b => !b.disabled);
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    event.stopPropagation();
    const step = !vertical && getComputedStyle(currentTarget).direction === 'rtl' ? -1 : 1;
    const target = key === 'Home' ? 0 : key === 'End' ? buttons.length - 1 : index + (key === next ? step : -step);
    buttons[target]?.focus();
  };
}
