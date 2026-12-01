// Neutral sample content for the showcase: an operations inbox with approvals, agents and alerts.

export const PHOTO =
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
<defs>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8f5a"/><stop offset=".5" stop-color="#ffcf86"/><stop offset="1" stop-color="#8fd0ee"/></linearGradient>
<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a7bb8"/><stop offset="1" stop-color="#0b2e4d"/></linearGradient>
<radialGradient id="g" cx=".68" cy=".42" r=".35"><stop offset="0" stop-color="#fff6d6"/><stop offset="1" stop-color="#fff6d6" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1200" height="675" fill="url(#s)"/><rect width="1200" height="675" fill="url(#g)"/>
<circle cx="820" cy="300" r="96" fill="#fff4cf"/>
<path d="M0 440 L180 250 L330 400 L500 210 L690 420 L860 300 L1040 410 L1200 330 V675 H0Z" fill="#3e5574"/>
<path d="M0 490 L240 370 L430 470 L640 360 L860 480 L1200 400 V675 H0Z" fill="#283a54"/>
<rect y="540" width="1200" height="135" fill="url(#w)"/>
<g fill="#fff" opacity=".55"><rect x="120" y="570" width="180" height="4" rx="2"/><rect x="620" y="600" width="300" height="4" rx="2"/><rect x="380" y="640" width="130" height="4" rx="2"/><rect x="760" y="560" width="110" height="3" rx="1.5"/></g>
</svg>`);

export type Kind = 'approval' | 'alert' | 'agent' | 'photo';

export interface Item {
  id: string;
  kind: Kind;
  title: string;
  text: string;
  who: string;
  when: string;
}

export const ITEMS: Item[] = [
  {
    id: 'a1',
    kind: 'approval',
    title: 'Send invoice #2041 to Northwind Traders?',
    text: '€1,240.00, drafted from the October timesheet. The reply will be copied to you.',
    who: 'Courier',
    when: '2 min',
  },
  {
    id: 'l1',
    kind: 'alert',
    title: 'Disk 91% full on build-02',
    text: 'Logs grew 14 GB overnight. Rotate them or add space.',
    who: 'Monitor',
    when: '6 min',
  },
  {
    id: 'g1',
    kind: 'agent',
    title: 'Courier finished 14 tasks',
    text: 'Invoices filed, two replies drafted, one needs your OK. Next run at 12:00.',
    who: 'Courier',
    when: '9 min',
  },
  {
    id: 'p1',
    kind: 'photo',
    title: 'A photo was shared',
    text: '“Sunset over the lake: use it as the dashboard wallpaper?”',
    who: 'Robin Park',
    when: '14 min',
  },
  {
    id: 'a2',
    kind: 'approval',
    title: 'Reply to Fabrikam about the delivery date?',
    text: '“We can ship on the 14th; the rest follows a week later.”',
    who: 'Scribe',
    when: '21 min',
  },
  {
    id: 'l2',
    kind: 'alert',
    title: 'Deploy failed on worker-03',
    text: 'The build step ran out of memory (exit 137). Retry with 4 GB or skip this release.',
    who: 'Pipeline',
    when: '35 min',
  },
  {
    id: 'g2',
    kind: 'agent',
    title: 'Scout is waiting on you',
    text: 'It found three suppliers and needs a budget before it asks for quotes.',
    who: 'Scout',
    when: '1 h',
  },
  {
    id: 'a3',
    kind: 'approval',
    title: 'Book the team offsite venue?',
    text: 'Harbour Hall, 12 March, €3,400 for 18 people. The hold expires today.',
    who: 'Concierge',
    when: '2 h',
  },
  {
    id: 'l3',
    kind: 'alert',
    title: 'Backup lagging 6 hours',
    text: 'Last snapshot 03:12. The storage target answered slowly all night.',
    who: 'Monitor',
    when: '3 h',
  },
  {
    id: 'g3',
    kind: 'agent',
    title: 'Ledger reconciled March',
    text: 'All 212 transactions matched. Two refunds are still pending at the bank.',
    who: 'Ledger',
    when: '5 h',
  },
];

export const SECTIONS = [
  { value: 'inbox', label: 'Needs you', icon: 'inbox' as const, count: 3 },
  { value: 'agents', label: 'Agents', icon: 'bot' as const },
  { value: 'people', label: 'People', icon: 'people' as const },
  { value: 'system', label: 'System', icon: 'gear' as const },
];

export const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'approvals', label: 'Approvals' },
  { value: 'alerts', label: 'Alerts' },
];

export const matches = (filter: string, item: Item) =>
  filter === 'all' || (filter === 'approvals' ? item.kind === 'approval' : item.kind === 'alert');
