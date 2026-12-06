import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FullSheet, FullSheetDock, ScrollRow } from './FullSheet';

// The compose screen: what assistive technology and keys see of it.

describe('FullSheet', () => {
  it('is a dialog named by its label, its close circle first, its centre and action in the bar', () => {
    render(
      <FullSheet
        open
        onClose={() => undefined}
        label="New issue"
        center={<button type="button">Engineering</button>}
        action={<button type="button">Send</button>}
      >
        <textarea aria-label="Title" />
        <FullSheetDock label="Properties and formatting">
          <ScrollRow label="Properties">
            <button type="button">Ready</button>
          </ScrollRow>
        </FullSheetDock>
      </FullSheet>,
    );
    const sheet = screen.getByRole('dialog', { name: 'New issue' });
    expect(within(sheet).getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(within(sheet).getByRole('button', { name: 'Engineering' })).toBeInTheDocument();
    expect(within(sheet).getByRole('button', { name: 'Send' })).toBeInTheDocument();
    const dock = within(sheet).getByRole('group', { name: 'Properties and formatting' });
    expect(within(dock).getByRole('group', { name: 'Properties' })).toContainElement(
      screen.getByRole('button', { name: 'Ready' }),
    );
  });

  it('closes from its circle and from Escape', async () => {
    const onClose = vi.fn<() => void>();
    render(
      <FullSheet open onClose={onClose} label="New issue">
        <textarea aria-label="Title" />
      </FullSheet>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('shows nothing while shut', () => {
    render(
      <FullSheet open={false} onClose={() => undefined} label="New issue">
        <textarea aria-label="Title" />
      </FullSheet>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
