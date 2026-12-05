import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLaidWhenIdle } from './Board';
import { Sortable, SortHandle } from './Sortable';
import { Suggest } from './Suggest';

// The parts a board is made of: cards laid out while idle, a list sorted by hand or keys, and @mention suggestions.

function Columns() {
  const root = useRef<HTMLDivElement>(null);
  useLaidWhenIdle(root);
  return (
    <div ref={root}>
      {['a', 'b'].map((column) => (
        <div key={column}>
          {[0, 1, 2, 3].map((n) => (
            <div key={n} data-card={`${column}${n}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

// the cards with the attribute, in page order
const marked = (container: HTMLElement, attribute: string) =>
  [...container.querySelectorAll(`[${attribute}]`)].map((card) => card.getAttribute('data-card'));

const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

describe('useLaidWhenIdle', () => {
  beforeEach(() => {
    // jsdom has no requestIdleCallback: the hook waits on a timer instead, as in Safari
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('lays the cards out a few a frame, row by row across the columns, each skipped again once drawn', () => {
    const { container } = render(<Columns />);
    expect(marked(container, 'data-laying')).toEqual([]);
    wait(120); // idle, then a frame
    expect(marked(container, 'data-laying')).toEqual(['a0', 'a1', 'a2', 'b0', 'b1', 'b2']);
    wait(16);
    expect(marked(container, 'data-laid')).toEqual(['a0', 'a1', 'a2', 'b0', 'b1', 'b2']);
    expect(marked(container, 'data-laying')).toEqual(['a3', 'b3']);
    wait(16);
    expect(marked(container, 'data-laid')).toHaveLength(8);
    expect(marked(container, 'data-laying')).toEqual([]);
  });

  it('waits while the page scrolls', () => {
    const { container } = render(<Columns />);
    wait(50);
    act(() => {
      dispatchEvent(new Event('scroll'));
    });
    wait(200);
    expect(marked(container, 'data-laying')).toEqual([]);
    wait(400);
    expect(marked(container, 'data-laid')).toHaveLength(8);
  });
});

function Statuses({ onReorder }: { onReorder: (order: string[]) => void }) {
  const [order, setOrder] = useState(['todo', 'doing', 'done']);
  return (
    <Sortable
      label="Statuses"
      order={order}
      names={(k) => k}
      onReorder={(next) => {
        setOrder(next);
        onReorder(next);
      }}
    >
      {(k) => (
        <>
          <SortHandle item={k} label={`Move ${k}`} />
          {k}
        </>
      )}
    </Sortable>
  );
}

describe('Sortable', () => {
  it('moves an item from the keyboard: Space picks it up, an arrow moves it, Space drops it', async () => {
    const onReorder = vi.fn<(order: string[]) => void>();
    render(<Statuses onReorder={onReorder} />);
    screen.getByRole('button', { name: 'Move todo' }).focus();
    await userEvent.keyboard(' ');
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard(' ');
    expect(onReorder).toHaveBeenLastCalledWith(['doing', 'todo', 'done']);
  });
});

describe('Suggest', () => {
  const people = [
    { value: 'sara', label: 'Sara', hint: '@sara' },
    { value: 'omar', label: 'Omar', hint: '@omar' },
  ];

  it('is a named list whose rows the field points at by id, and a press picks one', async () => {
    const onPick = vi.fn<(value: string) => void>();
    render(
      <Suggest
        id="mention"
        label="Mention"
        items={people}
        active="omar"
        at={{ top: 0, left: 0, above: false }}
        onActive={() => undefined}
        onPick={onPick}
      />,
    );
    const list = screen.getByRole('listbox', { name: 'Mention' });
    expect(list).toHaveAttribute('id', 'mention');
    expect(screen.getByRole('option', { name: /Omar/ })).toHaveAttribute('id', 'mention-omar');
    await userEvent.click(screen.getByRole('option', { name: /Sara/ }));
    expect(onPick.mock.calls[0]?.[0]).toBe('sara');
  });
});
