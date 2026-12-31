// Plain-words help for each size slider: a small side or front view of the
// stand with the part the slider changes drawn in orange, and one or two
// sentences. Shown in one shared tooltip next to the panel.

const STAND = '#e6e1d6', EDGE = '#9d968a', LAPTOP = '#3a3a3e', ACCENT = '#e8692c';
const FLOOR = 96; // y of the base's top surface in every drawing

// A peg seen from the side (looking along the laptops' long edge): a flat
// plate with a sloped buttress behind it. `face` is the x of the side that
// touches the laptop; dir -1 puts the buttress on the left, +1 on the right.
function peg(face, dir, fill = STAND) {
  const pts = [[0, 0], [20, 0], [4, 49], [4, 70], [0, 70]]
    .map(([u, z]) => `${face + dir * u},${FLOOR - z}`).join(' ');
  return `<polygon points="${pts}" fill="${fill}" stroke="${EDGE}" stroke-width="1"/>`;
}
const base = (x0, x1) =>
  `<rect x="${x0}" y="${FLOOR}" width="${x1 - x0}" height="10" rx="3" fill="${STAND}" stroke="${EDGE}"/>`;
const laptop = (x0, x1, top = 6) =>
  `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="${FLOOR - top}" rx="3" fill="${LAPTOP}"/>`;
// Orange double-headed measurement arrow with an optional label.
function measure(id, x0, y0, x1, y1, text = '', tx, ty) {
  const t = text ? `<text x="${tx}" y="${ty}" fill="${ACCENT}" font-size="11" font-weight="600" text-anchor="middle">${text}</text>` : '';
  return `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${ACCENT}" stroke-width="2"
    marker-start="url(#${id})" marker-end="url(#${id})"/>${t}`;
}
const svg = (id, w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-hidden="true">
  <defs><marker id="${id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
    <path d="M0,0 L10,5 L0,10 z" fill="${ACCENT}"/></marker></defs>${body}</svg>`;

export const TIPS = {
  clearance: {
    title: 'Room in each slot',
    text: 'The slot is a bit wider than the laptop, so it slides in easily. '
      + 'This is how much wider. More room is easier to drop in, but the laptop leans more.',
    picture: svg('mk-clr', 200, 124,
      base(30, 170) + peg(72, -1) + peg(128, 1) + laptop(88, 112)
      + measure('mk-clr', 73, 60, 87, 60) + measure('mk-clr', 113, 60, 127, 60)
      + `<text x="100" y="120" fill="${ACCENT}" font-size="11" font-weight="600" text-anchor="middle">extra room on each side</text>`),
  },
  gap: {
    title: 'Space between laptops',
    text: 'The empty bit of base between one laptop\'s pegs and the next laptop\'s pegs. '
      + 'More space gives your fingers room to grab a laptop, but makes the stand longer.',
    picture: svg('mk-gap', 210, 124,
      base(4, 206) + peg(28, -1) + peg(52, 1) + laptop(33, 47)
      + peg(132, -1) + peg(156, 1) + laptop(137, 151)
      + measure('mk-gap', 73, 90, 111, 90, 'this space', 92, 120)),
  },
  pegHeight: {
    title: 'Peg height',
    text: 'How tall the pegs that hold each laptop up are. '
      + 'Taller pegs hold the laptop steadier, but use more plastic and take longer to print.',
    picture: svg('mk-peg', 200, 112,
      base(30, 170) + peg(76, -1, '#f6c9b0') + peg(100, 1, '#f6c9b0') + laptop(81, 95)
      + measure('mk-peg', 140, FLOOR - 1, 140, FLOOR - 69, 'height', 160, 62)),
  },
  baseWidth: {
    title: 'Base width',
    text: 'How wide the bottom of the stand is, along the laptop\'s long edge (seen from the front here). '
      + 'Wider is harder to tip over, but it has to fit your desk and the 256 mm printer bed.',
    picture: svg('mk-base', 200, 136,
      // the laptop standing behind, as a dashed outline
      `<rect x="4" y="4" width="192" height="${FLOOR - 4}" rx="3" fill="none" stroke="${LAPTOP}" stroke-dasharray="4 3" opacity="0.5"/>`
      // the two peg columns seen from the front: 30 mm wide, tapering to 16
      + `<polygon points="35,${FLOOR} 61,${FLOOR} 54,${FLOOR - 70} 42,${FLOOR - 70}" fill="${STAND}" stroke="${EDGE}"/>`
      + `<polygon points="139,${FLOOR} 165,${FLOOR} 158,${FLOOR - 70} 146,${FLOOR - 70}" fill="${STAND}" stroke="${EDGE}"/>`
      + base(20, 180) + measure('mk-base', 21, 116, 179, 116, 'width', 100, 132)),
  },
};

// Wire the "?" buttons (class "info", data-tip = a TIPS key) to one shared
// tooltip. Hover or focus shows it; a tap toggles it on touch screens.
export function initTips() {
  const tip = document.createElement('div');
  tip.id = 'tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.appendChild(tip);
  let owner = null;

  const show = (btn) => {
    const t = TIPS[btn.dataset.tip];
    if (!t) return;
    owner = btn;
    tip.innerHTML = `<strong>${t.title}</strong>${t.picture}<p>${t.text}</p>`;
    tip.hidden = false;
    const r = btn.getBoundingClientRect();
    const panel = document.getElementById('panel').getBoundingClientRect();
    const h = tip.offsetHeight, w = tip.offsetWidth;
    let left, top;
    if (innerWidth > 760) { // beside the panel, level with the slider
      left = panel.right + 12;
      top = r.top - 24;
    } else {                // phones: panel is at the bottom, so above the button
      left = (innerWidth - w) / 2;
      top = r.top - h - 8;
    }
    tip.style.left = `${Math.max(8, Math.min(left, innerWidth - w - 8))}px`;
    tip.style.top = `${Math.max(8, Math.min(top, innerHeight - h - 8))}px`;
  };
  const hide = () => { tip.hidden = true; owner = null; };

  for (const btn of document.querySelectorAll('button.info')) {
    btn.setAttribute('aria-describedby', 'tip');
    btn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(btn); });
    btn.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(); });
    btn.addEventListener('focus', () => show(btn));
    btn.addEventListener('blur', hide);
    btn.addEventListener('click', (e) => {
      e.preventDefault(); // don't let the label pass the click on to its slider
      if (owner === btn && e.pointerType !== 'mouse') hide(); else show(btn);
    });
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  document.getElementById('panel').addEventListener('scroll', hide);
  addEventListener('resize', hide);
}
