import { afterEach, describe, expect, it } from 'vitest';
import { inPopover } from './frames';

afterEach(() => document.body.replaceChildren());

describe('inPopover', () => {
  it('takes a sheet inside the page as over it, not in it, and leaves content inside the sheet its own', () => {
    document.body.innerHTML = `
      <main>
        <p id="text">A card</p>
        <div popover="manual" data-slot="drawer-viewport"><div id="sheet"><p id="row">Filter</p></div></div>
      </main>`;
    const main = document.querySelector('main')!;
    const sheet = document.getElementById('sheet')!;

    expect(inPopover(document.getElementById('text'), main)).toBe(false);
    expect(inPopover(document.getElementById('row'), main)).toBe(true);
    expect(inPopover(document.querySelector('[popover]'), main)).toBe(true);
    // glass in the sheet, over the sheet: the sheet is its content, not something over it
    expect(inPopover(document.getElementById('row'), sheet)).toBe(false);
    expect(inPopover(null, main)).toBe(false);
  });
});
