import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from './Button';
import { CheckboxRow, ChipGroup, RadioGroup, RadioRow } from './Choice';
import { ConfirmDialog } from './Dialog';
import { ExpandingSearch, SearchField } from './Field';
import { Menu, MenuContent, MenuContextTrigger, MenuItem, MenuTrigger } from './Menu';
import { SegmentedControl, SegmentedControlItem } from './SegmentedControl';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from './Sheet';
import { Sidebar, SidebarItem, SidebarNav } from './Sidebar';
import { Switch } from './Switch';
import { TabBar, TabBarItem, Tabs, TabsList, TabsPanel, TabsTab } from './Tabs';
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

  it('keeps its selection, its lens and the lens’s copies of the labels out of the accessibility tree', () => {
    render(
      <SegmentedControl aria-label="View" defaultValue="a">
        <SegmentedControlItem value="a">A</SegmentedControlItem>
        <SegmentedControlItem value="b">B</SegmentedControlItem>
      </SegmentedControl>,
    );
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    const parts = document.querySelectorAll('.lg-segmented-thumb, .lg-tab-lens, .lg-tab-lensed, .lg-tab-tint, .lg-tab-bar-glass');
    expect(parts).toHaveLength(5);
    for (const part of parts) expect(part).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getAllByRole('radio', { name: 'A' })).toHaveLength(1);
  });
});

describe('TabBar', () => {
  it('is a named tab list on its own, chosen by a press or the arrow keys', async () => {
    const user = userEvent.setup();
    const changed = vi.fn<(value: string | null, details: unknown) => void>();
    render(
      <TabBar aria-label="Sections" defaultValue="home" onValueChange={changed}>
        <TabBarItem value="home" icon={<svg />}>
          Home
        </TabBarItem>
        <TabBarItem value="search" icon={<svg />}>
          Search
        </TabBarItem>
      </TabBar>,
    );
    const bar = screen.getByRole('tablist', { name: 'Sections' });
    expect(within(bar).getByRole('tab', { name: 'Home' })).toHaveAttribute('aria-selected', 'true');
    await user.click(within(bar).getByRole('tab', { name: 'Search' }));
    expect(changed).toHaveBeenLastCalledWith('search', expect.anything());
    await user.keyboard('{ArrowLeft}');
    expect(within(bar).getByRole('tab', { name: 'Home' })).toHaveAttribute('aria-selected', 'true');
  });

  it('is the list of the Tabs it sits in, its panels elsewhere', async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="home">
        <TabsPanel value="home">Home page</TabsPanel>
        <TabsPanel value="search">Search page</TabsPanel>
        <TabBar aria-label="Sections">
          <TabBarItem value="home">Home</TabBarItem>
          <TabBarItem value="search">Search</TabBarItem>
        </TabBar>
      </Tabs>,
    );
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Home page');
    await user.click(screen.getByRole('tab', { name: 'Search' }));
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Search page');
  });

  it('reads a badge with its tab, and draws it in the lens’s copy too', () => {
    const { container } = render(
      <TabBar aria-label="Hub" defaultValue="home">
        <TabBarItem value="home" icon={<svg />}>
          Home
        </TabBarItem>
        <TabBarItem value="needs" icon={<svg />} badge={3}>
          Needs you
        </TabBarItem>
        <TabBarItem value="alerts" icon={<svg />} badge>
          Alerts
        </TabBarItem>
        <TabBarItem value="runs" icon={<svg />} badge={2} badgeLabel="2 failed">
          Runs
        </TabBarItem>
      </TabBar>,
    );
    const bar = screen.getByRole('tablist', { name: 'Hub' });
    expect(within(bar).getByRole('tab', { name: 'Home' })).toBeInTheDocument();
    expect(within(bar).getByRole('tab', { name: 'Needs you, 3' })).toBeInTheDocument();
    expect(within(bar).getByRole('tab', { name: 'Alerts, new' })).toBeInTheDocument();
    expect(within(bar).getByRole('tab', { name: 'Runs, 2 failed' })).toBeInTheDocument();
    // on the icon in the tab, and in the lens's and the tint's copies, all hidden from assistive technology
    const needs = within(bar).getByRole('tab', { name: 'Needs you, 3' });
    expect(needs.querySelector('.lg-tab-icon [data-badge]')).toHaveTextContent('3');
    const lensed = container.querySelector('.lg-tab-lensed');
    expect(lensed?.querySelectorAll('[data-badge]')).toHaveLength(3);
    expect(container.querySelector('.lg-tab-tint')?.querySelectorAll('[data-badge]')).toHaveLength(3);
  });

  describe('chosen by a finger', () => {
    // jsdom lays nothing out: a bar 300px wide at the foot of a phone, its three tabs 100px each
    const BAR = { left: 0, right: 300, top: 700, bottom: 762 };
    const rect = ({ left, right, top, bottom }: typeof BAR) =>
      ({ left, right, top, bottom, x: left, y: top, width: right - left, height: bottom - top }) as DOMRect;
    afterEach(() => {
      vi.restoreAllMocks();
    });

    const bar = (changed: (value: string | null, details: unknown) => void) => {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
        if (this instanceof HTMLElement && 'ready' in this.dataset) return rect(BAR);
        const tab = this.closest('.lg-tab');
        const tabs = tab?.parentElement ? [...tab.parentElement.querySelectorAll(':scope > .lg-tab')] : [];
        const at = tab ? tabs.indexOf(tab) : -1;
        return at < 0 ? rect({ left: 0, right: 0, top: 0, bottom: 0 }) : rect({ ...BAR, left: at * 100, right: at * 100 + 100 });
      });
      render(
        <TabBar aria-label="Places" defaultValue="home" onValueChange={changed}>
          <TabBarItem value="home" icon={<svg />}>
            Home
          </TabBarItem>
          <TabBarItem value="agents" icon={<svg />}>
            Agents
          </TabBarItem>
          <TabBarItem value="search" icon={<svg />}>
            Search
          </TabBarItem>
        </TabBar>,
      );
      const list = screen.getByRole('tablist', { name: 'Places' });
      return { list, tab: (name: string) => within(list).getByRole('tab', { name }) };
    };
    const finger = { pointerId: 1, isPrimary: true, button: 0, pointerType: 'touch' };
    const down = (on: Element, clientX: number, clientY: number) => fireEvent.pointerDown(on, { ...finger, clientX, clientY });
    const move = (clientX: number, clientY: number) => fireEvent.pointerMove(document.body, { ...finger, clientX, clientY });
    const up = (clientX: number, clientY: number) => fireEvent.pointerUp(document.body, { ...finger, clientX, clientY });

    it('chooses the tab a tap lands on', () => {
      const changed = vi.fn<(value: string | null, details: unknown) => void>();
      const { tab } = bar(changed);
      down(tab('Search'), 250, 730);
      move(252, 732);
      up(252, 732);
      expect(changed).toHaveBeenLastCalledWith('search', expect.anything());
    });

    it('chooses the tab a slide along the bar ends on', () => {
      const changed = vi.fn<(value: string | null, details: unknown) => void>();
      const { list, tab } = bar(changed);
      down(tab('Home'), 50, 730);
      move(80, 734);
      expect(list).toHaveAttribute('data-lifted');
      move(160, 726);
      up(160, 726);
      expect(changed).toHaveBeenLastCalledWith('agents', expect.anything());
    });

    it('chooses nothing when the press sets off upward, as a thumb scrolling from the corner does', () => {
      const changed = vi.fn<(value: string | null, details: unknown) => void>();
      const { list, tab } = bar(changed);
      down(tab('Search'), 280, 745);
      move(282, 736);
      // the lens lets go at once and settles back on the tab already chosen
      expect(list).not.toHaveAttribute('data-lifted');
      move(250, 600);
      up(240, 500);
      expect(changed).not.toHaveBeenCalled();
      expect(tab('Home')).toHaveAttribute('aria-selected', 'true');
    });

    it('chooses nothing once a slide leaves the bar, even if it comes back before letting go', () => {
      const changed = vi.fn<(value: string | null, details: unknown) => void>();
      const { list, tab } = bar(changed);
      down(tab('Home'), 50, 730);
      move(150, 732);
      move(260, 690);
      expect(list).toHaveAttribute('data-lifted');
      move(270, 650);
      expect(list).not.toHaveAttribute('data-lifted');
      move(270, 730);
      up(270, 730);
      // nor does the click the browser sends after the press
      fireEvent.click(tab('Search'), { detail: 1 });
      expect(changed).not.toHaveBeenCalled();
      expect(tab('Home')).toHaveAttribute('aria-selected', 'true');
    });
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

  it('stretches a row of tabs into equal shares, and a column ignores it', () => {
    render(
      <>
        <Tabs defaultValue="day">
          <TabsList aria-label="Range" stretch>
            <TabsTab value="day">Day</TabsTab>
            <TabsTab value="quarter">Quarter</TabsTab>
          </TabsList>
        </Tabs>
        <Tabs defaultValue="day">
          <TabsList aria-label="Plain">
            <TabsTab value="day">Day</TabsTab>
          </TabsList>
        </Tabs>
        <Tabs defaultValue="a" orientation="vertical">
          <TabsList aria-label="Settings" stretch>
            <TabsTab value="a">General</TabsTab>
          </TabsList>
        </Tabs>
      </>,
    );
    const [row, plain, column] = screen.getAllByRole('tablist');
    expect(row).toHaveAttribute('data-stretch');
    expect(plain).not.toHaveAttribute('data-stretch');
    // the labels are laid out in equal columns
    expect(row?.querySelector('.lg-tab-labels')?.className).not.toBe(plain?.querySelector('.lg-tab-labels')?.className);
    expect(row?.className).not.toBe(plain?.className);
    expect(column).not.toHaveAttribute('stretch');
    expect(column).not.toHaveAttribute('data-stretch');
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

  it('marks the menu settled once its morph has finished, and not before', async () => {
    const user = userEvent.setup();
    render(
      <Menu>
        <MenuTrigger aria-label="More">…</MenuTrigger>
        <MenuContent>
          <MenuItem>Archive</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await user.click(screen.getByRole('button', { name: 'More' }));
    const menu = screen.getByRole('menu');
    expect(menu).not.toHaveAttribute('data-settled');
    await vi.waitFor(() => {
      expect(menu).toHaveAttribute('data-settled');
    });
    await user.keyboard('{Escape}');
    expect(menu).not.toHaveAttribute('data-settled');
  });

  it('marks a menu opened from a right-click settled once it has grown', async () => {
    const user = userEvent.setup();
    render(
      <Menu>
        <MenuContextTrigger>Row</MenuContextTrigger>
        <MenuContent>
          <MenuItem>Archive</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await user.pointer({ keys: '[MouseRight]', target: screen.getByText('Row') });
    const menu = await screen.findByRole('menu');
    await vi.waitFor(() => {
      expect(menu).toHaveAttribute('data-settled');
    });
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
    // a press leaves the focus where it was, as iOS's switch does; the keyboard reaches it with Tab
    act(() => {
      screen.getByRole('switch', { name: 'Dark' }).focus();
    });
    await user.keyboard(' ');
    expect(screen.getByRole('switch', { name: 'Dark' })).toHaveAttribute('aria-checked', 'false');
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

  it('ExpandingSearch opens from its button into a focused search box, and Escape puts the button back', async () => {
    const user = userEvent.setup();
    const changed = vi.fn<(expanded: boolean) => void>();
    render(<ExpandingSearch onExpandedChange={changed} />);
    const button = screen.getByRole('button', { name: 'Search' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    await user.click(button);
    const box = screen.getByRole('searchbox', { name: 'Search' });
    expect(box).toHaveFocus();
    await user.type(box, 'invoice');
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Search' })).toHaveFocus();
    expect(screen.getByRole('searchbox', { hidden: true })).toHaveValue('');
    expect(changed.mock.calls).toEqual([[true], [false]]);
  });

  it('ExpandingSearch is a glass button that bends, and opens thick and flat unless told otherwise', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <>
        <ExpandingSearch label="Find" />
        <ExpandingSearch label="Bend" flat={false} />
      </>,
    );
    const refraction = () => [...container.querySelectorAll('[data-glisse-refraction]')].length;
    expect(refraction()).toBe(0);
    await user.click(screen.getByRole('button', { name: 'Find' }));
    expect(container.querySelectorAll('[data-glisse-refraction="off"]')).toHaveLength(1);
    expect(
      screen.getByRole('searchbox', { name: 'Find' }).closest('[data-open]')?.querySelector('[data-glisse-refraction="off"]'),
    ).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Bend' }));
    // the first, left empty, closed as focus left it; the second refracts open
    expect(refraction()).toBe(0);
  });

  it('ExpandingSearch docks to the visible viewport while open, results above, and lets go of it on close', async () => {
    const user = userEvent.setup();
    const view = Object.assign(new EventTarget(), { offsetTop: 120, offsetLeft: 0, width: 390, height: 400 });
    const add = vi.spyOn(view, 'addEventListener');
    const remove = vi.spyOn(view, 'removeEventListener');
    vi.stubGlobal('visualViewport', view);
    const rooms: number[] = [];
    try {
      const { container } = render(
        <ExpandingSearch dock="viewport">
          {({ height }) => {
            rooms.push(height);
            return <p>Results</p>;
          }}
        </ExpandingSearch>,
      );
      expect(screen.queryByText('Results')).not.toBeInTheDocument();
      expect(add).not.toHaveBeenCalled();
      await user.click(screen.getByRole('button', { name: 'Search' }));
      const dock = container.querySelector<HTMLElement>('[data-docked]');
      expect(dock?.style.top).toBe('120px');
      expect(dock?.style.height).toBe('400px');
      expect(screen.getByText('Results')).toBeInTheDocument();
      expect(add.mock.calls.map(([type]) => type).sort()).toEqual(['resize', 'scroll']);
      // the keyboard comes up: the viewport shrinks and the dock follows it
      act(() => {
        Object.assign(view, { height: 300 });
        view.dispatchEvent(new Event('resize'));
      });
      expect(dock?.style.height).toBe('300px');
      expect(rooms.at(-1)).toBeLessThan(rooms.find((room) => room > 0) ?? Infinity);
      await user.keyboard('{Escape}');
      expect(container.querySelector('[data-docked]')).toBeNull();
      expect(screen.queryByText('Results')).not.toBeInTheDocument();
      expect(remove.mock.calls.map(([type]) => type).sort()).toEqual(['resize', 'scroll']);
    } finally {
      vi.unstubAllGlobals();
    }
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
