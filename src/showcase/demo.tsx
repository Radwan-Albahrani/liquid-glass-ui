import '../base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { setSolid, setTheme } from '../index';
import { App } from './App';

// ?theme=light|dark, ?solid=1, ?scroll=<px>: for screenshots and for trying a state by link
const params = new URLSearchParams(location.search);
const theme = params.get('theme');
if (theme === 'light' || theme === 'dark') setTheme(theme);
if (params.get('solid') === '1') setSolid(true);

const root = document.getElementById('root');
if (root)
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
const scroll = Number(params.get('scroll'));
if (scroll)
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      scrollTo(0, scroll);
    });
  });
