// profile.src.svg → assets/profile.svg
// GitHub은 README의 SVG를 그림으로 띄워서 웹 글꼴을 불러오지 못한다.
// 그래서 Pretendard에서 그림에 쓴 글자만 잘라 SVG 안에 넣는다.
//
// 실행: npm i subset-font@2  (아무 폴더)
//       node build/build.mjs <Pretendard ttf가 있는 폴더>
// 글꼴: https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/public/static/alternative/Pretendard-{Regular,SemiBold,Bold}.ttf (OFL)
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const fontDir = process.argv[2];
if (!fontDir) throw new Error('Pretendard ttf가 있는 폴더를 넣어 주세요');
const subsetFont = createRequire(join(fontDir, 'x.js'))('subset-font');

const here = new URL('.', import.meta.url);
let svg = readFileSync(new URL('profile.src.svg', here), 'utf8');

// 눈금자: 노선 길이만큼 8px마다 눈금, 40px마다 긴 눈금
let d = '';
for (let x = 56; x <= 904; x += 8) d += `M${x} ${(x - 56) % 40 === 0 ? 390 : 396}V402`;
svg = svg.replace('<path id="ruler"', `<path d="${d}"`);

// 서비스 화면: build/shots/<이름>.jpg (배포 사이트를 1280x800으로 찍어 848x530으로 줄인 것)
svg = svg.replace(/href="shot:(\w+)"/g, (_, name) =>
  `href="data:image/jpeg;base64,${readFileSync(new URL(`shots/${name}.jpg`, here)).toString('base64')}"`);

const text = [...svg.matchAll(/<text[^>]*>(.*?)<\/text>/g)].map((m) => m[1].replace(/<[^>]+>/g, '')).join('');
const chars = [...new Set(text)].join('');

let faces = '';
for (const [weight, file] of [[400, 'Regular'], [600, 'SemiBold'], [700, 'Bold']]) {
  const woff2 = await subsetFont(readFileSync(join(fontDir, `Pretendard-${file}.ttf`)), chars, { targetFormat: 'woff2' });
  faces += `@font-face { font-family: P; font-weight: ${weight}; src: url(data:font/woff2;base64,${woff2.toString('base64')}) format('woff2'); }\n    `;
}
svg = svg.replace('/*FONTS*/', faces.trim());
writeFileSync(new URL('../assets/profile.svg', here), svg);
console.log(`${chars.length}자, ${(svg.length / 1024).toFixed(1)}KB`);
