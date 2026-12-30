import { E } from './engine';
const give = (b: Blob, name: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
const nm = () => `elsewhen-${E.save?.cfg.seed ?? 0}-year-${Math.round(E.year)}`;
/** Hands over a page of plain text. */
export function saveText(text: string, name: string) {
  give(new Blob([text], { type: 'text/markdown' }), `${name}.md`);
}
export function savePicture() {
  E.shot = c =>
    c.toBlob(b => {
      if (b) give(b, `${nm()}.png`);
    }, 'image/png');
  E.bump();
}
/** Replays the whole history while recording the map, then hands over the film. */
export function saveFilm() {
  const src = document.querySelector<HTMLCanvasElement>('.map canvas');
  if (!src || E.film) return;
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = Math.round((1280 * src.height) / src.width / 2) * 2;
  const type = ['video/mp4;codecs=avc1.42E01F', 'video/webm;codecs=vp9', 'video/webm'].find(
    t => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t),
  );
  if (!type || !cv.captureStream) {
    E.note('This browser cannot record video. The picture still works.', 'bad');
    return;
  }
  const rec = new MediaRecorder(cv.captureStream(30), { mimeType: type, videoBitsPerSecond: 7e6 });
  const bits: Blob[] = [];
  rec.ondataavailable = e => {
    if (e.data.size) bits.push(e.data);
  };
  rec.onstop = () => {
    E.film = null;
    give(new Blob(bits, { type }), `${nm()}.${type.includes('mp4') ? 'mp4' : 'webm'}`);
    E.note('The film is saved.', 'good');
  };
  E.film = { cv, rec };
  rec.start(1000);
  E.note('Recording the whole history. Leave this tab open.', 'plain');
  E.replay(Math.max(30, (E.f?.year ?? 0) / 40), () => setTimeout(() => rec.stop(), 900));
}
