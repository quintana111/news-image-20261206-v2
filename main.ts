import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as zlib from 'node:zlib';
const W = 1024;
const H = 1024;
const CREAM = [247, 241, 222];
const NAVY = [20, 38, 77];
const RED = [163, 22, 33];
const INK = [26, 26, 26];
const SKY = [188, 215, 234];
const TAN1 = [216, 196, 156];
const TAN2 = [205, 177, 132];
const TAN3 = [201, 173, 126];
const DUST1 = [179, 162, 132];
const DUST2 = [196, 181, 155];
const SUN = [240, 196, 49];
const WIN = [42, 52, 74];
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 6, 8, 16, 31],
  '3': [31, 2, 4, 2, 1, 17, 14], '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14],
  '6': [6, 8, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8], '8': [14, 17, 17, 14, 17, 17, 14],
  '9': [14, 17, 17, 15, 1, 2, 12],
  ' ': [0, 0, 0, 0, 0, 0, 0], '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8],
  ';': [0, 12, 12, 0, 12, 4, 8], ':': [0, 12, 12, 0, 12, 12, 0], '!': [4, 4, 4, 4, 4, 0, 4],
  '?': [14, 17, 1, 6, 4, 0, 4], '\'': [4, 4, 8, 0, 0, 0, 0], '-': [0, 0, 0, 14, 0, 0, 0],
  '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8], '/': [1, 2, 2, 4, 8, 8, 16],
  '%': [25, 26, 2, 4, 8, 11, 19], '$': [4, 15, 20, 14, 5, 30, 4], '&': [12, 18, 20, 8, 21, 18, 13],
  '+': [0, 4, 4, 14, 4, 4, 0], '—': [0, 0, 0, 31, 0, 0, 0]
};
const buf = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) { buf[i * 3] = CREAM[0]; buf[i * 3 + 1] = CREAM[1]; buf[i * 3 + 2] = CREAM[2]; }
function px(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3; buf[o] = c[0]; buf[o + 1] = c[1]; buf[o + 2] = c[2];
}
function fill(x: number, y: number, w: number, h: number, c: number[]): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c);
}
function border(x: number, y: number, w: number, h: number, t: number, c: number[]): void {
  fill(x, y, w, t, c); fill(x, y + h - t, w, t, c); fill(x, y, t, h, c); fill(x + w - t, y, t, h, c);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: number[]): void {
  for (let j = cy - ry; j <= cy + ry; j++) {
    const dy = (j - cy) / ry; const dx = Math.sqrt(Math.max(0, 1 - dy * dy)) * rx;
    for (let i = Math.ceil(cx - dx); i <= Math.floor(cx + dx); i++) px(i, j, c);
  }
}
function glyph(ch: string): number[] {
  const u = (ch >= 'a' && ch <= 'z') ? ch.toUpperCase() : ch;
  return FONT[u] || FONT[' ']!;
}
function measure(t: string, s: number): number { return t.length === 0 ? 0 : t.length * 6 * s - s; }
function drawText(t: string, x: number, y: number, s: number, c: number[]): void {
  for (let k = 0; k < t.length; k++) {
    const g = glyph(t[k]!); const ox = x + k * 6 * s;
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
      if ((g[r]! >> (4 - col)) & 1) fill(ox + col * s, y + r * s, s, s, c);
    }
  }
}
function wrap(t: string, maxW: number, s: number): string[] {
  const words = t.split(' '); const lines: string[] = []; let cur = '';
  for (const w of words) {
    const trial = cur === '' ? w : cur + ' ' + w;
    if (measure(trial, s) <= maxW) cur = trial;
    else { if (cur !== '') lines.push(cur); cur = w; }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}
function drawLines(lines: string[], x: number, y: number, pitch: number, s: number, c: number[]): void {
  for (let i = 0; i < lines.length; i++) drawText(lines[i]!, x, y + i * pitch, s, c);
}
const LEAD_HEAD = 'ISRAEL KILLS HAMAS MILITARY CHIEF IN GAZA STRIKE';
const LEAD_BODY = 'An Israeli airstrike before dawn hit an apartment building in Gaza City and killed Nafiz Sobaih, the head of the military wing of Hamas. Three other senior commanders were also killed, Hamas said, and six people died in all, among them two children.';
const MID_A_HEAD = 'FIVE TANKERS BURN IN HORMUZ AS US PROBES F-16 LOSS';
const MID_A_BODY = 'Iran said five oil tankers caught fire in the Strait of Hormuz after explosions during ship-to-ship transfers. The US is probing the F-16 loss.';
const MID_B_HEAD = 'SAUDI COALITION HITS HOUTHIS AS RIYADH THREATENED';
const MID_B_BODY = 'The Saudi-led coalition hit back after Houthi attacks on Saudi territory. A missile hit Farasan port. The Houthis threatened Riyadh in turn.';
const SM_A_HEAD = 'EIGHT HOSTAGES KILLED IN PAKISTAN MINE ATTACK';
const SM_A_BODY = 'Eight hostages were killed after militants stormed the Reko Diq copper mine in Pakistan.';
const SM_B_HEAD = 'TUNNEL FIRE IN CHINA KILLS 26';
const SM_B_BODY = 'A tunnel fire in Fujian killed 26 people after a truck caught fire.';
const SM_C_HEAD = 'MI6 CHIEF: 600,000 RUSSIAN TROOPS KILLED';
const SM_C_BODY = 'The head of British MI6 said more than 600,000 Russian troops have been killed in Ukraine.';
const TODAY: string[] = [
  'China tested satellite-based missile interception, Reuters reports',
  'Russian strikes kill 12 across Ukraine; Nizhyn plant hit, 7 dead',
  'Trump names Mike Waltz White House press secretary',
  'TSMC breaks ground on fifth Arizona fab; Trump attends',
  'Trump warns firms not building in US face 300% tariffs',
  'US jobs: November payrolls fall 6,000; S&P 500 drops 1.47%',
  'Bitcoin falls below $41,000 on AI encryption fears',
  'Christine Lagarde elected chair of World Economic Forum',
  'Chelsea rout Liverpool 3-0; Barcola sent off',
  'Man Utd fans block team bus; kickoff delayed 95 minutes, then 3-1 win',
  'Mangione lawyers ask judge for 25-year maximum sentence',
  'Five killed in incident at Russian nuclear centre',
  'Hezbollah launches political movement to defend existence',
  'Budanov: Ukraine needs peace backed by force',
  'Estonia warns it will close Baltic Sea if NATO attacked',
  'Yemeni army reports 553 operations against Houthis',
  'Trump firm WLFI token down nearly 70% in a week',
  'OpenAI revenue stalled 20% below target, WSJ reports',
  'Oracle credit-default swaps hit record high',
  'Fed seen raising rates 25 points on 9 December',
  'ICE officers shoot and critically injure Texas man',
  'Democrats seek leverage over Iran war in shutdown talks',
  'Guterres: Hormuz could reopen if US respects Iran nuclear rights',
  'Iran says seven Hormuz reopening terms non-negotiable',
  'Papua riots kill 64; 11,100 flee homes',
  'Nigeria attacks kill at least 64, Red Cross says',
  'Zelensky arrives in Britain for Ukraine talks',
  'Eisenkot faces deadline to form government',
  'Verstappen wins Abu Dhabi Grand Prix',
  'Australia under-16 social media ban hits 1.5m accounts',
  'Gaia releases 2-billion-star map',
  'China fires water cannon at vessel in South China Sea'
];
fill(0, 0, W, 104, NAVY);
drawText('THE SUNDAY DESK', Math.floor((W - measure('THE SUNDAY DESK', 6)) / 2), 31, 6, [255, 255, 255]);
fill(0, 104, W, 4, RED);
drawText('SUNDAY 6 DECEMBER 2026', 24, 118, 2, INK);
drawText('WORLD NEWS IN ONE IMAGE', Math.floor((W - measure('WORLD NEWS IN ONE IMAGE', 2)) / 2), 118, 2, INK);
drawText('PRICE: ONE DAY', 1000 - measure('PRICE: ONE DAY', 2), 118, 2, INK);
drawText('GAZA CITY', 24, 156, 2, RED);
drawLines(wrap(LEAD_HEAD, 616, 4), 24, 182, 34, 4, NAVY);
drawLines(wrap(LEAD_BODY, 616, 2).slice(0, 7), 24, 300, 17, 2, INK);
border(656, 200, 344, 236, 2, NAVY);
fill(658, 202, 340, 206, SKY);
fill(668, 300, 56, 108, TAN1); fill(728, 270, 62, 138, TAN2); fill(794, 285, 58, 123, TAN1);
fill(856, 260, 60, 148, TAN3); fill(920, 295, 68, 113, TAN1);
fill(752, 270, 38, 14, SKY);
ellipse(760, 255, 34, 18, DUST1); ellipse(785, 240, 28, 16, DUST2); ellipse(735, 245, 24, 14, DUST2);
ellipse(775, 268, 30, 14, DUST1); ellipse(750, 268, 22, 12, DUST2);
ellipse(955, 232, 22, 22, SUN);
fill(953, 202, 4, 6, SUN); fill(982, 230, 8, 4, SUN);
function windows(bx: number, by: number, bw: number): void {
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const wx = bx + 8 + c * 16; if (wx + 10 <= bx + bw - 6) fill(wx, by + 14 + r * 20, 10, 12, WIN);
  }
}
windows(668, 300, 56); windows(794, 285, 58); windows(856, 260, 60); windows(920, 295, 68);
windows(728, 292, 62);
fill(658, 408, 340, 26, CREAM);
drawText('GAZA CITY', 656 + Math.floor((344 - measure('GAZA CITY', 2)) / 2), 414, 2, INK);
border(24, 452, 476, 188, 2, NAVY);
drawText('HORMUZ', 36, 464, 2, RED);
drawLines(wrap(MID_A_HEAD, 452, 3), 36, 486, 24, 3, NAVY);
drawLines(wrap(MID_A_BODY, 452, 2).slice(0, 5), 36, 562, 15, 2, INK);
border(524, 452, 476, 188, 2, NAVY);
drawText('SAUDI STRIKES', 536, 464, 2, RED);
drawLines(wrap(MID_B_HEAD, 452, 3), 536, 486, 24, 3, NAVY);
drawLines(wrap(MID_B_BODY, 452, 2).slice(0, 5), 536, 562, 15, 2, INK);
border(24, 656, 316, 144, 2, NAVY);
drawLines(wrap(SM_A_HEAD, 296, 2), 34, 668, 17, 2, NAVY);
drawLines(wrap(SM_A_BODY, 296, 2).slice(0, 4), 34, 710, 15, 2, INK);
border(356, 656, 312, 144, 2, NAVY);
drawLines(wrap(SM_B_HEAD, 292, 2), 366, 668, 17, 2, NAVY);
drawLines(wrap(SM_B_BODY, 292, 2).slice(0, 4), 366, 710, 15, 2, INK);
border(684, 656, 316, 144, 2, NAVY);
drawLines(wrap(SM_C_HEAD, 296, 2), 694, 668, 17, 2, NAVY);
drawLines(wrap(SM_C_BODY, 296, 2).slice(0, 4), 694, 710, 15, 2, INK);
border(24, 808, 976, 188, 2, NAVY);
drawText('ALSO TODAY', 40, 818, 3, NAVY);
fill(40, 850, 160, 3, RED);
fill(512, 860, 1, 128, NAVY);
for (let i = 0; i < 16; i++) {
  drawText(TODAY[i]!, 40, 860 + i * 8, 1, INK);
  drawText(TODAY[16 + i]!, 524, 860 + i * 8, 1, INK);
}
const FOOT = 'THE SUNDAY DESK \u2014 All stories first reported Sunday 6 December 2026 \u2014 Compiled from wire reports';
drawText(FOOT, Math.floor((W - measure(FOOT, 1)) / 2), 1010, 1, INK);
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[n] = c;
}
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]!) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0); out.write(type, 4, 'ascii'); data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 3 + 1)] = 0;
  Buffer.from(buf.subarray(y * W * 3, (y + 1) * W * 3)).copy(raw, y * (W * 3 + 1) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0))
]);
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
function resolveOut(p: string): string { return path.isAbsolute(p) ? p : path.resolve(scriptDir, p); }
let outPath = '/output/entry.png';
if (process.env.MAKEFUN_OUTPUT_DIR) outPath = resolveOut(path.join(process.env.MAKEFUN_OUTPUT_DIR, 'entry.png'));
else if (process.env.OUTPUT_PATH) outPath = resolveOut(process.env.OUTPUT_PATH);
else if (process.argv[2]) outPath = resolveOut(process.argv[2]);
if (fs.existsSync(outPath) && fs.statSync(outPath).isDirectory()) outPath = path.join(outPath, 'entry.png');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, png);
