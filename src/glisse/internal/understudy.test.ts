import { afterEach, describe, expect, it } from 'vitest';
import { UNDERSTUDY, understudy } from './lens';

afterEach(() => document.body.replaceChildren());

describe('understudy', () => {
  it('leaves the page only the real control to find by name, label, description or title', () => {
    document.body.innerHTML = `
      <span id="hint">Switches section</span>
      <nav aria-label="Sections" aria-describedby="hint" title="Sections" data-testid="bar" role="tablist">
        <button aria-labelledby="hint" title="Inbox" aria-label="Inbox">Inbox</button>
      </nav>`;
    const control = document.querySelector<HTMLElement>('nav')!;
    const copy = understudy(control);

    expect(copy.hasAttribute(UNDERSTUDY)).toBe(true);
    for (const selector of [
      '[aria-label="Sections"]',
      '[aria-label="Inbox"]',
      '[title="Sections"]',
      '[title="Inbox"]',
      '[aria-describedby="hint"]',
      '[aria-labelledby="hint"]',
      '[data-testid="bar"]',
      '[role="tablist"]',
    ])
      expect(document.querySelectorAll(selector), selector).toHaveLength(1);
    // Still there, empty: styles that ask whether there is a label lay the copy out as the control.
    expect(copy.getAttribute('aria-label')).toBe('');
    expect(copy.querySelector('button')!.getAttribute('aria-label')).toBe('');
    expect(copy.querySelector('button')!.getAttribute('title')).toBe('');
  });
});
