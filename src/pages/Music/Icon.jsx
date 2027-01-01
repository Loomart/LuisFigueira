const FILLED = {
  play: <path d="M7 4l13 8-13 8z" />,
  pause: <path d="M7 5h4v14H7zM13 5h4v14h-4z" />,
  stop: <path d="M6 6h12v12H6z" />,
  record: <circle cx="12" cy="12" r="7" />,
};
const LINES = {
  undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  save: 'M12 4v11M7 11l5 5 5-5M4 20h16',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  shrink: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
};

/** Iconos del creador de ritmos. */
const Icon = ({ name }) => (FILLED[name]
  ? <svg viewBox="0 0 24 24" aria-hidden="true">{FILLED[name]}</svg>
  : <svg viewBox="0 0 24 24" aria-hidden="true" style={{ fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' }}><path d={LINES[name]} /></svg>);

export default Icon;
