import * as stylex from '@stylexjs/stylex';
import { useState, type ReactNode } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHead,
  CardMeta,
  CardText,
  CardTitle,
  CheckboxRow,
  ChipGroup,
  ConfirmDialog,
  Count,
  Dialog,
  DialogActions,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Disclosure,
  Field,
  FieldDescription,
  FieldLabel,
  Glass,
  Icon,
  type IconName,
  Input,
  List,
  Menu,
  MenuContent,
  MenuContextTrigger,
  MenuItem,
  MenuItemIcon,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  Meter,
  Pill,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
  Progress,
  RadioCard,
  RadioGroup,
  RadioRow,
  Row,
  SearchField,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
  Skeleton,
  Switch,
  TabBar,
  TabBarItem,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  Tag,
  Textarea,
  toast,
  Tooltip,
  CommandPalette,
  EmptyState,
  Group,
  PaletteGroup,
  PaletteItem,
  SkeletonRows,
  SplitView,
  Status,
  SwitchRow,
  Tile,
} from '../index';
import { colors, radius, space, text } from '../tokens/tokens.stylex';
import { DockedSearchDemo, NavigationDemo, SearchDemo } from './navigation';
import { PHOTO } from './sample';

const styles = stylex.create({
  row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: space.md },
  stack: { display: 'grid', gap: space.lg },
  stage: (image: string) => ({
    display: 'grid',
    gap: space.lg,
    padding: space.xl,
    borderRadius: radius.lg,
    backgroundImage: image,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }),
  controls: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: space.lg,
    alignItems: 'center',
    fontSize: text.footnote,
    color: colors.muted,
  },
  control: { display: 'inline-flex', alignItems: 'center', gap: space.sm },
  note: { margin: 0, fontSize: text.footnote, color: colors.muted },
  context: {
    padding: space.xxl,
    borderRadius: radius.lg,
    backgroundColor: colors.panel,
    textAlign: 'center',
    color: colors.muted,
    userSelect: 'none',
  },
  narrow: { maxWidth: 420 },
  strip: { minWidth: 0, contain: 'inline-size', overflowX: 'auto', paddingBlock: space.md },
  face: { display: 'inline-flex', alignItems: 'center', gap: space.xs },
  count: { fontSize: text.caption, color: colors.muted, fontVariantNumeric: 'tabular-nums' },
});

const stage = stylex.props(styles.stage(`url("${PHOTO}")`));

function Toggle({ label, on, set }: { label: string; on: boolean; set: (on: boolean) => void }) {
  return (
    <span {...stylex.props(styles.control)}>
      <Switch checked={on} onCheckedChange={set} aria-label={label} />
      {label}
    </span>
  );
}

export interface Entry {
  id: string;
  title: string;
  parts: string;
  render: () => ReactNode;
}

function SegmentedDemo() {
  const [stretch, setStretch] = useState(true);
  const [floating, setFloating] = useState(true);
  const [four, setFour] = useState(false);
  const items = ['All', 'Approvals', 'Alerts', ...(four ? ['Muted'] : [])];
  return (
    <div {...stylex.props(styles.stack)}>
      <div {...stylex.props(styles.controls)}>
        <Toggle label="Full width" on={stretch} set={setStretch} />
        <Toggle label="Glass" on={floating} set={setFloating} />
        <Toggle label="Four segments" on={four} set={setFour} />
      </div>
      <div {...stage}>
        <SegmentedControl aria-label="Filter" defaultValue="all" glass={floating} stretch={stretch} data-test="full">
          {items.map((i) => (
            <SegmentedControlItem key={i} value={i.toLowerCase()}>
              {i}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      <SegmentedControl aria-label="View" defaultValue="list" data-test="intrinsic">
        <SegmentedControlItem value="list">List</SegmentedControlItem>
        <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
        <SegmentedControlItem value="board">Board</SegmentedControlItem>
      </SegmentedControl>
      <p {...stylex.props(styles.note)}>Tap a segment, use the arrow keys, or press the selected one and drag it.</p>
    </div>
  );
}

const VIEWS: [value: string, label: string, icon: IconName, count?: number][] = [
  ['work', 'Work', 'home', 2],
  ['inbox', 'Inbox', 'inbox', 14],
  ['alerts', 'Alerts', 'bell'],
  ['people', 'People', 'people', 3],
  ['archive', 'Archive', 'archive'],
  ['settings', 'Settings', 'gear'],
];

// tabs whose labels carry an icon and a count, in a row that scrolls sideways when it's wider than the page
function ScrollingTabs() {
  return (
    <div {...stylex.props(styles.strip)}>
      <Tabs defaultValue="work">
        <TabsList aria-label="Views" data-test="scrolling" style={{ maxWidth: 'none' }}>
          {VIEWS.map(([value, label, icon, count]) => (
            <TabsTab key={value} value={value}>
              <span {...stylex.props(styles.face)}>
                <Icon name={icon} size={16} />
                {label}
                {count !== undefined && <span {...stylex.props(styles.count)}>{count}</span>}
              </span>
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
}

function ToastDemo() {
  return (
    <div {...stylex.props(styles.row)}>
      <Button variant="tinted" onClick={() => toast('Saved', { description: 'Your changes are live.' })}>
        Toast
      </Button>
      <Button
        variant="tinted"
        onClick={() => toast.success('Approved', { description: 'Invoice #2041 goes out in 6 s.', action: { label: 'Undo' } })}
      >
        With action
      </Button>
      <Button variant="tinted" onClick={() => toast.error('Deploy failed', { description: 'worker-03 ran out of memory.' })}>
        Error
      </Button>
    </div>
  );
}

function ConfirmDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="danger"
        onClick={() => {
          setOpen(true);
        }}
      >
        Delete agent…
      </Button>
      <ConfirmDialog
        open={open}
        title="Delete Scout?"
        text="Its history and schedules go with it."
        confirmLabel="Delete"
        destructive
        onAnswer={(ok) => {
          setOpen(false);
          if (ok) toast('Scout deleted');
        }}
      />
    </>
  );
}

export const ENTRIES: Entry[] = [
  {
    id: 'glass',
    title: 'Glass',
    parts: 'Glisse material behind any element',
    render: () => (
      <div {...stage}>
        <div {...stylex.props(styles.row)}>
          <Glass style={{ padding: 16, borderRadius: 22 }}>Regular glass: tint .74</Glass>
          <Glass weight="thick" style={{ padding: 16, borderRadius: 22 }}>
            Thick glass: tint .86
          </Glass>
        </div>
      </div>
    ),
  },
  {
    id: 'buttons',
    title: 'Buttons',
    parts: 'button',
    render: () => (
      <div {...stage}>
        <div {...stylex.props(styles.row)}>
          <Button variant="circle" aria-label="Back">
            <Icon name="back" />
          </Button>
          <Button>Glass pill</Button>
          <Button variant="filled">Filled</Button>
          <Button variant="tinted">Tinted</Button>
          <Button variant="danger">Delete</Button>
          <Button variant="circle" size="lg" aria-label="Search">
            <Icon name="search" />
          </Button>
        </div>
      </div>
    ),
  },
  { id: 'segmented', title: 'Segmented control', parts: 'segmented-control', render: () => <SegmentedDemo /> },
  { id: 'settings', title: 'Grouped lists', parts: 'Group, Row, SwitchRow, swipe', render: () => <SettingsDemo /> },
  {
    id: 'states',
    title: 'States and feedback',
    parts: 'Status, Count, Button states, EmptyState, SkeletonRows',
    render: () => <StatesDemo />,
  },
  { id: 'palette', title: 'Command palette', parts: 'command (combobox and listbox)', render: () => <PaletteDemo /> },
  { id: 'split-view', title: 'Split view', parts: 'SplitView', render: () => <SplitDemo /> },
  {
    id: 'tabs',
    title: 'Tabs',
    parts: 'tabs',
    render: () => (
      <div {...stylex.props(styles.stack)}>
        <Tabs defaultValue="running">
          <TabsList aria-label="Agents">
            <TabsTab value="running">Running</TabsTab>
            <TabsTab value="waiting">Waiting on you</TabsTab>
            <TabsTab value="done">Done</TabsTab>
          </TabsList>
          <TabsPanel value="running">Three agents are working.</TabsPanel>
          <TabsPanel value="waiting">Scout needs a budget.</TabsPanel>
          <TabsPanel value="done">Nothing finished today yet.</TabsPanel>
        </Tabs>
        <Tabs defaultValue="day">
          <TabsList aria-label="Range" stretch data-test="stretch">
            <TabsTab value="day">Day</TabsTab>
            <TabsTab value="week">Week</TabsTab>
            <TabsTab value="quarter">Quarter</TabsTab>
          </TabsList>
        </Tabs>
        <Tabs defaultValue="general" orientation="vertical">
          <TabsList aria-label="Settings">
            <TabsTab value="general">General</TabsTab>
            <TabsTab value="alerts">Alerts</TabsTab>
            <TabsTab value="people">People</TabsTab>
          </TabsList>
          <TabsPanel value="general">General settings.</TabsPanel>
          <TabsPanel value="alerts">Alert settings.</TabsPanel>
          <TabsPanel value="people">Who can approve.</TabsPanel>
        </Tabs>
        <ScrollingTabs />
      </div>
    ),
  },
  {
    id: 'tab-bar',
    title: 'Tab bar',
    parts: 'tabs',
    render: () => (
      <div {...stylex.props(styles.stack)}>
        <div {...stage}>
          <TabBar aria-label="Sections" defaultValue="home" data-test="icons">
            <TabBarItem value="home" icon={<Icon name="home" />}>
              Home
            </TabBarItem>
            <TabBarItem value="search" icon={<Icon name="search" />}>
              Search
            </TabBarItem>
            <TabBarItem value="library" icon={<Icon name="library" />}>
              Library
            </TabBarItem>
          </TabBar>
          <TabBar aria-label="Range" defaultValue="week" data-test="labels">
            <TabBarItem value="day">Day</TabBarItem>
            <TabBarItem value="week">Week</TabBarItem>
            <TabBarItem value="month">Month</TabBarItem>
          </TabBar>
        </div>
        <div {...stage}>
          <TabBar aria-label="Hub" defaultValue="home" data-test="badges">
            <TabBarItem value="home" icon={<Icon name="home" />}>
              Home
            </TabBarItem>
            <TabBarItem value="needs" icon={<Icon name="inbox" />} badge={3}>
              Needs you
            </TabBarItem>
            <TabBarItem value="agents" icon={<Icon name="bot" />} badge={12}>
              Agents
            </TabBarItem>
            <TabBarItem value="alerts" icon={<Icon name="bell" />} badge>
              Alerts
            </TabBarItem>
          </TabBar>
        </div>
        <p {...stylex.props(styles.note)}>
          Tap a tab, use the arrow keys, or hold the selection and drag it. A badge is read with its tab: “Needs you, 3”.
        </p>
      </div>
    ),
  },
  {
    id: 'menu',
    title: 'Menu and context menu',
    parts: 'menu',
    render: () => (
      <div {...stylex.props(styles.stack)}>
        <div {...stage}>
          <Menu>
            <MenuTrigger aria-label="More">
              <Icon name="more" />
            </MenuTrigger>
            <MenuContent align="start">
              <MenuItem>
                Share
                <MenuItemIcon>
                  <Icon name="share" />
                </MenuItemIcon>
              </MenuItem>
              <MenuItem>
                Archive
                <MenuItemIcon>
                  <Icon name="archive" />
                </MenuItemIcon>
              </MenuItem>
              <MenuSeparator />
              <MenuItem destructive>
                Delete
                <MenuItemIcon>
                  <Icon name="trash" />
                </MenuItemIcon>
              </MenuItem>
            </MenuContent>
          </Menu>
        </div>
        <Menu>
          <MenuContextTrigger tabIndex={0} {...stylex.props(styles.context)}>
            Right-click or long-press here
          </MenuContextTrigger>
          <MenuContent>
            <MenuItem>Approve</MenuItem>
            <MenuItem>Snooze 1 hour</MenuItem>
            <MenuSeparator />
            <MenuItem destructive>Decline</MenuItem>
          </MenuContent>
        </Menu>
      </div>
    ),
  },
  {
    id: 'sheet',
    title: 'Sheet',
    parts: 'drawer',
    render: () => (
      <div {...stylex.props(styles.row)}>
        <Sheet>
          <SheetTrigger variant="filled">Open decision</SheetTrigger>
          <SheetContent>
            <SheetTitle>Book the offsite venue?</SheetTitle>
            <SheetDescription>Harbour Hall, 12 March, €3,400 for 18 people.</SheetDescription>
            <SheetClose variant="filled">Book it</SheetClose>
            <SheetClose variant="tinted">Not now</SheetClose>
          </SheetContent>
        </Sheet>
      </div>
    ),
  },
  {
    id: 'dialog',
    title: 'Dialog and confirm',
    parts: 'dialog, alert-dialog',
    render: () => (
      <div {...stylex.props(styles.row)}>
        <Dialog>
          <DialogTrigger variant="tinted">Rename agent</DialogTrigger>
          <DialogContent>
            <DialogTitle>Rename agent</DialogTitle>
            <DialogDescription>The new name shows everywhere the agent does.</DialogDescription>
            <Input aria-label="Name" defaultValue="Scout" />
            <DialogActions>
              <DialogClose>Cancel</DialogClose>
              <DialogClose variant="filled">Save</DialogClose>
            </DialogActions>
          </DialogContent>
        </Dialog>
        <ConfirmDemo />
      </div>
    ),
  },
  { id: 'toast', title: 'Toast', parts: 'toast', render: () => <ToastDemo /> },
  {
    id: 'popover',
    title: 'Popover and tooltip',
    parts: 'popover, tooltip',
    render: () => (
      <div {...stylex.props(styles.row)}>
        <Popover>
          <PopoverTrigger variant="tinted">Why am I asked?</PopoverTrigger>
          <PopoverContent>
            <PopoverTitle>Payments over €1,000</PopoverTitle>
            <PopoverDescription>Your workspace asks for an OK before any payment over €1,000 goes out.</PopoverDescription>
          </PopoverContent>
        </Popover>
        <Tooltip tip="Archive">
          <Button variant="circle" aria-label="Archive">
            <Icon name="archive" />
          </Button>
        </Tooltip>
      </div>
    ),
  },
  {
    id: 'choices',
    title: 'Switch, checkbox, radio, chips',
    parts: 'switch, checkbox, radio, toggle',
    render: () => <Choices />,
  },
  {
    id: 'navigation',
    title: 'Top bar and back button',
    parts: 'button, input',
    render: () => <NavigationDemo />,
  },
  {
    id: 'search',
    title: 'Expanding search',
    parts: 'input, button',
    render: () => <SearchDemo />,
  },
  {
    id: 'search-dock',
    title: 'Docked search',
    parts: 'input, button',
    render: () => <DockedSearchDemo />,
  },
  {
    id: 'fields',
    title: 'Fields and search',
    parts: 'field, input, textarea, select',
    render: () => (
      <div {...stylex.props(styles.stack, styles.narrow)}>
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input placeholder="Scout" />
          <FieldDescription>Shown in every list.</FieldDescription>
        </Field>
        <Field>
          <FieldLabel>Instructions</FieldLabel>
          <Textarea placeholder="Ask for three quotes, then wait for my budget." />
        </Field>
        <Select defaultValue="15">
          <SelectTrigger aria-label="Refresh every" />
          <SelectContent>
            <SelectItem value="5">Every 5 seconds</SelectItem>
            <SelectItem value="15">Every 15 seconds</SelectItem>
            <SelectItem value="60">Every minute</SelectItem>
          </SelectContent>
        </Select>
        <SearchField aria-label="Search" placeholder="Search" />
        <div {...stage}>
          <SearchField glass aria-label="Search on glass" placeholder="Search" />
        </div>
      </div>
    ),
  },
  {
    id: 'content',
    title: 'Cards, lists and status',
    parts: 'avatar, progress, meter, collapsible',
    render: () => (
      <div {...stylex.props(styles.stack, styles.narrow)}>
        <Card>
          <CardHead>
            <Pill tone="accent" dot>
              Approval
            </Pill>
            <CardMeta>Courier · 2 min</CardMeta>
          </CardHead>
          <CardTitle>Send invoice #2041?</CardTitle>
          <CardText>€1,240.00 to Northwind Traders.</CardText>
          <div {...stylex.props(styles.row)}>
            <Pill tone="ok">Working</Pill>
            <Pill tone="warn">Slow</Pill>
            <Pill tone="bad">Stuck</Pill>
            <Pill tone="info">Shared</Pill>
            <Badge label="3 waiting">3</Badge>
            <Count n={12} />
            <Tag>v2.4.1</Tag>
          </div>
        </Card>
        <List aria-label="People">
          <Row
            icon={<Avatar name="Robin Park" size={30} />}
            title="Robin Park"
            detail="Design · online"
            trailing={<Icon name="forward" />}
          />
          <Row icon={<Icon name="bell" />} iconColor="#d1281f" title="Alerts" trailing="On" last />
        </List>
        <Card>
          <Meter value={91} label="build-02 disk" />
          <Progress value={64} label="Nightly backup" />
          <Disclosure summary="Details">The backup started at 02:00 and is 64% done.</Disclosure>
        </Card>
        <Card>
          <Skeleton width="60%" />
          <Skeleton />
          <Skeleton width="80%" />
        </Card>
      </div>
    ),
  },
  {
    id: 'chip-menu',
    title: 'A chip menu in a list',
    parts: 'menu',
    render: () => <ChipMenuDemo />,
  },
];

const MODES = ['Show', 'Hide while presenting', 'Always hide'];

// A row's setting picked from a chip's menu, which opens over the rows below it.
function ChipMenuDemo() {
  const [mode, setMode] = useState('Show');
  return (
    <div {...stylex.props(styles.stack, styles.narrow)}>
      <Group header="Overview">
        <Row
          title="Needs you"
          trailing={
            <Menu>
              <MenuTrigger variant="gray" size="sm" aria-label={`Needs you: ${mode}`}>
                {mode}
              </MenuTrigger>
              <MenuContent align="start">
                <MenuRadioGroup value={mode} onValueChange={setMode}>
                  {MODES.map((m) => (
                    <MenuRadioItem key={m} value={m} closeOnSelect>
                      {m}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
          }
        />
        {['Agents', 'Services', 'Storage', 'Backups'].map((item) => (
          <Row key={item} title={item} value="Shown" />
        ))}
      </Group>
    </div>
  );
}

function SettingsDemo() {
  const [on, setOn] = useState(true);
  return (
    <div {...stylex.props(styles.stack, styles.narrow)}>
      <Group header="Notifications" footer="A footnote explains the group in one or two lines.">
        <SwitchRow
          icon={
            <Tile>
              <Icon name="bell" />
            </Tile>
          }
          title="Approvals"
          detail="Each one asks before it goes"
          checked={on}
          onCheckedChange={setOn}
        />
        <Row
          icon={
            <Tile tone="warn">
              <Icon name="clock" />
            </Tile>
          }
          title="Quiet hours"
          value="22:00–07:00"
          chevron
          swipe={{
            trailing: [{ label: 'Later', icon: <Icon name="clock" />, tone: 'warn', onAction: () => toast('Moved to later') }],
          }}
        />
        <Row
          title="Backups"
          value="Daily"
          swipe={{
            trailing: [{ label: 'Pause', icon: <Icon name="clock" />, tone: 'warn', onAction: () => toast('Paused') }],
            hover: false,
          }}
        />
        <Row title="Syncing" loading />
        <Row variant="destructive" title="Turn all off" />
      </Group>
      <p {...stylex.props(styles.note)}>On a phone, swipe the second row left.</p>
    </div>
  );
}

function StatesDemo() {
  return (
    <div {...stylex.props(styles.stack, styles.narrow)}>
      <div {...stylex.props(styles.row)}>
        <Status tone="ok">Healthy</Status>
        <Status tone="info" live>
          Working
        </Status>
        <Status tone="warn" toned>
          Needs you
        </Status>
        <Status tone="bad">Offline</Status>
        <Count n={3} capsule label="3 waiting" />
      </div>
      <div {...stylex.props(styles.row)}>
        <Button variant="filled">Send</Button>
        <Button variant="gray">Change…</Button>
        <Button variant="destructive">Decline</Button>
        <Button variant="filled" loading>
          Send
        </Button>
      </div>
      <Card>
        <EmptyState icon={<Icon name="check" />} tone="ok" title="You're all caught up">
          New asks show up here.
        </EmptyState>
      </Card>
      <SkeletonRows count={3} />
    </div>
  );
}

function PaletteDemo() {
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
  };
  return (
    <div {...stage}>
      <Button
        onClick={() => {
          setOpen(true);
        }}
      >
        <Icon name="search" /> Search or run…
      </Button>
      <CommandPalette open={open} onOpenChange={setOpen} label="Search or run">
        <PaletteGroup label="Go to">
          <PaletteItem value="inbox" title="Inbox" icon={<Icon name="inbox" />} onSelect={close} />
          <PaletteItem value="people" title="People" icon={<Icon name="people" />} onSelect={close} />
        </PaletteGroup>
        <PaletteGroup label="Make">
          <PaletteItem
            value="new task"
            title="New task"
            icon={<Icon name="plus" />}
            onSelect={() => {
              close();
              toast('Task added');
            }}
          />
        </PaletteGroup>
      </CommandPalette>
    </div>
  );
}

function SplitDemo() {
  const items = ['Send invoice #2041?', 'Reply to Robin', 'Approve the release'];
  const [picked, setPicked] = useState(items[0] ?? '');
  return (
    <SplitView
      aria-label="Requests"
      open
      list={
        <List aria-label="Requests">
          {items.map((t) => (
            <Row
              key={t}
              title={t}
              aria-current={t === picked ? 'true' : undefined}
              render={
                <button
                  type="button"
                  aria-label={t}
                  onClick={() => {
                    setPicked(t);
                  }}
                />
              }
            />
          ))}
        </List>
      }
      detail={
        <Card>
          <CardTitle>{picked}</CardTitle>
          <CardText>The open item, beside its list on a desktop; on a phone it takes the screen.</CardText>
        </Card>
      }
    />
  );
}

function Choices() {
  const [chips, setChips] = useState<string[]>(['open']);
  return (
    <div {...stylex.props(styles.stack, styles.narrow)}>
      <div {...stylex.props(styles.row)}>
        <Switch aria-label="Notifications" defaultChecked />
        <CheckboxRow defaultChecked>Approvals</CheckboxRow>
        <CheckboxRow>Finished runs</CheckboxRow>
      </div>
      <RadioGroup defaultValue="hour" aria-label="Snooze for">
        <RadioRow value="hour">An hour</RadioRow>
        <RadioRow value="day">Until tomorrow</RadioRow>
      </RadioGroup>
      <RadioGroup defaultValue="ask" aria-label="Payments">
        <RadioCard value="ask" title="Ask me" help="Every payment waits for your OK." />
        <RadioCard value="limit" title="Up to €1,000" help="Larger ones still ask." />
      </RadioGroup>
      <ChipGroup
        aria-label="State"
        value={chips}
        onValueChange={setChips}
        options={[
          { value: 'open', label: 'Open', count: 4 },
          { value: 'snoozed', label: 'Snoozed', count: 2 },
          { value: 'done', label: 'Done', count: 18 },
        ]}
      />
    </div>
  );
}
