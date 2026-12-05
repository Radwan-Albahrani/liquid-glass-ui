import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Count, Status } from './Badge';
import { Button } from './Button';
import { CommandPalette, PaletteGroup, PaletteItem } from './CommandPalette';
import { EmptyState } from './Empty';
import { Icon, isIconName } from './Icon';
import { KeyboardToolbar } from './KeyboardToolbar';
import { FoldingGroup, Group, Row } from './List';
import { Spinner } from './Progress';
import { SkeletonRows } from './Skeleton';
import { SplitView } from './SplitView';
import { SwitchRow } from './SwitchRow';

// The grouped-list parts and the feedback parts: what assistive technology and keys see of each.

describe('Group and Row', () => {
  it('names its list after its header and keeps each row a list item', () => {
    render(
      <Group header="Accounts" footer="The active one is used first.">
        <Row title="Claude" detail="Max" value="Signed in" />
        <Row title="Codex" />
      </Group>,
    );
    const list = screen.getByRole('list', { name: 'Accounts' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getByText('Signed in')).toBeInTheDocument();
    expect(screen.getByText('The active one is used first.')).toBeInTheDocument();
  });

  it('opens what it renders as: a link row is a link with its title as its name', () => {
    render(
      <Group>
        <Row title="Scout" detail="2 waiting" chevron render={<a href="/companions/scout" aria-label="Scout" />} />
      </Group>,
    );
    expect(screen.getByRole('link', { name: /Scout/ })).toHaveAttribute('href', '/companions/scout');
  });

  it('says a row is busy while it loads, and disabled when it is', () => {
    render(
      <Group>
        <Row title="Restart" loading />
        <Row title="Off" disabled />
      </Group>,
    );
    expect(screen.getByText('Restart').closest('[aria-busy]')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Off').closest('[aria-disabled]')).toHaveAttribute('aria-disabled', 'true');
  });

  it('gives a key and a screen reader the swipe actions as buttons, once each', async () => {
    const user = userEvent.setup();
    const later = vi.fn<() => void>();
    render(
      <Group>
        <Row title="Disk 83% full" swipe={{ trailing: [{ label: 'Later', onAction: later }] }} />
      </Group>,
    );
    const actions = screen.getByRole('group', { name: 'Actions' });
    expect(within(actions).getAllByRole('button')).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Later' })).toHaveLength(1);
    await user.tab();
    expect(within(actions).getByRole('button', { name: 'Later' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(later).toHaveBeenCalledOnce();
  });

  it('SwitchRow is a switch named by its row title, at the row’s end', async () => {
    const user = userEvent.setup();
    const changed = vi.fn<(on: boolean) => void>();
    render(
      <Group>
        <SwitchRow title="Dark" checked={false} onCheckedChange={changed} />
      </Group>,
    );
    await user.click(screen.getByRole('switch', { name: 'Dark' }));
    expect(changed).toHaveBeenCalledWith(true);
  });
});

describe('small pieces', () => {
  it('Status says its state in words; the dot is decoration', () => {
    render(<Status tone="ok">Healthy</Status>);
    expect(screen.getByText('Healthy')).toBeVisible();
    expect(screen.getByText('Healthy').parentElement?.querySelector('i')).toHaveAttribute('aria-hidden', 'true');
  });

  it('Count can carry a label that says what it counts', () => {
    render(<Count n={3} capsule label="3 waiting" />);
    expect(screen.getByLabelText('3 waiting')).toHaveTextContent('3');
  });

  it('Spinner is a named status only when it has a label', () => {
    const { rerender } = render(<Spinner />);
    expect(screen.queryByRole('status')).toBeNull();
    rerender(<Spinner label="Loading agents" />);
    expect(screen.getByRole('status', { name: 'Loading agents' })).toBeInTheDocument();
  });

  it('isIconName tells the kit’s glyphs from names it has not got', () => {
    expect(isIconName('branch')).toBe(true);
    expect(isIconName('github')).toBe(false);
    expect(isIconName('toString')).toBe(false);
    const { container } = render(<Icon name="branch" />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('Button', () => {
  it('stays named and says it is busy while loading', () => {
    render(
      <Button variant="filled" loading>
        Send
      </Button>,
    );
    const send = screen.getByRole('button', { name: /Send/ });
    expect(send).toHaveAttribute('aria-busy', 'true');
  });
});

describe('feedback', () => {
  it('EmptyState says what will show and offers the one thing to do; its mark is decoration', () => {
    const { container } = render(
      <EmptyState icon={<Icon name="check" />} tone="ok" title="You're all caught up" action={<Button>New issue</Button>}>
        New asks show up here.
      </EmptyState>,
    );
    expect(screen.getByText("You're all caught up")).toBeVisible();
    expect(container.querySelector('svg')?.closest('[aria-hidden]')).not.toBeNull();
    expect(screen.getByText('New asks show up here.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New issue' })).toBeInTheDocument();
  });

  it('SkeletonRows draws the list’s shape and says "Loading" once', () => {
    render(<SkeletonRows count={3} />);
    const list = screen.getByRole('list', { name: 'Loading' });
    expect(list).toHaveAttribute('aria-busy', 'true');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
  });
});

describe('CommandPalette', () => {
  it('is a named dialog whose items filter as you type and run on Enter', async () => {
    const user = userEvent.setup();
    const go = vi.fn<() => void>();
    render(
      <CommandPalette open onOpenChange={vi.fn<(open: boolean) => void>()} label="Search or run">
        <PaletteGroup label="Go to">
          <PaletteItem value="docket" title="Docket" onSelect={go} />
          <PaletteItem value="agents" title="Agents" />
        </PaletteGroup>
      </CommandPalette>,
    );
    const dialog = await screen.findByRole('dialog', { name: 'Search or run' });
    await user.type(within(dialog).getByRole('combobox'), 'dock');
    expect(within(dialog).queryByRole('option', { name: /Agents/ })).toBeNull();
    await user.keyboard('{Enter}');
    expect(go).toHaveBeenCalled();
  });
});

describe('layout', () => {
  it('SplitView shows the detail when one is open, else its placeholder', () => {
    const { rerender } = render(
      <SplitView aria-label="Decisions" open={false} list={<p>list</p>} detail={<p>detail</p>} placeholder={<p>Pick one</p>} />,
    );
    expect(screen.getByText('Pick one')).toBeInTheDocument();
    expect(screen.queryByText('detail')).toBeNull();
    rerender(<SplitView aria-label="Decisions" open list={<p>list</p>} detail={<p>detail</p>} />);
    expect(screen.getByText('detail')).toBeInTheDocument();
    expect(screen.getByText('list')).toBeInTheDocument();
  });

  it('KeyboardToolbar is a named toolbar, shown when told to always show', () => {
    render(
      <KeyboardToolbar aria-label="Properties" always>
        <button type="button">Board</button>
      </KeyboardToolbar>,
    );
    const bar = screen.getByRole('toolbar', { name: 'Properties' });
    expect(bar).toHaveAttribute('data-shown');
    expect(within(bar).getByRole('button', { name: 'Board' })).toBeInTheDocument();
  });
});

describe('Row accessory', () => {
  it('keeps a pressable row’s control outside its press target', () => {
    render(
      <Group>
        <Row
          title="Fix the date picker"
          render={<button type="button" aria-label="Fix the date picker" />}
          accessory={<button type="button">Actions</button>}
        />
      </Group>,
    );
    const row = screen.getByRole('button', { name: 'Fix the date picker' });
    const actions = screen.getByRole('button', { name: 'Actions' });
    expect(row.contains(actions)).toBe(false);
    expect(row.closest('li')?.contains(actions)).toBe(true);
  });
});

describe('FoldingGroup', () => {
  it('folds its rows away under a header that says whether it is open', async () => {
    const changed = vi.fn<(open: boolean) => void>();
    const { rerender } = render(
      <FoldingGroup header="Slack" count={2} open onOpenChange={changed}>
        <Row title="Work Slack" />
        <Row title="Team Slack" />
      </FoldingGroup>,
    );
    const header = screen.getByRole('button', { name: /Slack/ });
    expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('list', { name: /Slack/ })).toBeInTheDocument();
    await userEvent.click(header);
    expect(changed).toHaveBeenCalledWith(false);
    rerender(
      <FoldingGroup header="Slack" count={2} open={false} onOpenChange={changed}>
        <Row title="Work Slack" />
        <Row title="Team Slack" />
      </FoldingGroup>,
    );
    expect(header).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Work Slack')).not.toBeInTheDocument();
  });
});
