import '../base.css';
import * as stylex from '@stylexjs/stylex';
import { createRoot } from 'react-dom/client';
import { setSolid, setTheme, Toaster } from '../index';
import { space } from '../tokens/tokens.stylex';
import { ENTRIES } from './catalogue';

// One catalogue entry alone, for tests and screenshots: harness.html?c=segmented&theme=dark
const params = new URLSearchParams(location.search);
const theme = params.get('theme');
if (theme === 'light' || theme === 'dark') setTheme(theme);
if (params.get('solid') === '1') setSolid(true);
const entry = ENTRIES.find((e) => e.id === params.get('c')) ?? ENTRIES[0];

const styles = stylex.create({ main: { padding: space.xl, display: 'grid', gap: space.lg } });

const root = document.getElementById('root');
if (root)
  createRoot(root).render(
    <main {...stylex.props(styles.main)} data-glisse-backdrop="">
      {entry?.render()}
      <Toaster />
    </main>,
  );
