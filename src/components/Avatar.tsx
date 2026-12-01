import * as stylex from '@stylexjs/stylex';
import { Avatar as Root, AvatarFallback, AvatarImage } from '@ui-sdk/react/avatar';
import { colors, font } from '../tokens/tokens.stylex';

const styles = stylex.create({
  root: (size: number) => ({
    position: 'relative',
    display: 'inline-grid',
    placeItems: 'center',
    flexShrink: 0,
    width: size,
    height: size,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: colors.idleSoft,
    color: colors.muted,
    fontFamily: font.sans,
    fontSize: size * 0.4,
    fontWeight: 600,
    userSelect: 'none',
  }),
  image: { width: '100%', height: '100%', objectFit: 'cover' },
  fallback: { lineHeight: 1 },
});

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

/** A round picture of a person or agent (UI SDK's avatar): their initials until, or unless, the image loads. */
export function Avatar({ name, src, size = 36 }: { name: string; src?: string; size?: number }) {
  return (
    <Root {...stylex.props(styles.root(size))}>
      {src && <AvatarImage src={src} alt={name} {...stylex.props(styles.image)} />}
      <AvatarFallback {...stylex.props(styles.fallback)} aria-label={name}>
        {initials(name)}
      </AvatarFallback>
    </Root>
  );
}
