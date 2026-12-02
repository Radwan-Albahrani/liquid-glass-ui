import * as stylex from '@stylexjs/stylex';
import { useRef, useState } from 'react';
import {
  BackButton,
  backdrop,
  Button,
  ExpandingSearch,
  Icon,
  LargeTitle,
  List,
  Row,
  ScrollEdge,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  TopBar,
} from '../index';
import { colors, glass, radius, space, text } from '../tokens/tokens.stylex';
import { ITEMS, PHOTO } from './sample';

const styles = stylex.create({
  // a phone-sized screen: its transform makes it the box the bar's fixed layers are placed in
  phone: {
    position: 'relative',
    width: '100%',
    maxWidth: 393,
    height: 640,
    overflow: 'hidden',
    borderRadius: radius.lg,
    backgroundColor: colors.bg,
    transform: 'translateZ(0)',
    boxShadow: `0 0 0 1px ${colors.line}`,
  },
  scroller: { position: 'absolute', inset: 0, overflowY: 'auto', overscrollBehavior: 'contain' },
  page: { display: 'grid', gap: space.lg, paddingTop: 76, paddingBottom: 96, paddingInline: space.xl },
  plain: { paddingTop: 84 },
  photo: (image: string) => ({
    height: 220,
    borderRadius: radius.md,
    backgroundImage: image,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }),
  rowButton: {
    width: '100%',
    borderWidth: 0,
    backgroundColor: 'transparent',
    fontFamily: 'inherit',
    fontSize: 'inherit',
    textAlign: 'start',
    color: 'inherit',
    cursor: 'pointer',
  },
  copy: { margin: 0, fontSize: text.body, lineHeight: 1.45, color: colors.fg },
  // a row along the screen's foot, for the search to stretch across
  foot: {
    position: 'absolute',
    zIndex: 30,
    left: 18,
    right: 18,
    bottom: 18,
    display: 'flex',
    pointerEvents: 'none',
  },
  stage: (image: string) => ({
    display: 'flex',
    alignItems: 'center',
    gap: space.md,
    padding: space.xl,
    borderRadius: radius.lg,
    backgroundImage: image,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }),
  stack: { display: 'grid', gap: space.lg, maxWidth: 560 },
  dockRow: { display: 'flex' },
  // the results float over the page, parted from it as glass is
  results: { margin: 1, borderRadius: radius.lg, boxShadow: `0 0 0 1px ${glass.edge}, ${glass.shadow}` },
  note: { margin: 0, fontSize: text.footnote, color: colors.muted },
});

const IMAGE = `url("${PHOTO}")`;

const PAGES = [
  { title: 'Inbox', rows: ['Approvals', 'Alerts', 'Finished runs'] },
  { title: 'Approvals', rows: ['Invoice #2041', 'Refund for order 88', 'New vendor: Northwind'] },
  { title: 'Invoice #2041', rows: [] },
];

/** A small stack of pages in a phone frame: push with a row, pop with the back button. */
export function NavigationDemo() {
  const scroller = useRef<HTMLDivElement>(null);
  const large = useRef<HTMLHeadingElement>(null);
  const [depth, setDepth] = useState(0);
  const page = PAGES[depth] ?? PAGES[0];
  const go = (to: number) => {
    setDepth(to);
    scroller.current?.scrollTo({ top: 0 });
  };
  return (
    <div {...stylex.props(styles.phone)} data-nav-demo="">
      <div ref={scroller} {...backdrop} {...stylex.props(styles.scroller)}>
        <div {...stylex.props(styles.page, depth === 2 && styles.plain)}>
          {depth < 2 ? <LargeTitle ref={large}>{page?.title}</LargeTitle> : null}
          {depth < 2 ? (
            <List aria-label={page?.title}>
              {page?.rows.map((row, i) => (
                <Row
                  key={row}
                  title={row}
                  trailing={<Icon name="forward" />}
                  last={i === page.rows.length - 1}
                  render={<button type="button" aria-label={row} />}
                  {...stylex.props(styles.rowButton)}
                  onClick={() => {
                    go(depth + 1);
                  }}
                />
              ))}
            </List>
          ) : (
            <p {...stylex.props(styles.copy)}>€1,240.00 to Northwind Traders, sent by email and copied to you.</p>
          )}
          <div {...stylex.props(styles.photo(IMAGE))} />
          <p {...stylex.props(styles.copy)}>
            Scroll the page: the title comes into the bar once the large title has gone up under it.
          </p>
          <div {...stylex.props(styles.photo(IMAGE))} />
        </div>
      </div>
      <ScrollEdge side="top" scroller={scroller} />
      <TopBar
        scroller={scroller}
        largeTitle={depth < 2 ? large : undefined}
        title={page?.title}
        leading={
          depth > 0 ? (
            <BackButton
              label={depth > 1 ? PAGES[depth - 1]?.title : undefined}
              onClick={() => {
                go(depth - 1);
              }}
            />
          ) : undefined
        }
        trailing={
          <Button variant="circle" aria-label="More">
            <Icon name="more" />
          </Button>
        }
      />
      <div {...stylex.props(styles.foot)}>
        <ExpandingSearch size="lg" placeholder="Approvals, agents, people" />
      </div>
    </div>
  );
}

/** The search button stretching into a field: in a toolbar row, and on its own. */
export function SearchDemo() {
  return (
    <div {...stylex.props(styles.stack)}>
      <div {...stylex.props(styles.stage(IMAGE))} data-search-demo="">
        <Toolbar aria-label="Inbox">
          <ToolbarGroup>
            <ToolbarButton circle aria-label="Filter">
              <Icon name="filter" />
            </ToolbarButton>
          </ToolbarGroup>
        </Toolbar>
        <ExpandingSearch />
      </div>
      <p {...stylex.props(styles.note)}>Press the magnifier. Escape, the close button or leaving it empty puts it back.</p>
    </div>
  );
}

/** Over busy rows, docked to the foot of the visible viewport (on a phone, on the keyboard) with its results above. */
export function DockedSearchDemo() {
  const [query, setQuery] = useState('');
  const found = ITEMS.filter((item) => `${item.title} ${item.who}`.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div {...stylex.props(styles.stack)} data-dock-demo="">
      <List aria-label="Feed">
        {ITEMS.map((item, i) => (
          <Row key={item.id} title={item.title} detail={item.text} last={i === ITEMS.length - 1} />
        ))}
      </List>
      <div {...stylex.props(styles.dockRow)}>
        <ExpandingSearch
          size="lg"
          dock="viewport"
          placeholder="Approvals, agents, people"
          onValueChange={(value: string) => {
            setQuery(value);
          }}
          onExpandedChange={(open) => {
            if (!open) setQuery('');
          }}
        >
          {({ height }) =>
            query.trim() ? (
              <div data-room={height} {...stylex.props(styles.results)}>
                <List aria-label="Results">
                  {found.length ? (
                    found.map((item, i) => (
                      <Row key={item.id} title={item.title} detail={item.who} last={i === found.length - 1} />
                    ))
                  ) : (
                    <Row title="No results" last />
                  )}
                </List>
              </div>
            ) : null
          }
        </ExpandingSearch>
      </div>
      <p {...stylex.props(styles.note)}>
        Open, the field is thick and flat, so the rows behind never bend into it, and it rides the foot of the visible viewport:
        on a phone, the keyboard. Type to see results above it.
      </p>
    </div>
  );
}
