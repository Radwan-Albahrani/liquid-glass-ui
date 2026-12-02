import * as stylex from '@stylexjs/stylex';
import {
  Button,
  Card,
  CardActions,
  CardHead,
  CardMedia,
  CardMeta,
  CardText,
  CardTitle,
  Icon,
  Menu,
  MenuContent,
  MenuContextTrigger,
  MenuItem,
  MenuItemIcon,
  MenuSeparator,
  Meter,
  Pill,
  toast,
} from '../index';
import { radius, space, text } from '../tokens/tokens.stylex';
import type { IconName } from '../components/Icon';
import { PHOTO, type Item } from './sample';

const styles = stylex.create({
  feed: { display: 'grid', gap: space.lg },
  grid: { gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', alignItems: 'start' },
  // bright tiles between cards, so the glass has colour to bend and frost; laid out as a status, not a banner
  tile: (from: string, to: string) => ({
    display: 'flex',
    alignItems: 'center',
    gap: space.lg,
    borderRadius: radius.lg,
    paddingBlock: space.lg,
    paddingInline: space.xl,
    color: '#fff',
    backgroundImage: `linear-gradient(135deg, ${from}, ${to})`,
  }),
  tileIcon: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: 'rgb(255 255 255 / 0.2)',
  },
  tileText: { display: 'grid', gap: space.xxs, minWidth: 0 },
  tileTitle: { fontSize: text.body, fontWeight: 600, lineHeight: 1.25 },
  tileNote: { fontSize: text.footnote, lineHeight: 1.3, opacity: 0.85 },
});

const TILES: Record<number, { key: string; icon: IconName; title: string; note: string; from: string; to: string }> = {
  1: { key: 't1', icon: 'disk', title: '1 alert open', note: 'build-02 is at 91% of its disk', from: '#d1281f', to: '#e8590c' },
  4: { key: 't2', icon: 'check', title: 'All 6 workers online', note: 'Checked 2 min ago', from: '#1a7f37', to: '#2f9e44' },
  6: { key: 't3', icon: 'bot', title: '3 agents running', note: 'Courier, Scout and Ledger', from: '#0062cc', to: '#5f3dc4' },
};

function StatusTile({ icon, title, note, from, to }: (typeof TILES)[number]) {
  return (
    <div {...stylex.props(styles.tile(from, to))}>
      <span {...stylex.props(styles.tileIcon)}>
        <Icon name={icon} size={20} />
      </span>
      <span {...stylex.props(styles.tileText)}>
        <span {...stylex.props(styles.tileTitle)}>{title}</span>
        <span {...stylex.props(styles.tileNote)}>{note}</span>
      </span>
    </div>
  );
}

const tone = { approval: 'accent', alert: 'bad', agent: 'ok', photo: 'info' } as const;
const word = { approval: 'Approval', alert: 'Alert', agent: 'Agent', photo: 'Shared' } as const;

function FeedCard({ item, onReview }: { item: Item; onReview: (item: Item) => void }) {
  const card = (
    <Card>
      <CardHead>
        <Pill tone={tone[item.kind]} dot>
          {word[item.kind]}
        </Pill>
        <CardMeta>
          {item.who} · {item.when}
        </CardMeta>
      </CardHead>
      {item.kind === 'photo' && <CardMedia src={PHOTO} alt="A sunset over a lake between mountains" />}
      <CardTitle>{item.title}</CardTitle>
      <CardText>{item.text}</CardText>
      {item.id === 'l1' && <Meter value={91} label="build-02 disk" />}
      {item.kind === 'approval' && (
        <CardActions>
          <Button
            variant="filled"
            size="md"
            onClick={() => {
              onReview(item);
            }}
          >
            Review
          </Button>
          <Button
            variant="tinted"
            size="md"
            onClick={() => {
              toast('Snoozed for an hour', { description: item.title });
            }}
          >
            Later
          </Button>
        </CardActions>
      )}
    </Card>
  );
  if (item.kind !== 'approval') return card;
  // a long press (or right-click) on an approval opens its actions, growing from the press point
  return (
    <Menu>
      <MenuContextTrigger tabIndex={0} aria-label={`${item.title} actions`} data-context-card="">
        {card}
      </MenuContextTrigger>
      <MenuContent>
        <MenuItem
          onSelect={() => {
            onReview(item);
          }}
        >
          Review
          <MenuItemIcon>
            <Icon name="check" />
          </MenuItemIcon>
        </MenuItem>
        <MenuItem>
          Open thread
          <MenuItemIcon>
            <Icon name="reply" />
          </MenuItemIcon>
        </MenuItem>
        <MenuItem onSelect={() => void toast('Snoozed for an hour', { description: item.title })}>
          Snooze 1 hour
          <MenuItemIcon>
            <Icon name="clock" />
          </MenuItemIcon>
        </MenuItem>
        <MenuSeparator />
        <MenuItem destructive onSelect={() => void toast.error('Declined', { description: item.title })}>
          Decline
          <MenuItemIcon>
            <Icon name="trash" />
          </MenuItemIcon>
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

export function Feed({ items, wide, onReview }: { items: Item[]; wide?: boolean; onReview: (item: Item) => void }) {
  return (
    <div {...stylex.props(styles.feed, wide && styles.grid)}>
      {items.map((item, i) => {
        const tile = TILES[i];
        return [
          <FeedCard key={item.id} item={item} onReview={onReview} />,
          tile ? <StatusTile {...tile} key={tile.key} /> : null,
        ];
      })}
    </div>
  );
}
