// Watches the clips behind the first page fade into each other, and prints how much of each is seen. A row whose numbers
// jump from 0 to 1 is a hard cut. Takes a picture in the middle of a change. Needs `npx vite preview --port 4173`.
// node scripts/backdrop.mjs [address] [text of a world's button to press after the first change]
import { mkdirSync } from 'node:fs';
import { openBrowser, tellErrors } from './browser.mjs';
const [address = 'http://localhost:4173', world = 'Magic'] = process.argv.slice(2);
mkdirSync('.shots', { recursive: true });
const browser = await openBrowser();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
tellErrors(page);
await page.goto(address);
const watch = async (times, picture) => {
  for (let i = 0; i < times; i++) {
    const seen = await page.evaluate(() =>
      [...document.querySelectorAll('.backdrop video')].map(v => {
        const name = v.currentSrc.split('/').pop();
        return `${name} ${(+getComputedStyle(v).opacity).toFixed(2)} at ${v.currentTime.toFixed(1)} s`;
      }),
    );
    console.log(seen.join(' | ') || 'no clip');
    if (seen.length > 1 && / 0\.[2-8]/.test(seen.at(-1)))
      {await page.screenshot({ path: `.shots/${picture}.png` });}
    await page.waitForTimeout(400);
  }
};
/** Goes to shortly before the end of the clip that plays. */
const skip = () =>
  page.evaluate(() => {
    const film = document.querySelector('.backdrop video');
    film.currentTime = film.duration - 5;
  });
await page.waitForFunction(() => document.querySelector('.backdrop video')?.currentTime > 0.5);
await skip();
await watch(22, 'backdrop-next');
console.log(`now ${world}`);
await page.getByRole('radio', { name: world }).first().click();
await watch(10, 'backdrop-world');
await skip();
console.log('and round again');
await watch(22, 'backdrop-again');
await browser.close();
