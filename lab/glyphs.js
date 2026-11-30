// Top-down SVG glyphs (box -50..50) used for palette icons and the simple 2D view. Colours come in
// as hex so a recoloured object looks the same in 2D and 3D.

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f)));
  return `rgb(${ch.join(",")})`;
};
const shadow = (rx, ry, dx = 4, dy = 6) => `<ellipse cx="${dx}" cy="${dy}" rx="${rx}" ry="${ry}" fill="rgba(70,55,95,.18)"/>`;
const petal = (n, d, rx, ry, fill, rot0 = 0) => Array.from({ length: n }, (_, i) => `<ellipse rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${rot0 + (360 / n) * i}) translate(0 ${-d})"/>`).join("");

export const GARDEN_GLYPHS = {
  stoneRound: c => `${shadow(30, 26)}<ellipse rx="30" ry="26" fill="${c}"/><ellipse cx="-8" cy="-9" rx="14" ry="9" fill="${shade(c, 0.35)}" opacity=".55"/><ellipse cy="12" rx="22" ry="9" fill="${shade(c, -0.18)}" opacity=".4"/>`,
  stoneFlat: c => `${shadow(38, 24)}<ellipse rx="38" ry="25" fill="${c}"/><ellipse cx="-10" cy="-7" rx="19" ry="9" fill="${shade(c, 0.35)}" opacity=".5"/>`,
  stoneTall: c => `${shadow(17, 24)}<ellipse rx="17" ry="23" fill="${shade(c, -0.1)}"/><ellipse cx="-3" cy="-6" rx="9" ry="12" fill="${shade(c, 0.3)}" opacity=".6"/>`,
  pebbles: c => `${shadow(26, 14, 3, 6)}<ellipse cx="-12" cy="2" rx="14" ry="11" fill="${c}"/><ellipse cx="14" cy="-8" rx="10" ry="8" fill="${shade(c, 0.1)}"/><ellipse cx="8" cy="14" rx="8" ry="7" fill="${shade(c, -0.1)}"/>`,
  path: c => `${shadow(40, 14)}<ellipse cx="-27" cy="3" rx="16" ry="12" fill="${c}"/><ellipse cx="0" cy="-3" rx="16" ry="12" fill="${shade(c, 0.12)}"/><ellipse cx="27" cy="4" rx="16" ry="12" fill="${shade(c, -0.08)}"/>`,
  pond: c => `<ellipse rx="40" ry="28" fill="#9fc3c8"/><ellipse cx="-8" cy="-6" rx="22" ry="11" fill="#c6e0e2" opacity=".6"/><ellipse cx="14" cy="6" rx="7" ry="4.5" fill="#7a9772"/>` + Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283; return `<ellipse cx="${(Math.cos(a) * 41).toFixed(1)}" cy="${(Math.sin(a) * 29).toFixed(1)}" rx="8" ry="6" fill="${i % 2 ? c : shade(c, 0.1)}"/>`; }).join(""),
  bridge: c => `${shadow(40, 18)}<rect x="-42" y="-17" width="84" height="34" rx="8" fill="${shade(c, -0.12)}"/>` + Array.from({ length: 7 }, (_, i) => `<rect x="${-37 + i * 11.5}" y="-15" width="8.5" height="30" rx="2.4" fill="${c}"/>`).join("") + `<rect x="-42" y="-19" width="84" height="4" rx="2" fill="${shade(c, -0.25)}"/><rect x="-42" y="15" width="84" height="4" rx="2" fill="${shade(c, -0.25)}"/>`,
  succulent: c => `${shadow(24, 22)}<circle r="22" fill="${c}"/>${petal(5, 10, 6, 13, "#7f9d77", 10)}${petal(7, 6, 5, 9, "#93b08a")}${petal(6, 2.5, 3.5, 6, "#a8c19f", 20)}`,
  fern: c => `${shadow(28, 14, 3, 8)}${Array.from({ length: 11 }, (_, i) => `<ellipse rx="4.5" ry="23" fill="${i % 2 ? shade(c, -0.1) : c}" transform="rotate(${i * 32.7}) translate(0 -17)"/>`).join("")}<circle r="5" fill="${shade(c, -0.25)}"/>`,
  flower: c => `${shadow(22, 20)}${petal(8, 13, 7, 13, c)}<circle r="8" fill="#e0b45c"/><circle cx="-2" cy="-2" r="3" fill="#f0d08a" opacity=".7"/>`,
  moss: c => `${shadow(30, 24, 3, 5)}<path d="M-30 4 C-33 -12 -14 -26 0 -22 C16 -28 32 -14 28 4 C30 20 8 26 -4 24 C-20 26 -34 18 -30 4Z" fill="${c}"/><circle cx="-8" cy="-6" r="7" fill="${shade(c, 0.18)}" opacity=".7"/><circle cx="12" cy="6" r="6" fill="${shade(c, 0.12)}" opacity=".7"/><circle cx="-4" cy="12" r="5" fill="${shade(c, -0.15)}" opacity=".6"/>`,
  mushroom: c => `${shadow(26, 24)}<circle r="26" fill="${c}"/><circle cx="-8" cy="-9" r="12" fill="${shade(c, 0.28)}" opacity=".5"/><circle cx="-4" cy="-12" r="4.5" fill="#fbf6ec"/><circle cx="12" cy="-2" r="5.5" fill="#fbf6ec"/><circle cx="-12" cy="10" r="4" fill="#fbf6ec"/><circle cx="6" cy="14" r="3.4" fill="#fbf6ec"/>`,
  lantern: c => `${shadow(17, 17)}<rect x="-15" y="-15" width="30" height="30" rx="5" fill="#fbe9c4"/><rect x="-18" y="-18" width="36" height="36" rx="6" fill="none" stroke="#b88b5e" stroke-width="4"/><path d="M-18 -18 L18 18 M18 -18 L-18 18" stroke="${c}" stroke-width="3" opacity=".9"/><circle r="5" fill="#fff6dc"/>`,
};

export const TABLE_GLYPHS = {
  stoneA: c => `${shadow(21, 18)}<ellipse rx="21" ry="18" fill="${c}"/><ellipse cx="-6" cy="-6" rx="9" ry="6" fill="${shade(c, 0.5)}" opacity=".6"/>`,
  stoneB: c => `${shadow(28, 19)}<ellipse rx="28" ry="19" fill="${c}"/><ellipse cx="-8" cy="-5" rx="13" ry="6" fill="${shade(c, 0.5)}" opacity=".55"/>`,
  star: c => {
    const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 5, r = i % 2 ? 13 : 29; pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`); }
    return `${shadow(28, 26)}<polygon points="${pts.join(" ")}" fill="${c}" stroke="${c}" stroke-width="7" stroke-linejoin="round"/><polygon points="${pts.join(" ")}" fill="${shade(c, 0.25)}" opacity=".45" transform="scale(.6)"/>`;
  },
  spinner: c => `${shadow(30, 28)}${[0, 120, 240].map(a => `<circle r="14" fill="${c}" transform="rotate(${a}) translate(0 -19)"/>`).join("")}<circle r="22" fill="${c}"/>${[0, 120, 240].map(a => `<circle r="6" fill="#f6ecdb" transform="rotate(${a}) translate(0 -19)"/>`).join("")}<circle r="7.5" fill="#c9a45c"/>`,
  ring: c => `${shadow(26, 24)}<circle r="22" fill="none" stroke="${c}" stroke-width="15"/><circle r="22" fill="none" stroke="${shade(c, 0.4)}" stroke-width="4" opacity=".5" transform="translate(-2 -2)"/>`,
  cube: c => `${shadow(24, 24)}<rect x="-23" y="-23" width="46" height="46" rx="13" fill="${c}"/><rect x="-16" y="-17" width="26" height="14" rx="7" fill="${shade(c, 0.3)}" opacity=".5"/>`,
};

export function glyphSvg(markup, size = 40) {
  return `<svg class="lab-glyph" viewBox="-50 -50 100 100" width="${size}" height="${size}" aria-hidden="true" focusable="false">${markup}</svg>`;
}
