import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

declare global {
  var __UI_SDK_STRICT__: boolean | undefined;
}
globalThis.__UI_SDK_STRICT__ = true;

// jsdom has no top layer, animations or layout; UI SDK popups need these to open
const nothing = () => undefined;
HTMLElement.prototype.showPopover = nothing;
HTMLElement.prototype.hidePopover = nothing;
Element.prototype.getAnimations = () => [];
Element.prototype.animate = () =>
  ({
    finished: Promise.resolve(),
    cancel: nothing,
    finish: nothing,
    pause: nothing,
    addEventListener: nothing,
  }) as unknown as Animation;
Element.prototype.scrollIntoView = nothing;
Element.prototype.checkVisibility = () => true;
Element.prototype.getClientRects = () => [] as unknown as DOMRectList;
// nor pointer capture, which the selection, the switch and the press take while a pointer drags them
Element.prototype.setPointerCapture = nothing;
Element.prototype.releasePointerCapture = nothing;
Element.prototype.hasPointerCapture = () => false;
document.elementFromPoint = () => null;
document.elementsFromPoint = () => [];
globalThis.ResizeObserver = class {
  observe = nothing;
  unobserve = nothing;
  disconnect = nothing;
};
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

afterEach(cleanup);

// jsdom has no media queries: every query is false (light, motion allowed, no increased contrast)
globalThis.matchMedia = (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: nothing,
    removeEventListener: nothing,
    dispatchEvent: () => false,
  }) as unknown as MediaQueryList;
