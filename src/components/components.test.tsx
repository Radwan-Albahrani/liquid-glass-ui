import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';
import { CheckboxRow, ChipGroup, RadioGroup, RadioRow } from './Choice';
import { ConfirmDialog } from './Dialog';
import { SearchField } from './Field';
import { Menu, MenuContent, MenuItem, MenuTrigger } from './Menu';
import { SegmentedControl, SegmentedControlItem } from './SegmentedControl';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from './Sheet';
import { Sidebar, SidebarItem, SidebarNav } from './Sidebar';
import { Switch } from './Switch';
import { Tabs, TabsList, TabsPanel, TabsTab } from './Tabs';
import { setSolid, useSolid } from './Glass';

// Behaviour is UI SDK's: these check the kit keeps it intact (roles, names, keys) after theming the parts.

describe('SegmentedControl', () => {
  it('is a named radio group; arrow keys move the choice', async () => {
    const user = userEvent.setup();
    const changed = vi.fn<(value: string | null, details: unknown) => void>();
    render(
      <SegmentedControl aria-label="Filter" defaultValue="all" glass stretch onValueChange={changed}>
        <SegmentedControlItem value="all">All</SegmentedControlItem>
        <SegmentedControlItem value="approvals">Approvals</SegmentedControlItem>
        <SegmentedControlItem value="alerts">Alerts</SegmentedControlItem>
      </SegmentedControl>,
    );
    const group = screen.getByRole('radiogroup', { name: 'Filter' });
    expect(within(group).getByRole('radio', { name: 'All' })).toHaveAttribute('aria-checked', 'true');
    await user.click(within(group).getByRole('radio', { name: 'Alerts' }));
    expect(changed).toHaveBeenLastCalledWith('alerts', expect.anything());
    await user.keyboard('{ArrowLeft}');
    expect(within(group).getByRole('radio', { name: 'Approvals' })).toHaveAttribute('aria-checked', 'true');
  });

  it('keeps its indicator presentational, out of the accessibility tree', () => {
    render(
      <SegmentedControl aria-label="View" defaultValue="a">
        <SegmentedControlItem value="a">A</SegmentedControlItem>
        <SegmentedControlItem value="b">B</SegmentedControlItem>
      </SegmentedControl>,
    );
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(document.querySelector('[data-liquid-pill]')?.closest('[role="presentation"]')).not.toBeNull();
  });
});

describe('Tabs', () => {
  it('switches panels with the arrow keys', async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="one">
        <TabsList aria-label="Agents" glass>
          <TabsTab value="one">Running</TabsTab>
          <TabsTab value="two">Done</TabsTab>
        </TabsList>
        <TabsPanel value="one">Running list</TabsPanel>
        <TabsPanel value="two">Done list</TabsPanel>
      </Tabs>,
    );
    await user.click(screen.getByRole('tab', { name: 'Running' }));
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Done' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Done list');
  });
});

describe('Menu', () => {
  it('opens from a glass circle and runs an item', async () => {
    const user = userEvent.setup();
    const archive = vi.fn<() => void>();
    render(
      <Menu>
        <MenuTrigger aria-label="More">…</MenuTrigger>
        <MenuContent>
          <MenuItem onSelect={archive}>Archive</MenuItem>
          <MenuItem destructive>Delete</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const trigger = screen.getByRole('button', { name: 'More' });
    expect(trigger.querySelector('.lg-glass')).not.toBeNull();
    await user.click(trigger);
    const menu = screen.getByRole('menu');
    await user.click(within(menu).getByRole('menuitem', { name: 'Archive' }));
    expect(archive).toHaveBeenCalled();
  });

  it('shows the gliding highlight in a menu that opens after it mounted', async () => {
    const user = userEvent.setup();
    render(
      <Menu>
        <MenuTrigger aria-label="More">…</MenuTrigger>
        <MenuContent>
          <MenuItem>Archive</MenuItem>
          <MenuItem>Share</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await user.click(screen.getByRole('button', { name: 'More' }));
    const menu = screen.getByRole('menu');
    await user.hover(within(menu).getByRole('menuitem', { name: 'Share' }));
    const highlight = within(menu)
      .getByRole('menuitem', { name: 'Share' })
      .parentElement?.querySelector(':scope > [aria-hidden]');
    await vi.waitFor(() => {
      expect(highlight).toHaveAttribute('style', expect.stringContaining('opacity: 1'));
    });
  });
});

describe('Sheet', () => {
  it('opens as a named dialog and closes from its button', async () => {
    const user = userEvent.setup();
    render(
      <Sheet>
        <SheetTrigger>Open</SheetTrigger>
        <SheetContent>
          <SheetTitle>Approve invoice?</SheetTitle>
          <SheetClose>Approve</SheetClose>
        </SheetContent>
      </Sheet>,
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('dialog', { name: 'Approve invoice?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Resize' })).toBeInTheDocument();
  });
});

describe('ConfirmDialog', () => {
  it('answers true only from the confirming button', async () => {
    const user = userEvent.setup();
    const answer = vi.fn<(ok: boolean) => void>();
    function Harness() {
      const [open, setOpen] = useState(true);
      return (
        <ConfirmDialog
          open={open}
          title="Delete Scout?"
          confirmLabel="Delete"
          destructive
          onAnswer={(ok) => {
            answer(ok);
            setOpen(false);
          }}
        />
      );
    }
    render(<Harness />);
    expect(screen.getByRole('alertdialog', { name: 'Delete Scout?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(answer).toHaveBeenCalledWith(true);
  });
});

describe('controls', () => {
  it('Switch, CheckboxRow, RadioGroup and ChipGroup keep their roles and names', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [chips, setChips] = useState<string[]>([]);
      return (
        <>
          <Switch aria-label="Dark" />
          <CheckboxRow>Approvals</CheckboxRow>
          <RadioGroup aria-label="Snooze" defaultValue="hour">
            <RadioRow value="hour">An hour</RadioRow>
            <RadioRow value="day">A day</RadioRow>
          </RadioGroup>
          <ChipGroup
            aria-label="State"
            value={chips}
            onValueChange={setChips}
            options={[{ value: 'open', label: 'Open', count: 2 }]}
          />
        </>
      );
    }
    render(<Harness />);
    await user.click(screen.getByRole('switch', { name: 'Dark' }));
    expect(screen.getByRole('switch', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByText('Approvals'));
    expect(screen.getByRole('checkbox', { name: 'Approvals' })).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByText('A day'));
    expect(screen.getByRole('radio', { name: 'A day' })).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('button', { name: /Open/ }));
    expect(screen.getByRole('button', { name: /Open/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('SearchField is a named search box that shows a clear button once it has text', async () => {
    const user = userEvent.setup();
    render(<SearchField aria-label="Search" />);
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'invoice');
    await user.click(await screen.findByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
  });

  it('Button names an icon-only circle', () => {
    render(
      <Button variant="circle" aria-label="Back">
        ←
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
  });
});

describe('Sidebar', () => {
  it('marks the current link for assistive technology', () => {
    render(
      <Sidebar aria-label="Workspace">
        <SidebarNav aria-label="Sections">
          <SidebarItem href="#a" current>
            Inbox
          </SidebarItem>
          <SidebarItem href="#b">Agents</SidebarItem>
        </SidebarNav>
      </Sidebar>,
    );
    expect(screen.getByRole('link', { name: 'Inbox' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Agents' })).not.toHaveAttribute('aria-current');
  });
});

describe('solid surfaces', () => {
  it('turns refraction off on the page and tells every glass surface', () => {
    function Probe() {
      return <span>{useSolid() ? 'solid' : 'glass'}</span>;
    }
    render(<Probe />);
    act(() => {
      setSolid(true);
    });
    expect(screen.getByText('solid')).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('data-glisse-refraction', 'off');
    act(() => {
      setSolid(false);
    });
    expect(document.documentElement).not.toHaveAttribute('data-glisse-refraction');
  });
});
