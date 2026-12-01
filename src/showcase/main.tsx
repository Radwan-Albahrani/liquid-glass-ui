import '../base.css';
import * as stylex from '@stylexjs/stylex';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SegmentedControl, SegmentedControlItem, setSolid, setTheme, Switch, Toaster, useSolid, type Theme } from '../index';
import { colors, font, media, space, text } from '../tokens/tokens.stylex';
import { ENTRIES } from './catalogue';

const styles = stylex.create({
  page: {
    maxWidth: 1180,
    marginInline: 'auto',
    paddingInline: space.xl,
    paddingBlock: space.huge,
    display: 'grid',
    gap: space.huge,
    gridTemplateColumns: { default: '1fr', [media.desktop]: 'minmax(0, 1fr) 393px' },
    alignItems: 'start',
  },
  head: { gridColumnStart: 1, gridColumnEnd: -1, display: 'grid', gap: space.md },
  h1: { margin: 0, fontFamily: font.display, fontSize: text.large, fontWeight: 700 },
  lede: { margin: 0, maxWidth: 680, color: colors.muted, fontSize: text.body, lineHeight: 1.45 },
  controls: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: space.xl, fontSize: text.subhead },
  control: { display: 'inline-flex', alignItems: 'center', gap: space.sm },
  list: { display: 'grid', gap: space.huge, minWidth: 0 },
  section: { display: 'grid', gap: space.lg, minWidth: 0 },
  h2: { margin: 0, fontFamily: font.display, fontSize: text.title3, fontWeight: 700 },
  parts: { fontFamily: font.mono, fontSize: text.caption, color: colors.muted, fontWeight: 400, marginInlineStart: space.md },
  phone: {
    position: { default: 'static', [media.desktop]: 'sticky' },
    top: space.xl,
    width: 393,
    maxWidth: '100%',
    height: 780,
    borderWidth: 0,
    borderRadius: 44,
    boxShadow: '0 0 0 10px light-dark(#111114, #3a3a40), 0 24px 60px rgb(0 0 0 / 0.25)',
    backgroundColor: colors.bg,
  },
  link: { color: colors.accent, fontWeight: 600 },
});

function Page() {
  const solid = useSolid();
  return (
    <div {...stylex.props(styles.page)}>
      <header {...stylex.props(styles.head)}>
        <h1 {...stylex.props(styles.h1)}>Liquid Glass UI</h1>
        <p {...stylex.props(styles.lede)}>
          UI SDK components themed as Liquid Glass: behaviour, focus and ARIA from UI SDK, the glass from Glisse, spring motion
          and StyleX tokens from this kit. The phone on the right is the{' '}
          <a href="demo.html" {...stylex.props(styles.link)}>
            demo app
          </a>
          ; open it on a phone too.
        </p>
        <div {...stylex.props(styles.controls)}>
          <SegmentedControl
            aria-label="Appearance"
            defaultValue="system"
            onValueChange={(v) => {
              if (v) setTheme(v as Theme);
            }}
          >
            <SegmentedControlItem value="system">System</SegmentedControlItem>
            <SegmentedControlItem value="light">Light</SegmentedControlItem>
            <SegmentedControlItem value="dark">Dark</SegmentedControlItem>
          </SegmentedControl>
          <span {...stylex.props(styles.control)}>
            <Switch checked={solid} onCheckedChange={setSolid} aria-label="Solid surfaces" />
            Solid surfaces
          </span>
        </div>
      </header>
      <main {...stylex.props(styles.list)} data-glisse-backdrop="">
        {ENTRIES.map((e) => (
          <section key={e.id} id={e.id} {...stylex.props(styles.section)} aria-labelledby={`${e.id}-title`}>
            <h2 id={`${e.id}-title`} {...stylex.props(styles.h2)}>
              {e.title}
              <span {...stylex.props(styles.parts)}>{e.parts}</span>
            </h2>
            {e.render()}
          </section>
        ))}
      </main>
      <iframe title="Demo app at phone width" src="demo.html" {...stylex.props(styles.phone)} />
      <Toaster />
    </div>
  );
}

const root = document.getElementById('root');
if (root)
  createRoot(root).render(
    <StrictMode>
      <Page />
    </StrictMode>,
  );
