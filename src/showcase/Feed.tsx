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
import { radius, space } from '../tokens/tokens.stylex';
import { PHOTO, type Item } from './sample';

const styles = stylex.create({
  feed: { display: 'grid', gap: space.lg },
  grid: { gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', alignItems: 'start' },
  block: (bg: string) => ({
    borderRadius: radius.lg,
    padding: space.xl,
    color: '#fff',
    fontWeight: 700,
    fontSize: 20,
    backgroundColor: bg,
  }),
});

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
      {items.map((item, i) => [
        <FeedCard key={item.id} item={item} onReview={onReview} />,
        // bright solid blocks between cards, so the glass has colour to bend and frost
        i === 1 ? (
          <div key="b1" {...stylex.props(styles.block('#d1281f'))}>
            build-02 · disk 91%
          </div>
        ) : null,
        i === 4 ? (
          <div key="b2" {...stylex.props(styles.block('#1a7f37'))}>
            All 6 workers online
          </div>
        ) : null,
        i === 6 ? (
          <div key="b3" {...stylex.props(styles.block('#0062cc'))}>
            3 agents running
          </div>
        ) : null,
      ])}
    </div>
  );
}
