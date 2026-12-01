import * as stylex from '@stylexjs/stylex';
import { renderElement, type PartProps } from '@ui-sdk/react/primitive';
import type { ReactNode } from 'react';
import { colors, font, radius, space, text } from '../tokens/tokens.stylex';
import { merge } from './merge';

const styles = stylex.create({
  // content is solid: cards sit on the page, glass floats over them
  card: {
    display: 'grid',
    gap: space.md,
    padding: space.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.panel,
    boxShadow: colors.shadow,
    color: colors.fg,
    minWidth: 0,
  },
  flush: { padding: 0, overflow: 'hidden', gap: 0 },
  head: { display: 'flex', alignItems: 'center', gap: space.md, flexWrap: 'wrap', minWidth: 0 },
  title: { margin: 0, fontFamily: font.display, fontSize: text.body, fontWeight: 600, lineHeight: 1.3 },
  meta: { fontSize: text.footnote, color: colors.muted },
  text: { margin: 0, fontSize: text.subhead, lineHeight: 1.4, color: colors.muted },
  actions: { display: 'flex', gap: space.md, flexWrap: 'wrap', marginTop: space.xs },
  media: { display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: radius.md },
});

export function Card({
  flush,
  render,
  children,
  className,
  style,
  ...props
}: PartProps<'div'> & { flush?: boolean; children?: ReactNode }) {
  return renderElement(
    'div',
    { ...props, ...merge(stylex.props(styles.card, flush && styles.flush), { className, style }), children },
    render,
  );
}

export const CardHead = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.head)}>{children}</div>;
export const CardTitle = ({ children }: { children: ReactNode }) => <h3 {...stylex.props(styles.title)}>{children}</h3>;
export const CardMeta = ({ children }: { children: ReactNode }) => <span {...stylex.props(styles.meta)}>{children}</span>;
export const CardText = ({ children }: { children: ReactNode }) => <p {...stylex.props(styles.text)}>{children}</p>;
export const CardActions = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.actions)}>{children}</div>;
export const CardMedia = ({ src, alt }: { src: string; alt: string }) => (
  <img src={src} alt={alt} {...stylex.props(styles.media)} />
);
