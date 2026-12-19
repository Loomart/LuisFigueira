// Los 10 puzzles de inicio: dibujos infantiles originales en SVG (1200×900), hechos con código.
// No hay archivos de imagen: el SVG se convierte en imagen en el navegador y se pinta en un lienzo.
// Los nombres salen de games.jigsaw.starters.<id> en las traducciones.

import { rng } from './cut';

const W = 1200;
const H = 900;

// Ayudas de dibujo (devuelven trozos de SVG).
const sky = (id, top, bottom) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
const cloud = (x, y, s = 1, c = '#fff') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle cx="0" cy="0" r="38"/><circle cx="45" cy="-18" r="48"/><circle cx="95" cy="0" r="40"/><rect x="0" y="0" width="95" height="38"/></g>`;
const sun = (x, y, r = 70) => {
  let rays = '';
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6;
    rays += `<line x1="${x + Math.cos(a) * (r + 12)}" y1="${y + Math.sin(a) * (r + 12)}" x2="${x + Math.cos(a) * (r + 42)}" y2="${y + Math.sin(a) * (r + 42)}"/>`;
  }
  return `<g stroke="#fbbf24" stroke-width="12" stroke-linecap="round">${rays}</g><circle cx="${x}" cy="${y}" r="${r}" fill="#fde047" stroke="#f59e0b" stroke-width="8"/><circle cx="${x - 22}" cy="${y - 10}" r="7" fill="#78350f"/><circle cx="${x + 22}" cy="${y - 10}" r="7" fill="#78350f"/><path d="M${x - 26} ${y + 18} q26 24 52 0" stroke="#78350f" stroke-width="7" fill="none" stroke-linecap="round"/>`;
};
const flower = (x, y, c, s = 1, center = '#facc15') => {
  let p = '';
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    p += `<ellipse cx="${Math.cos(a) * 16}" cy="${Math.sin(a) * 16}" rx="13" ry="9" transform="rotate(${(a * 180) / Math.PI} ${Math.cos(a) * 16} ${Math.sin(a) * 16})"/>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 10 v70" stroke="#15803d" stroke-width="6"/><ellipse cx="12" cy="55" rx="14" ry="6" fill="#22c55e" transform="rotate(-30 12 55)"/><g fill="${c}">${p}</g><circle r="11" fill="${center}"/></g>`;
};
const tree = (x, y, s = 1, c = '#16a34a') => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-14" y="0" width="28" height="90" fill="#92400e"/><circle cx="0" cy="-30" r="60" fill="${c}"/><circle cx="-40" cy="0" r="42" fill="${c}"/><circle cx="40" cy="0" r="42" fill="${c}"/><circle cx="-18" cy="-45" r="12" fill="#ef4444"/><circle cx="24" cy="-12" r="12" fill="#ef4444"/><circle cx="-30" cy="10" r="12" fill="#ef4444"/></g>`;
const pine = (x, y, s = 1, c = '#166534', snow = false) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-10" y="60" width="20" height="40" fill="#78350f"/><path d="M0 -110 L55 -30 H30 L70 30 H40 L80 70 H-80 L-40 30 H-70 L-30 -30 H-55 Z" fill="${c}"/>${snow ? '<path d="M0 -110 L30 -66 L12 -60 L0 -72 L-12 -58 L-30 -66 Z M-50 -4 L50 -4 L40 8 L20 2 L0 10 L-20 2 L-40 8Z" fill="#fff"/>' : ''}</g>`;
const eye = (x, y, r = 9) => `<circle cx="${x}" cy="${y}" r="${r * 1.7}" fill="#fff"/><circle cx="${x + r * 0.3}" cy="${y}" r="${r}" fill="#111827"/><circle cx="${x + r * 0.6}" cy="${y - r * 0.4}" r="${r * 0.35}" fill="#fff"/>`;
const stars = (seed, n, area, colors) => {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < n; i += 1) {
    const x = area[0] + r() * area[2]; const y = area[1] + r() * area[3]; const rr = 2 + r() * 5;
    s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rr.toFixed(1)}" fill="${colors[i % colors.length]}"/>`;
  }
  return s;
};
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`;

const farm = () => svg(`${sky('s', '#7dd3fc', '#e0f2fe')}${sun(1040, 130)}${cloud(150, 120)}${cloud(520, 90, 0.8)}${cloud(760, 170, 0.6)}
<path d="M0 520 Q300 430 600 500 T1200 470 V900 H0Z" fill="#86efac"/>
<path d="M0 600 Q400 540 800 600 T1200 590 V900 H0Z" fill="#4ade80"/>
${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${-60 + i * 190} 900 L${140 + i * 150} 620 L${200 + i * 150} 620 L${40 + i * 190} 900Z" fill="${i % 2 ? '#facc15' : '#84cc16'}" opacity="0.55"/>`).join('')}
<g transform="translate(140 330)"><rect x="0" y="120" width="300" height="220" fill="#dc2626"/><path d="M-30 130 L150 10 L330 130Z" fill="#7f1d1d"/><rect x="95" y="200" width="110" height="140" fill="#fef3c7"/><path d="M95 200 L205 340 M205 200 L95 340" stroke="#dc2626" stroke-width="12"/><rect x="120" y="70" width="60" height="50" fill="#fef3c7"/><rect x="30" y="160" width="45" height="45" fill="#fef3c7"/><rect x="225" y="160" width="45" height="45" fill="#fef3c7"/></g>
<g stroke="#a16207" stroke-width="12">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<line x1="${500 + i * 85}" y1="610" x2="${500 + i * 85}" y2="700"/>`).join('')}<line x1="480" y1="630" x2="1150" y2="630"/><line x1="480" y1="675" x2="1150" y2="675"/></g>
<g transform="translate(640 500)"><ellipse cx="120" cy="120" rx="150" ry="85" fill="#fff" stroke="#111827" stroke-width="6"/><circle cx="60" cy="100" r="35" fill="#111827"/><circle cx="170" cy="150" r="28" fill="#111827"/><circle cx="200" cy="85" r="18" fill="#111827"/>${[20, 70, 170, 220].map((x) => `<rect x="${x}" y="180" width="26" height="80" fill="#fff" stroke="#111827" stroke-width="6"/>`).join('')}<ellipse cx="290" cy="70" rx="60" ry="55" fill="#fff" stroke="#111827" stroke-width="6"/><ellipse cx="320" cy="105" rx="40" ry="28" fill="#f9a8d4"/><circle cx="310" cy="105" r="5"/><circle cx="332" cy="105" r="5"/>${eye(275, 55, 7)}<path d="M250 25 q-20 -30 -40 -10 M320 25 q20 -30 40 -10" stroke="#a16207" stroke-width="10" fill="none" stroke-linecap="round"/></g>
<g transform="translate(250 740)"><ellipse cx="0" cy="0" rx="55" ry="45" fill="#fff7ed"/><circle cx="45" cy="-40" r="30" fill="#fff7ed"/><path d="M70 -40 l25 8 -25 8z" fill="#f59e0b"/><path d="M38 -72 q8 -16 16 0 q8 -16 14 2" fill="#ef4444"/>${eye(50, -45, 5)}<path d="M-10 40 v30 M15 40 v30" stroke="#f59e0b" stroke-width="7"/></g>
${flower(60, 760, '#f472b6')}${flower(130, 790, '#a78bfa')}${flower(420, 800, '#fb923c')}${flower(1120, 770, '#f472b6')}`);

const ocean = () => {
  const r = rng(7);
  let bubbles = '';
  for (let i = 0; i < 26; i += 1) bubbles += `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * 700).toFixed(0)}" r="${(6 + r() * 16).toFixed(0)}" fill="none" stroke="#e0f2fe" stroke-width="4" opacity="0.8"/>`;
  const fish = (x, y, s, body, stripe, flip = false) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><path d="M-70 0 L-120 -40 L-110 0 L-120 40Z" fill="${body}"/><ellipse cx="0" cy="0" rx="80" ry="50" fill="${body}"/><path d="M-20 -48 q10 50 0 96 M25 -44 q10 44 0 88" stroke="${stripe}" stroke-width="16" fill="none"/>${eye(45, -10, 8)}<path d="M62 18 q8 6 14 0" stroke="#111827" stroke-width="4" fill="none"/></g>`;
  return svg(`${sky('s', '#38bdf8', '#0c4a6e')}
${[0, 1, 2, 3].map((i) => `<path d="M${150 + i * 280} 0 L${80 + i * 280} 700 L${230 + i * 280} 700 L${260 + i * 280} 0Z" fill="#fff" opacity="0.07"/>`).join('')}
<path d="M0 740 Q300 690 600 740 T1200 720 V900 H0Z" fill="#fde68a"/><path d="M0 800 Q300 770 600 810 T1200 800 V900 H0Z" fill="#fcd34d"/>
${[80, 210, 1010, 1130].map((x, i) => `<path d="M${x} 760 q${i % 2 ? 40 : -40} -80 0 -160 q${i % 2 ? -40 : 40} -80 0 -160" stroke="#16a34a" stroke-width="22" fill="none" stroke-linecap="round"/>`).join('')}
<g transform="translate(760 760)" fill="#fb7185"><path d="M0 0 V-120 M0 -60 L-50 -110 M0 -80 L45 -140 M-30 -90 L-60 -150" stroke="#fb7185" stroke-width="24" stroke-linecap="round"/></g>
<g transform="translate(420 770)" fill="#c084fc"><path d="M0 0 V-90 M0 -50 L40 -100 M0 -40 L-40 -90" stroke="#c084fc" stroke-width="22" stroke-linecap="round"/></g>
<g transform="translate(600 820) rotate(-15)"><path d="M0 -55 L16 -18 L55 -16 L24 8 L34 48 L0 26 L-34 48 L-24 8 L-55 -16 L-16 -18Z" fill="#f97316" stroke="#c2410c" stroke-width="5"/>${eye(-12, -5, 4)}${eye(12, -5, 4)}</g>
${fish(330, 300, 1.1, '#f97316', '#fff')}${fish(850, 200, 0.8, '#facc15', '#0ea5e9', true)}${fish(950, 520, 0.7, '#a855f7', '#f0abfc')}${fish(200, 560, 0.6, '#ef4444', '#fde047', true)}
<g transform="translate(620 470)"><ellipse cx="0" cy="0" rx="120" ry="80" fill="#65a30d" stroke="#365314" stroke-width="8"/><path d="M-60 -50 L0 -20 L60 -50 M-100 0 H100 M-60 50 L0 20 L60 50 M0 -20 V20" stroke="#365314" stroke-width="7" fill="none"/><ellipse cx="150" cy="-20" rx="50" ry="38" fill="#a3e635"/>${eye(165, -30, 7)}<ellipse cx="-90" cy="-75" rx="45" ry="18" fill="#a3e635" transform="rotate(-30 -90 -75)"/><ellipse cx="90" cy="80" rx="45" ry="18" fill="#a3e635" transform="rotate(30 90 80)"/><ellipse cx="-90" cy="80" rx="40" ry="16" fill="#a3e635" transform="rotate(-30 -90 80)"/></g>
${bubbles}`);
};

const space = () => svg(`${sky('s', '#1e1b4b', '#4c1d95')}${stars(11, 120, [0, 0, W, H], ['#fff', '#fde68a', '#c7d2fe'])}
<g transform="translate(250 230)"><circle r="120" fill="#f97316"/><path d="M-115 -30 q115 30 230 0 M-110 40 q110 30 220 0" stroke="#fdba74" stroke-width="22" fill="none"/><ellipse rx="200" ry="40" fill="none" stroke="#fde68a" stroke-width="18" transform="rotate(-15)"/></g>
<g transform="translate(1000 180)"><circle r="85" fill="#e5e7eb"/><circle cx="-30" cy="-20" r="18" fill="#9ca3af"/><circle cx="25" cy="30" r="24" fill="#9ca3af"/><circle cx="35" cy="-35" r="10" fill="#9ca3af"/></g>
<g transform="translate(1000 720)"><circle r="150" fill="#2563eb"/><path d="M-120 -60 q60 -40 90 10 t60 40 q-30 70 -110 40 z M40 -120 q60 20 80 70 q-60 10 -80 -30z" fill="#22c55e"/></g>
<g transform="translate(600 470) rotate(25)"><path d="M0 -230 C80 -150 80 0 60 120 H-60 C-80 0 -80 -150 0 -230Z" fill="#f8fafc" stroke="#334155" stroke-width="8"/><path d="M0 -230 C40 -195 55 -170 60 -150 H-60 C-55 -170 -40 -195 0 -230Z" fill="#ef4444"/><circle cy="-60" r="38" fill="#38bdf8" stroke="#334155" stroke-width="10"/><path d="M-60 40 L-120 150 L-60 120Z M60 40 L120 150 L60 120Z" fill="#ef4444"/><path d="M-40 125 Q0 300 40 125Z" fill="#fb923c"/><path d="M-20 125 Q0 220 20 125Z" fill="#fde047"/></g>
<g transform="translate(260 650)"><ellipse rx="130" ry="40" fill="#a3e635"/><path d="M-70 -20 Q0 -110 70 -20Z" fill="#bae6fd" opacity="0.9"/><circle cy="-45" r="26" fill="#4ade80"/>${eye(-9, -50, 5)}${eye(11, -50, 5)}${[-80, -27, 27, 80].map((x) => `<circle cx="${x}" cy="8" r="10" fill="#facc15"/>`).join('')}</g>`);

const dino = () => svg(`${sky('s', '#fdba74', '#fef3c7')}
<path d="M560 560 L760 200 H840 L1040 560Z" fill="#78350f"/><path d="M760 200 H840 L870 270 L820 250 L790 290 L760 250 L730 270Z" fill="#ef4444"/>
${cloud(700, 140, 1, '#9ca3af')}${cloud(800, 90, 0.8, '#d1d5db')}
<path d="M0 560 Q300 480 600 560 T1200 540 V900 H0Z" fill="#65a30d"/><path d="M0 680 Q400 620 800 690 T1200 670 V900 H0Z" fill="#84cc16"/>
${[[90, 520], [1120, 500]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M0 0 q10 -120 -10 -240" stroke="#92400e" stroke-width="26" fill="none"/>${[-60, -20, 20, 60, 100].map((a) => `<ellipse cx="0" cy="-240" rx="90" ry="22" fill="#15803d" transform="rotate(${a} -10 -240) translate(70 0)"/>`).join('')}</g>`).join('')}
<g transform="translate(330 360)"><ellipse cx="120" cy="230" rx="190" ry="110" fill="#22c55e"/><path d="M200 170 C240 60 240 -40 300 -60 C350 -70 380 -40 360 -10 C330 20 300 10 290 60 C280 120 290 170 290 200Z" fill="#22c55e"/>${eye(330, -40, 9)}<path d="M330 -10 q20 10 35 -5" stroke="#14532d" stroke-width="5" fill="none"/><path d="M-60 230 Q-180 210 -230 290 Q-120 270 -40 290Z" fill="#22c55e"/>${[40, 120, 200].map((x) => `<rect x="${x - 25}" y="300" width="50" height="110" rx="20" fill="#16a34a"/>`).join('')}${[0, 60, 120, 180].map((x) => `<path d="M${x} 130 l30 -50 l30 50z" fill="#facc15"/>`).join('')}${[[60, 220], [150, 260], [100, 190], [200, 230]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#15803d"/>`).join('')}</g>
<g transform="translate(870 660)"><ellipse cx="0" cy="0" rx="85" ry="55" fill="#f97316"/><circle cx="85" cy="-45" r="45" fill="#f97316"/>${eye(98, -55, 7)}<path d="M100 -20 q15 6 25 -4" stroke="#7c2d12" stroke-width="5" fill="none"/><path d="M-80 0 L-150 -30 L-90 25Z" fill="#f97316"/><rect x="-40" y="40" width="28" height="55" rx="12" fill="#ea580c"/><rect x="20" y="40" width="28" height="55" rx="12" fill="#ea580c"/></g>
${[[620, 800, '#fef3c7'], [690, 815, '#e0f2fe'], [560, 820, '#fce7f3']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="34" ry="44" fill="${c}" stroke="#a16207" stroke-width="4"/><circle cx="${x - 8}" cy="${y - 10}" r="6" fill="#f472b6"/><circle cx="${x + 10}" cy="${y + 12}" r="7" fill="#60a5fa"/>`).join('')}`);

const jungle = () => svg(`${sky('s', '#a7f3d0', '#047857')}
<path d="M0 0 H1200 V160 Q1100 220 1000 160 Q900 230 780 160 Q660 220 560 150 Q440 220 320 160 Q200 230 100 160 Q40 200 0 170Z" fill="#065f46"/>
${[[60, 900, '#15803d', -20], [200, 900, '#16a34a', 15], [1100, 900, '#15803d', 20], [980, 900, '#22c55e', -15], [560, 900, '#166534', 5]].map(([x, y, c, a]) => `<path d="M${x} ${y} Q${x - 120} ${y - 260} ${x + a} ${y - 420} Q${x + 140} ${y - 250} ${x} ${y}Z" fill="${c}"/><path d="M${x} ${y} Q${x + a / 2} ${y - 200} ${x + a} ${y - 400}" stroke="#14532d" stroke-width="6" fill="none"/>`).join('')}
<path d="M0 760 Q300 700 600 770 T1200 760 V900 H0Z" fill="#0ea5e9" opacity="0.85"/>
<path d="M150 320 H1050" stroke="#92400e" stroke-width="30" stroke-linecap="round"/><path d="M300 330 q20 120 -10 260 M880 330 q-30 100 0 230" stroke="#4d7c0f" stroke-width="10" fill="none"/>
<g transform="translate(420 250)"><ellipse cx="0" cy="0" rx="60" ry="85" fill="#ef4444"/><circle cx="0" cy="-80" r="48" fill="#ef4444"/><path d="M30 -90 q50 10 40 50 q-30 -10 -40 -25z" fill="#facc15"/>${eye(10, -90, 7)}<path d="M-55 -10 q-40 80 10 130 q40 -40 30 -110z" fill="#2563eb"/><path d="M-20 75 l-20 120 l25 -10 l15 15 z" fill="#2563eb"/><path d="M-30 80 l-10 100" stroke="#facc15" stroke-width="10"/></g>
<g transform="translate(760 220)"><ellipse cx="0" cy="40" rx="60" ry="70" fill="#111827"/><circle cx="0" cy="-35" r="45" fill="#111827"/><path d="M15 -55 C120 -70 140 -20 80 -5 C50 0 30 -20 15 -20Z" fill="#f97316"/><path d="M80 -5 C70 0 40 -5 15 -20" stroke="#facc15" stroke-width="8"/><circle cx="-5" cy="-40" r="14" fill="#fde047"/><circle cx="-3" cy="-40" r="6" fill="#111827"/><ellipse cx="0" cy="30" rx="32" ry="40" fill="#fef9c3"/></g>
<g transform="translate(980 470)"><circle r="70" fill="#a16207"/><circle cx="-62" cy="-20" r="28" fill="#a16207"/><circle cx="62" cy="-20" r="28" fill="#a16207"/><ellipse cx="0" cy="18" rx="48" ry="42" fill="#fde68a"/>${eye(-20, -10, 7)}${eye(20, -10, 7)}<path d="M-18 30 q18 18 36 0" stroke="#78350f" stroke-width="5" fill="none"/></g>
${[[200, 620, '#f472b6'], [640, 640, '#fb923c'], [1100, 640, '#e879f9']].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><path d="M0 0 C-60 -60 -80 20 0 0 C-60 60 20 80 0 0 C60 60 80 -20 0 0 C60 -60 -20 -80 0 0" fill="${c}"/><circle r="10" fill="#fde047"/></g>`).join('')}
<g transform="translate(560 520) rotate(-10)"><path d="M0 0 C-70 -80 -90 30 0 0 C-60 70 -10 90 0 0Z" fill="#a855f7"/><path d="M0 0 C70 -80 90 30 0 0 C60 70 10 90 0 0Z" fill="#a855f7"/><circle cx="-35" cy="-25" r="10" fill="#fde047"/><circle cx="35" cy="-25" r="10" fill="#fde047"/><rect x="-6" y="-40" width="12" height="70" rx="6" fill="#111827"/></g>`);

const castle = () => {
  const rainbow = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#8b5cf6'].map((c, i) => { const R = 540 - i * 34; return `<path d="M${600 - R} 700 A${R} ${R} 0 0 1 ${600 + R} 700" stroke="${c}" stroke-width="36" fill="none" opacity="0.85"/>`; }).join('');
  return svg(`${sky('s', '#c4b5fd', '#fbcfe8')}${rainbow}${cloud(40, 650, 1.3)}${cloud(1020, 640, 1.3)}
<path d="M0 700 Q300 620 600 690 T1200 670 V900 H0Z" fill="#86efac"/><path d="M500 900 Q560 780 600 700 Q640 780 700 900Z" fill="#fcd34d"/>
<g transform="translate(600 430)"><rect x="-230" y="0" width="460" height="270" fill="#f9a8d4" stroke="#be185d" stroke-width="6"/>${[-230, -160, -90, -20, 50, 120, 190].map((x) => `<rect x="${x}" y="-30" width="40" height="34" fill="#f9a8d4" stroke="#be185d" stroke-width="6"/>`).join('')}
${[-300, 220].map((x) => `<rect x="${x}" y="-120" width="80" height="390" fill="#f472b6" stroke="#be185d" stroke-width="6"/><path d="M${x - 15} -120 L${x + 40} -230 L${x + 95} -120Z" fill="#7c3aed"/><path d="M${x + 40} -230 V-290 L${x + 90} -270 L${x + 40} -250" stroke="#7c3aed" stroke-width="5" fill="#facc15"/><rect x="${x + 25}" y="-60" width="30" height="45" rx="15" fill="#fef3c7"/>`).join('')}
<rect x="-60" y="-200" width="120" height="200" fill="#ec4899" stroke="#be185d" stroke-width="6"/><path d="M-80 -200 L0 -330 L80 -200Z" fill="#7c3aed"/><path d="M0 -330 V-400 L60 -378 L0 -356" stroke="#7c3aed" stroke-width="5" fill="#22d3ee"/><circle cx="0" cy="-120" r="30" fill="#fef3c7" stroke="#be185d" stroke-width="6"/>
<path d="M-60 270 V170 A60 60 0 0 1 60 170 V270Z" fill="#92400e"/>${[-170, 130].map((x) => `<rect x="${x}" y="60" width="40" height="60" rx="20" fill="#fef3c7"/>`).join('')}</g>
${tree(110, 720, 0.9)}${tree(1090, 730, 0.9, '#22c55e')}${flower(300, 800, '#f43f5e')}${flower(370, 820, '#facc15', 1, '#f97316')}${flower(830, 800, '#a855f7')}${flower(900, 820, '#3b82f6')}`);
};

const sweets = () => {
  let check = '';
  for (let y = 0; y < 5; y += 1) for (let x = 0; x < 16; x += 1) if ((x + y) % 2 === 0) check += `<rect x="${x * 75}" y="${600 + y * 60}" width="75" height="60" fill="#ef4444"/>`;
  const cupcake = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-70 0 L-50 110 H50 L70 0Z" fill="#60a5fa"/><path d="M-50 0 L-38 110 M-20 0 L-14 110 M10 0 L6 110 M40 0 L30 110" stroke="#2563eb" stroke-width="6"/><path d="M-80 5 C-90 -50 -40 -60 -30 -70 C-30 -110 30 -110 30 -70 C40 -60 90 -50 80 5Z" fill="${c}"/><circle cy="-105" r="20" fill="#dc2626"/>${[[-40, -30, '#facc15'], [20, -50, '#22c55e'], [45, -15, '#a855f7'], [-10, -10, '#fff']].map(([a, b, cc]) => `<rect x="${a}" y="${b}" width="16" height="6" rx="3" fill="${cc}" transform="rotate(30 ${a} ${b})"/>`).join('')}</g>`;
  const lolly = (x, y, a, b) => `<g transform="translate(${x} ${y})"><rect x="-6" y="0" width="12" height="260" fill="#fff" stroke="#e5e7eb" stroke-width="3"/><circle cy="-60" r="75" fill="${a}"/><path d="M0 -60 m0 -55 a55 55 0 1 1 -1 0 m1 20 a35 35 0 1 0 1 0 m-1 20 a15 15 0 1 1 -1 0" fill="none" stroke="${b}" stroke-width="12"/></g>`;
  return svg(`${sky('s', '#fce7f3', '#fbcfe8')}${stars(23, 60, [0, 0, W, 560], ['#f472b6', '#a78bfa', '#facc15', '#34d399'])}
<rect y="600" width="${W}" height="300" fill="#fff"/>${check}
${lolly(140, 330, '#f472b6', '#fff')}${lolly(1060, 300, '#38bdf8', '#fef08a')}
<g transform="translate(600 300)"><path d="M-80 30 L0 290 L80 30Z" fill="#f59e0b"/><path d="M-60 60 L40 220 M60 60 L-40 220 M-70 40 L60 250 M70 40 L-60 250" stroke="#b45309" stroke-width="6"/><circle cx="-45" cy="0" r="62" fill="#f9a8d4"/><circle cx="45" cy="0" r="62" fill="#a7f3d0"/><circle cx="0" cy="-70" r="64" fill="#fef08a"/><circle cx="0" cy="-140" r="22" fill="#dc2626"/></g>
${cupcake(330, 560, '#f9a8d4')}${cupcake(870, 570, '#c4b5fd')}
<g transform="translate(600 700)"><circle r="90" fill="#d97706"/><circle r="78" fill="#f472b6"/><circle r="30" fill="#fff"/>${[[-50, -30, '#fff'], [40, -45, '#facc15'], [55, 25, '#22c55e'], [-30, 50, '#60a5fa'], [0, -62, '#a855f7']].map(([a, b, c]) => `<rect x="${a}" y="${b}" width="18" height="6" rx="3" fill="${c}" transform="rotate(${a} ${a} ${b})"/>`).join('')}</g>
<g transform="translate(160 760)"><path d="M-60 0 l-30 -30 v60z M60 0 l30 -30 v60z" fill="#a855f7"/><ellipse rx="60" ry="38" fill="#c084fc"/><path d="M-30 -35 q-10 35 0 70 M10 -38 q-10 38 0 76" stroke="#fff" stroke-width="8" fill="none"/></g>
<g transform="translate(1040 760)"><path d="M-60 0 l-30 -30 v60z M60 0 l30 -30 v60z" fill="#22c55e"/><ellipse rx="60" ry="38" fill="#4ade80"/><path d="M-30 -35 q-10 35 0 70 M10 -38 q-10 38 0 76" stroke="#fff" stroke-width="8" fill="none"/></g>`);
};

const garden = () => {
  const r = rng(31);
  const colors = ['#f43f5e', '#f97316', '#facc15', '#a855f7', '#3b82f6', '#ec4899', '#fff'];
  let flowers = '';
  for (let i = 0; i < 22; i += 1) flowers += flower(30 + r() * 1140, 600 + r() * 220, colors[i % colors.length], 0.8 + r() * 0.6);
  const butterfly = (x, y, a, b) => `<g transform="translate(${x} ${y})"><ellipse cx="-35" cy="-20" rx="40" ry="30" fill="${a}"/><ellipse cx="35" cy="-20" rx="40" ry="30" fill="${a}"/><ellipse cx="-28" cy="22" rx="28" ry="22" fill="${b}"/><ellipse cx="28" cy="22" rx="28" ry="22" fill="${b}"/><circle cx="-35" cy="-20" r="10" fill="#fff"/><circle cx="35" cy="-20" r="10" fill="#fff"/><rect x="-6" y="-40" width="12" height="80" rx="6" fill="#111827"/><path d="M-3 -40 q-15 -30 -30 -30 M3 -40 q15 -30 30 -30" stroke="#111827" stroke-width="4" fill="none"/></g>`;
  return svg(`${sky('s', '#bae6fd', '#f0f9ff')}${sun(140, 130, 65)}${cloud(480, 110)}${cloud(900, 160, 0.8)}
<path d="M0 520 Q300 460 600 520 T1200 500 V900 H0Z" fill="#4ade80"/>
<g transform="translate(860 330)"><rect x="0" y="80" width="230" height="170" fill="#fde68a" stroke="#a16207" stroke-width="6"/><path d="M-25 90 L115 -20 L255 90Z" fill="#2563eb"/><rect x="90" y="150" width="55" height="100" fill="#92400e"/><rect x="25" y="120" width="45" height="45" fill="#bae6fd" stroke="#a16207" stroke-width="5"/><rect x="165" y="120" width="45" height="45" fill="#bae6fd" stroke="#a16207" stroke-width="5"/></g>
${flowers}
${butterfly(420, 300, '#f97316', '#facc15')}${butterfly(680, 420, '#a855f7', '#f472b6')}
<g transform="translate(260 520)"><ellipse rx="50" ry="40" fill="#dc2626"/><path d="M0 -40 V40" stroke="#111827" stroke-width="5"/><circle cx="-22" cy="-10" r="9" fill="#111827"/><circle cx="22" cy="10" r="9" fill="#111827"/><circle cx="-18" cy="20" r="8" fill="#111827"/><circle cx="20" cy="-18" r="8" fill="#111827"/><circle cx="0" cy="-50" r="20" fill="#111827"/></g>
<g transform="translate(600 560)"><ellipse rx="45" ry="32" fill="#facc15"/><path d="M-20 -30 v60 M5 -32 v64 M28 -26 v52" stroke="#111827" stroke-width="10"/><ellipse cx="-12" cy="-40" rx="22" ry="14" fill="#e0f2fe" opacity="0.9"/><ellipse cx="14" cy="-44" rx="22" ry="14" fill="#e0f2fe" opacity="0.9"/>${eye(-30, -5, 5)}</g>
<g transform="translate(1000 760)"><path d="M-80 30 H70 Q90 30 90 10" stroke="#a3e635" stroke-width="28" stroke-linecap="round" fill="none"/><circle cx="-10" cy="-10" r="55" fill="#f59e0b"/><path d="M-10 -10 m0 -40 a40 40 0 1 1 -1 0 m1 15 a25 25 0 1 0 1 0" stroke="#b45309" stroke-width="8" fill="none"/><path d="M80 10 l10 -40 M88 10 l20 -35" stroke="#a3e635" stroke-width="6"/></g>`);
};

const winter = () => {
  const r = rng(47);
  let flakes = '';
  for (let i = 0; i < 70; i += 1) flakes += `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * 620).toFixed(0)}" r="${(3 + r() * 6).toFixed(1)}" fill="#fff" opacity="0.9"/>`;
  return svg(`${sky('s', '#1e3a8a', '#93c5fd')}<circle cx="1030" cy="130" r="70" fill="#fef9c3"/><circle cx="1055" cy="115" r="60" fill="#2b4a9a" opacity="0.0"/>
<path d="M0 520 Q250 430 500 520 T1000 500 T1200 470 V900 H0Z" fill="#e0f2fe"/><path d="M0 640 Q300 580 600 650 T1200 630 V900 H0Z" fill="#fff"/>
${pine(90, 520, 1, '#166534', true)}${pine(220, 480, 0.8, '#15803d', true)}${pine(1120, 520, 1.1, '#166534', true)}${pine(990, 540, 0.75, '#14532d', true)}
<g transform="translate(640 360)"><rect x="0" y="80" width="260" height="180" fill="#b45309"/><path d="M0 120 H260 M0 160 H260 M0 200 H260 M0 240 H260" stroke="#92400e" stroke-width="5"/><path d="M-30 95 L130 -20 L290 95Z" fill="#7f1d1d"/><path d="M-30 95 L130 -20 L290 95 L270 100 L130 0 L-10 100Z" fill="#fff"/><rect x="105" y="160" width="55" height="100" fill="#451a03"/><rect x="30" y="130" width="50" height="50" fill="#fde047"/><rect x="185" y="130" width="50" height="50" fill="#fde047"/>${['#ef4444', '#22c55e', '#facc15', '#3b82f6', '#ec4899', '#ef4444', '#22c55e'].map((c, i) => `<circle cx="${10 + i * 40}" cy="${100 + (i % 2) * 6}" r="8" fill="${c}"/>`).join('')}</g>
<g transform="translate(380 560)"><circle cx="0" cy="130" r="110" fill="#fff" stroke="#cbd5e1" stroke-width="6"/><circle cx="0" cy="0" r="80" fill="#fff" stroke="#cbd5e1" stroke-width="6"/><circle cx="0" cy="-100" r="58" fill="#fff" stroke="#cbd5e1" stroke-width="6"/><rect x="-50" y="-185" width="100" height="40" fill="#111827"/><rect x="-70" y="-150" width="140" height="14" fill="#111827"/><path d="M0 -95 L60 -85 L0 -75Z" fill="#f97316"/><circle cx="-20" cy="-115" r="8"/><circle cx="20" cy="-115" r="8"/><path d="M-60 -50 Q0 -20 60 -50 L65 -30 Q0 0 -65 -30Z" fill="#dc2626"/><path d="M30 -40 l20 70 l25 -5 l-20 -65z" fill="#dc2626"/>${[0, 40, 90, 140].map((y) => `<circle cx="0" cy="${y}" r="9" fill="#111827"/>`).join('')}<path d="M-75 0 L-170 -60 M-150 -48 l-20 -30 M75 0 L170 -60 M150 -48 l25 -25" stroke="#78350f" stroke-width="9" stroke-linecap="round"/></g>
<g transform="translate(860 740)"><ellipse rx="55" ry="75" fill="#111827"/><ellipse cy="12" rx="38" ry="58" fill="#fff"/><circle cy="-70" r="40" fill="#111827"/>${eye(-14, -75, 6)}${eye(14, -75, 6)}<path d="M-10 -58 L10 -58 L0 -44Z" fill="#f97316"/><ellipse cx="-22" cy="75" rx="20" ry="9" fill="#f97316"/><ellipse cx="22" cy="75" rx="20" ry="9" fill="#f97316"/><path d="M-45 -28 h90 v14 h-90z" fill="#22c55e"/></g>
${flakes}`);
};

const balloons = () => {
  const balloon = (x, y, s, cols) => {
    let stripes = '';
    const n = cols.length;
    for (let i = 0; i < n; i += 1) {
      const x0 = -100 + (200 / n) * i; const x1 = x0 + 200 / n;
      stripes += `<path d="M${x0 * 0.5} 120 Q${x0 * 1.1} 0 ${x0} -40 Q${x0} -150 0 -150 Q${x1} -150 ${x1} -40 Q${x1 * 1.1} 0 ${x1 * 0.5} 120Z" fill="${cols[i]}"/>`;
    }
    return `<g transform="translate(${x} ${y}) scale(${s})"><clipPath id="b${x}"><path d="M0 -150 C110 -150 120 -40 100 0 C80 50 50 90 40 120 H-40 C-50 90 -80 50 -100 0 C-120 -40 -110 -150 0 -150Z"/></clipPath><g clip-path="url(#b${x})"><rect x="-130" y="-160" width="260" height="290" fill="${cols[0]}"/>${stripes}</g><path d="M-35 125 L-25 175 M35 125 L25 175" stroke="#78350f" stroke-width="4"/><rect x="-32" y="172" width="64" height="48" rx="6" fill="#b45309"/><path d="M-32 185 H32" stroke="#78350f" stroke-width="4"/></g>`;
  };
  let patch = '';
  const fields = ['#bef264', '#86efac', '#fde68a', '#4ade80', '#a3e635', '#facc15'];
  for (let i = 0; i < 9; i += 1) patch += `<path d="M${i * 150 - 80} 900 L${i * 140 + 40} 640 L${i * 140 + 180} 640 L${i * 150 + 70} 900Z" fill="${fields[i % fields.length]}"/>`;
  return svg(`${sky('s', '#38bdf8', '#fef3c7')}${sun(1090, 110, 55)}${cloud(90, 150, 1.1)}${cloud(620, 90, 0.7)}${cloud(980, 240)}
<path d="M0 640 Q300 560 600 620 T1200 600 V900 H0Z" fill="#65a30d"/>${patch}
<path d="M0 640 Q300 560 600 620 T1200 600" stroke="#365314" stroke-width="6" fill="none"/>
${balloon(300, 330, 1.25, ['#ef4444', '#fde047', '#ef4444', '#fde047', '#ef4444'])}${balloon(720, 260, 1, ['#8b5cf6', '#22d3ee', '#f472b6', '#22d3ee', '#8b5cf6'])}${balloon(980, 420, 0.7, ['#f97316', '#fff', '#22c55e', '#fff'])}${balloon(530, 520, 0.55, ['#3b82f6', '#facc15', '#3b82f6'])}
${[[180, 560], [230, 590], [860, 130]].map(([x, y]) => `<path d="M${x} ${y} q15 -15 30 0 q15 -15 30 0" stroke="#1f2937" stroke-width="5" fill="none"/>`).join('')}`);
};

export const STARTERS = [
  { id: 'farm', draw: farm },
  { id: 'ocean', draw: ocean },
  { id: 'space', draw: space },
  { id: 'dino', draw: dino },
  { id: 'jungle', draw: jungle },
  { id: 'castle', draw: castle },
  { id: 'sweets', draw: sweets },
  { id: 'garden', draw: garden },
  { id: 'winter', draw: winter },
  { id: 'balloons', draw: balloons },
];

const cache = new Map();
/** URL (data:) del SVG de un puzzle de inicio. */
export const starterUrl = (id) => {
  if (!cache.has(id)) {
    const s = STARTERS.find((x) => x.id === id) || STARTERS[0];
    cache.set(id, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s.draw())}`);
  }
  return cache.get(id);
};
export const STARTER_ASPECT = W / H;
