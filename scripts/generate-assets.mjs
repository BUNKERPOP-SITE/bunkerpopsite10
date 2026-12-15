import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('public/products', { recursive: true });
const prints = [
  '<path d="m300 200 66 100-66 88-66-88z" fill="none" stroke="#b585ff" stroke-width="5"/><path d="M260 310h80M300 230v120" stroke="#b585ff" stroke-width="3"/><text x="300" y="415">NIGHT OPS</text>',
  '<path d="M239 240h122v90H239z" fill="none" stroke="#2e1248" stroke-width="5"/><path d="M260 267v35m-17-17h34m47-10h10m8 18h10" stroke="#2e1248" stroke-width="7"/><text x="300" y="375">PLAYER ONE</text>',
  '<circle cx="300" cy="285" r="60" fill="none" stroke="#b585ff" stroke-width="3"/><path d="m248 335 104-104M255 270h90m-95 20h100m-85 20h70" stroke="#b585ff" stroke-width="4"/><text x="300" y="390">NO SIGNAL</text>',
  '<path d="m244 320 56-90 56 90zm20 0 36-56 36 56" fill="none" stroke="#f1eaff" stroke-width="4"/><circle cx="300" cy="275" r="69" fill="none" stroke="#f1eaff" stroke-width="2"/><text x="300" y="395">FREE TERRITORY</text>',
  '<ellipse cx="300" cy="285" rx="75" ry="25" transform="rotate(-30 300 285)" fill="none" stroke="#2e1248" stroke-width="4"/><circle cx="300" cy="285" r="43" fill="#2e1248"/><path d="m365 222 6 13 13 6-13 6-6 13-6-13-13-6 13-6z" fill="#7625e6"/><text x="300" y="395">FINAL FRONTIER</text>',
  '<path d="M250 280c0-64 100-64 100 0v35l-25 15v30h-50v-30l-25-15z" fill="none" stroke="#f1eaff" stroke-width="4"/><path d="m267 282 20 7m26 0 20-7m-33 22-7 12h14zm-15 32v24m15-24v24m15-24v24" stroke="#f1eaff" stroke-width="5"/><text x="300" y="410">SKULL PROTOCOL</text>',
  '<circle cx="300" cy="285" r="63" fill="none" stroke="#f1eaff" stroke-width="3"/><path d="m300 230 19 55-19 55-19-55z" fill="#f1eaff"/><path d="M225 285h150m-75-75v150" stroke="#f1eaff" stroke-width="2"/><text x="300" y="395">EXPLORE MORE</text>',
  '<path d="M240 325h120m-100-20h80m-60-20h40m-20-65v145" stroke="#2e1248" stroke-width="4"/><circle cx="300" cy="275" r="60" fill="none" stroke="#2e1248" stroke-width="3"/><text x="300" y="395">OFF THE RADAR</text>',
];
function shirt(color, print) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 680"><defs><linearGradient id="fabric" x1="0" x2="1" y2=".4"><stop stop-color="#000" stop-opacity=".32"/><stop offset=".25" stop-color="#fff" stop-opacity=".09"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity=".13"/></linearGradient><filter id="shadow"><feDropShadow dx="2" dy="12" stdDeviation="10" flood-opacity=".13"/></filter></defs><g filter="url(#shadow)"><path d="m220 100-87 32-78 127 97 58 36-52-12 309q124 25 248 0l-12-309 36 52 97-58-78-127-87-32q-80 32-160 0z" fill="${color}"/><path d="m220 100-87 32-78 127 97 58 36-52-12 309q124 25 248 0l-12-309 36 52 97-58-78-127-87-32q-80 32-160 0z" fill="url(#fabric)"/><path d="M220 100q80 125 160 0l-15-3q-65 83-130 0z" fill="#000" opacity=".45"/><path d="m133 132 55 133m279-133-55 133M180 561q120 22 240 0M72 253l80 48m296 0 80-48" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="2"/><path d="m205 190-10 310m200-310 10 310" stroke="#fff" opacity=".035" stroke-width="8"/><g text-anchor="middle" font-family="monospace" font-weight="bold" font-size="16" letter-spacing="3" fill="${color === '#d4bbff' ? '#2e1248' : '#f1eaff'}">${print}<text x="300" y="445" font-size="7" letter-spacing="4">BUNKERPOP / ORIGINAL CONCEPT</text></g></g></svg>`;
}
prints.forEach((print, index) => {
  const color = [
    '#131217',
    '#d4bbff',
    '#131217',
    '#6822bd',
    '#d4bbff',
    '#131217',
    '#6822bd',
    '#d4bbff',
  ][index];
  writeFileSync(
    `public/products/${String(index + 1).padStart(2, '0')}.svg`,
    shirt(color, print),
  );
});
writeFileSync(
  'public/products/hero.svg',
  shirt(
    '#131217',
    '<path d="m300 180 85 105-85 110-85-110z" fill="none" stroke="#b585ff" stroke-width="6"/><path d="M250 285h100m-50-66v132" stroke="#b585ff" stroke-width="4"/><text x="300" y="424" fill="#b585ff" font-size="29" letter-spacing="-1">BUNKERPOP</text>',
  ),
);
