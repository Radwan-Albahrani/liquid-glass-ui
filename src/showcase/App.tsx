import * as stylex from '@stylexjs/stylex';
import { useRef, useState, useSyncExternalStore } from 'react';
import {
  Avatar,
  backdrop,
  Button,
  Card,
  CheckboxRow,
  ChipGroup,
  ConfirmDialog,
  createSheetController,
  Dialog,
  DialogContent,
  DialogTitle,
  Disclosure,
  FloatingButton,
  Icon,
  LargeTitle,
  List,
  ListHeader,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  Meter,
  Pill,
  Progress,
  Row,
  ScrollEdge,
  SearchField,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  setSolid,
  setTheme,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetOutlet,
  SheetTitle,
  Sidebar,
  SidebarHeader,
  SidebarItem,
  SidebarLabel,
  SidebarNav,
  Skeleton,
  Switch,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  Toaster,
  toast,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSpacer,
  ToolbarTitle,
  TopBar,
  useShownTheme,
  useSolid,
} from '../index';
import { colors, font, radius, space, text } from '../tokens/tokens.stylex';
import { Feed } from './Feed';
import { FILTERS, ITEMS, matches, PHOTO, SECTIONS, type Item } from './sample';

const styles = stylex.create({
  page: {
    minHeight: '100dvh',
    paddingTop: 'calc(env(safe-area-inset-top) + 60px)',
    paddingInline: `max(${space.xl}, env(safe-area-inset-left))`,
    // room to scroll the last card clear of Safari's own bottom bar and the floating button
    paddingBottom: 120,
    display: 'grid',
    alignContent: 'start',
    gap: space.lg,
    backgroundColor: colors.bg,
  },
  titleButton: { display: 'inline-flex', alignItems: 'center', gap: space.sm },
  titleChevron: { display: 'inline-flex', fontSize: text.title3, color: colors.accent, marginTop: 4 },
  intro: { margin: 0, color: colors.muted, fontSize: text.subhead, paddingInline: space.xs },
  desk: { minHeight: '100dvh', backgroundColor: colors.bg },
  deskMain: {
    paddingLeft: 280,
    paddingRight: space.xxxl,
    paddingBottom: space.huge,
    display: 'grid',
    gap: space.xl,
    alignContent: 'start',
  },
  hero: {
    position: 'relative',
    height: 280,
    marginLeft: -280,
    marginRight: `calc(-1 * ${space.xxxl})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center 62%',
  },
  heroImage: (url: string) => ({ backgroundImage: url }),
  heroText: {
    position: 'absolute',
    left: 280,
    bottom: space.xxxl,
    margin: 0,
    color: '#ffffff',
    fontFamily: font.display,
    fontSize: text.large,
    fontWeight: 700,
    textShadow: '0 2px 14px rgb(0 0 0 / 0.35)',
  },
  deskBar: {
    position: 'fixed',
    zIndex: 20,
    top: space.md,
    left: 272,
    right: space.lg,
    display: 'flex',
    alignItems: 'center',
    gap: space.md,
  },
  search: { width: 240 },
  stack: { display: 'grid', gap: space.lg },
  sheetFacts: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr',
    gap: `${space.sm} ${space.xl}`,
    margin: 0,
    padding: space.xl,
    borderRadius: radius.md,
    backgroundColor: 'light-dark(rgb(255 255 255 / 0.6), rgb(255 255 255 / 0.06))',
    fontSize: text.subhead,
  },
  dt: { color: 'inherit', opacity: 0.75 },
  dd: { margin: 0, fontWeight: 600 },
  sheetButtons: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: space.md, marginTop: space.sm },
  quote: {
    margin: 0,
    padding: space.xl,
    borderRadius: radius.md,
    fontSize: text.body,
    lineHeight: 1.45,
    backgroundColor: 'light-dark(rgb(255 255 255 / 0.6), rgb(255 255 255 / 0.06))',
  },
  searchDialog: { display: 'grid', gap: space.lg },
});

const wide = () => matchMedia('(min-width: 900px)').matches;

function useWide() {
  return useSyncExternalStore(
    (listener) => {
      const q = matchMedia('(min-width: 900px)');
      q.addEventListener('change', listener);
      return () => {
        q.removeEventListener('change', listener);
      };
    },
    wide,
    () => false,
  );
}

const params = new URLSearchParams(location.search);

/** The More menu: page actions, plus the appearance switches (theme and solid surfaces). */
function MoreMenu({ size }: { size?: 'sm' | 'md' }) {
  const theme = useShownTheme();
  const solid = useSolid();
  return (
    <Menu defaultOpen={params.get('open') === 'more'}>
      <MenuTrigger variant="circle" size={size} aria-label="More" data-more="">
        <Icon name="more" />
      </MenuTrigger>
      <MenuContent align="end">
        <MenuItem onSelect={() => void toast.success('All marked as read')}>
          Mark all as read
          <MenuItemIcon>
            <Icon name="check" />
          </MenuItemIcon>
        </MenuItem>
        <MenuItem onSelect={() => void toast('Archived 4 items', { action: { label: 'Undo' } })}>
          Archive handled
          <MenuItemIcon>
            <Icon name="archive" />
          </MenuItemIcon>
        </MenuItem>
        <MenuSeparator />
        <MenuGroup>
          <MenuGroupLabel>Appearance</MenuGroupLabel>
          <MenuCheckboxItem
            value="dark"
            checked={theme === 'dark'}
            onCheckedChange={(on) => {
              setTheme(on ? 'dark' : 'light');
            }}
            closeOnSelect={false}
          >
            Dark
          </MenuCheckboxItem>
          <MenuCheckboxItem
            value="solid"
            checked={solid}
            onCheckedChange={(on) => {
              setSolid(on);
            }}
            closeOnSelect={false}
          >
            Solid surfaces
          </MenuCheckboxItem>
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
}

function Decision({
  item,
  onClose,
  controller,
}: {
  item: Item | null;
  onClose: () => void;
  controller: ReturnType<typeof createSheetController>;
}) {
  // the sheet keeps showing the last decision while it slides away
  const [shown, setShown] = useState(item);
  if (item && item !== shown) setShown(item);
  return (
    <Sheet
      open={!!item}
      controller={controller}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent>
        <SheetTitle>{shown?.title ?? 'Decision'}</SheetTitle>
        <SheetDescription>
          {shown?.who} asks for your OK · {shown?.when} ago
        </SheetDescription>
        <p {...stylex.props(styles.quote)}>{shown?.text}</p>
        <dl {...stylex.props(styles.sheetFacts)}>
          <dt {...stylex.props(styles.dt)}>Goes to</dt>
          <dd {...stylex.props(styles.dd)}>Northwind Traders</dd>
          <dt {...stylex.props(styles.dt)}>Through</dt>
          <dd {...stylex.props(styles.dd)}>Email, copied to you</dd>
          <dt {...stylex.props(styles.dt)}>Why you</dt>
          <dd {...stylex.props(styles.dd)}>Payments over €1,000 need an OK</dd>
        </dl>
        <div {...stylex.props(styles.sheetButtons)}>
          <SheetClose variant="tinted" action={() => void toast.error('Declined', { description: shown?.title })}>
            Decline
          </SheetClose>
          <SheetClose variant="filled" action={() => void toast.success('Approved', { description: shown?.title })}>
            Approve
          </SheetClose>
        </div>
        <Disclosure summary="What happens next">
          The message is held for six seconds with an Undo, then sent. You can change your mind until then.
        </Disclosure>
      </SheetContent>
    </Sheet>
  );
}

function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Search</DialogTitle>
        <div {...stylex.props(styles.searchDialog)}>
          <SearchField aria-label="Search everything" placeholder="Approvals, agents, people" />
          <ChipGroup
            aria-label="Search in"
            value={['all']}
            onValueChange={() => undefined}
            options={[
              { value: 'all', label: 'Everything' },
              { value: 'approvals', label: 'Approvals', count: 3 },
              { value: 'agents', label: 'Agents', count: 5 },
            ]}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Agents() {
  return (
    <Tabs defaultValue="running">
      <TabsList aria-label="Agents by state">
        <TabsTab value="running">Running</TabsTab>
        <TabsTab value="waiting">Waiting on you</TabsTab>
        <TabsTab value="done">Done</TabsTab>
      </TabsList>
      <TabsPanel value="running">
        <List aria-label="Running agents">
          <Row
            icon={<Icon name="bot" />}
            iconColor="#0062cc"
            title="Courier"
            detail="Filing invoices · step 3 of 5"
            trailing={
              <Pill tone="ok" dot>
                Working
              </Pill>
            }
          />
          <Row
            icon={<Icon name="bot" />}
            iconColor="#6b4fd8"
            title="Ledger"
            detail="Matching March · 212 items"
            trailing={
              <Pill tone="ok" dot>
                Working
              </Pill>
            }
          />
          <Row
            icon={<Icon name="bot" />}
            iconColor="#c2410c"
            title="Pipeline"
            detail="No update for 40 s"
            trailing={
              <Pill tone="warn" dot>
                Slow
              </Pill>
            }
            last
          />
        </List>
      </TabsPanel>
      <TabsPanel value="waiting">
        <List aria-label="Agents waiting on you">
          <Row
            icon={<Icon name="bot" />}
            iconColor="#0f766e"
            title="Scout"
            detail="Needs a budget for quotes"
            trailing={<Pill tone="accent">Needs you</Pill>}
            last
          />
        </List>
      </TabsPanel>
      <TabsPanel value="done">
        <div {...stylex.props(styles.stack)}>
          <Skeleton height="52px" />
          <Skeleton height="52px" />
        </div>
      </TabsPanel>
    </Tabs>
  );
}

function People() {
  const people = [
    ['Robin Park', 'Design · online'],
    ['Sam Okafor', 'Finance · away'],
    ['Lea Novak', 'Operations · online'],
    ['Ines Duarte', 'Support · offline'],
  ];
  return (
    <List aria-label="People">
      {people.map(([name = '', detail], i) => (
        <Row
          key={name}
          icon={<Avatar name={name} size={30} />}
          title={name}
          detail={detail}
          trailing={<Icon name="forward" />}
          last={i === people.length - 1}
          render={<a href="#people" aria-label={name} />}
        />
      ))}
    </List>
  );
}

function System() {
  const solid = useSolid();
  const theme = useShownTheme();
  const [confirm, setConfirm] = useState(false);
  return (
    <div {...stylex.props(styles.stack)}>
      <ListHeader>Appearance</ListHeader>
      <List aria-label="Appearance">
        <Row
          title="Dark"
          trailing={
            <Switch
              aria-label="Dark"
              checked={theme === 'dark'}
              onCheckedChange={(on) => {
                setTheme(on ? 'dark' : 'light');
              }}
            />
          }
        />
        <Row
          title="Solid surfaces"
          detail="Opaque bars and menus instead of glass"
          trailing={
            <Switch
              aria-label="Solid surfaces"
              checked={solid}
              onCheckedChange={(on) => {
                setSolid(on);
              }}
            />
          }
          last
        />
      </List>
      <ListHeader>Workers</ListHeader>
      <Card>
        <Meter value={91} label="build-02 disk" />
        <Meter value={58} label="worker-03 memory" />
        <Progress value={64} label="Nightly backup" />
      </Card>
      <ListHeader>Notifications</ListHeader>
      <Card>
        <CheckboxRow defaultChecked>Approvals</CheckboxRow>
        <CheckboxRow>Finished runs</CheckboxRow>
        <Select defaultValue="15">
          <SelectTrigger aria-label="Refresh every" />
          <SelectContent>
            <SelectItem value="5">Every 5 seconds</SelectItem>
            <SelectItem value="15">Every 15 seconds</SelectItem>
            <SelectItem value="60">Every minute</SelectItem>
          </SelectContent>
        </Select>
      </Card>
      <Button
        variant="danger"
        onClick={() => {
          setConfirm(true);
        }}
      >
        Reset all agents
      </Button>
      <ConfirmDialog
        open={confirm}
        title="Reset all agents?"
        text="Their memory and schedules are cleared. Running tasks stop."
        confirmLabel="Reset"
        destructive
        onAnswer={(ok) => {
          setConfirm(false);
          if (ok) toast('Agents reset');
        }}
      />
    </div>
  );
}

function Section({
  section,
  filter,
  wideLayout,
  onReview,
}: {
  section: string;
  filter: string;
  wideLayout: boolean;
  onReview: (item: Item) => void;
}) {
  if (section === 'agents') return <Agents />;
  if (section === 'people') return <People />;
  if (section === 'system') return <System />;
  return <Feed items={ITEMS.filter((item) => matches(filter, item))} wide={wideLayout} onReview={onReview} />;
}

function Filter({ value, onChange, stretch }: { value: string; onChange: (v: string) => void; stretch?: boolean }) {
  return (
    <SegmentedControl
      aria-label="Show"
      glass
      stretch={stretch}
      value={value}
      onValueChange={(v) => {
        if (v) onChange(v);
      }}
    >
      {FILTERS.map((f) => (
        <SegmentedControlItem key={f.value} value={f.value}>
          {f.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

export function App() {
  const isWide = useWide();
  const [section, setSection] = useState(params.get('section') ?? 'inbox');
  const [filter, setFilter] = useState('all');
  const [review, setReview] = useState<Item | null>(params.get('open') === 'sheet' ? (ITEMS[0] ?? null) : null);
  const [search, setSearch] = useState(false);
  const [sheet] = useState(() => createSheetController<unknown, unknown>());
  const large = useRef<HTMLHeadingElement>(null);
  const label = SECTIONS.find((s) => s.value === section)?.label ?? '';

  if (isWide)
    return (
      <div {...stylex.props(styles.desk)}>
        <Sidebar aria-label="Workspace">
          <SidebarHeader>
            <Icon name="inbox" /> Operations
          </SidebarHeader>
          <SidebarNav aria-label="Sections">
            {SECTIONS.map((s) => (
              <SidebarItem
                key={s.value}
                href={`#${s.value}`}
                current={section === s.value}
                icon={<Icon name={s.icon} />}
                badge={s.count}
                onClick={(e) => {
                  e.preventDefault();
                  setSection(s.value);
                }}
              >
                {s.label}
              </SidebarItem>
            ))}
          </SidebarNav>
          <SidebarLabel>Pinned</SidebarLabel>
          <SidebarNav aria-label="Pinned">
            <SidebarItem href="#courier" icon={<Icon name="bot" />}>
              Courier
            </SidebarItem>
            <SidebarItem href="#build" icon={<Icon name="disk" />}>
              build-02
            </SidebarItem>
          </SidebarNav>
        </Sidebar>
        <SheetOutlet controller={sheet}>
          <main {...backdrop} {...stylex.props(styles.deskMain)}>
            <div {...stylex.props(styles.hero, styles.heroImage(`url("${PHOTO}")`))}>
              <h1 {...stylex.props(styles.heroText)}>{label}</h1>
            </div>
            <Section section={section} filter={filter} wideLayout onReview={setReview} />
          </main>
        </SheetOutlet>
        <ScrollEdge side="top" scroller="window" />
        <div {...stylex.props(styles.deskBar)}>
          <Toolbar aria-label={label}>
            <ToolbarGroup>
              <ToolbarButton circle aria-label="Back">
                <Icon name="back" />
              </ToolbarButton>
            </ToolbarGroup>
            <ToolbarGroup>
              <ToolbarTitle title={label} subtitle="3 waiting on you" />
            </ToolbarGroup>
          </Toolbar>
          <ToolbarSpacer />
          {section === 'inbox' && <Filter value={filter} onChange={setFilter} />}
          <div {...stylex.props(styles.search)}>
            <SearchField glass aria-label="Search" placeholder="Search" />
          </div>
          <MoreMenu size="md" />
        </div>
        <Decision
          item={review}
          onClose={() => {
            setReview(null);
          }}
          controller={sheet}
        />
        <Toaster />
      </div>
    );

  return (
    <>
      <SheetOutlet controller={sheet}>
        <main {...backdrop} {...stylex.props(styles.page)}>
          <Menu defaultOpen={params.get('open') === 'title'}>
            <LargeTitle ref={large}>
              <MenuTrigger variant="none" aria-label={`${label}, switch section`}>
                <span {...stylex.props(styles.titleButton)}>
                  {label}
                  <span {...stylex.props(styles.titleChevron)}>
                    <Icon name="down" />
                  </span>
                </span>
              </MenuTrigger>
            </LargeTitle>
            <MenuContent align="start">
              <MenuRadioGroup value={section} onValueChange={setSection}>
                {SECTIONS.map((s) => (
                  <MenuRadioItem key={s.value} value={s.value} closeOnSelect>
                    {s.label}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuContent>
          </Menu>
          {section === 'inbox' && (
            <>
              <Filter value={filter} onChange={setFilter} stretch />
              <p {...stylex.props(styles.intro)}>Long-press an approval for its actions. Review opens the decision sheet.</p>
            </>
          )}
          <Section section={section} filter={filter} wideLayout={false} onReview={setReview} />
        </main>
      </SheetOutlet>
      <ScrollEdge side="top" scroller="window" />
      <ScrollEdge side="bottom" scroller="window" />
      <TopBar
        scroller="window"
        largeTitle={large}
        title={label}
        leading={
          <Button variant="circle" aria-label="Back">
            <Icon name="back" />
          </Button>
        }
        trailing={<MoreMenu />}
      />
      <FloatingButton
        aria-label="Search"
        onClick={() => {
          setSearch(true);
        }}
      >
        <Icon name="search" />
      </FloatingButton>
      <SearchDialog open={search} onOpenChange={setSearch} />
      <Decision
        item={review}
        onClose={() => {
          setReview(null);
        }}
        controller={sheet}
      />
      <Toaster />
    </>
  );
}
