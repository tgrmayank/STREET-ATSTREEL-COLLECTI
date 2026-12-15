import UPNG from 'upng-js';
import { b64ToBytes } from './util';

/* PNG (base64) -> {w,h,rgba} at exactly width W (box-filter resample if needed) */
export function decodePng(img, W) {
  const bytes = b64ToBytes(img.base64);
  const png = UPNG.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  let rgba = new Uint8Array(UPNG.toRGBA8(png)[0]);
  let w = png.width, h = png.height;
  if (W && w !== W) {
    const nw = W, nh = Math.max(1, Math.round((h * nw) / w));
    const out = new Uint8Array(nw * nh * 4);
    const sx = w / nw, sy = h / nh;
    for (let y = 0; y < nh; y++) {
      const y0 = Math.floor(y * sy), y1 = Math.max(y0 + 1, Math.min(h, Math.floor((y + 1) * sy)));
      for (let x = 0; x < nw; x++) {
        const x0 = Math.floor(x * sx), x1 = Math.max(x0 + 1, Math.min(w, Math.floor((x + 1) * sx)));
        let r = 0, g = 0, b = 0, n = 0;
        for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
          const i = (yy * w + xx) * 4, a = rgba[i + 3] / 255;
          r += rgba[i] * a + 255 * (1 - a); g += rgba[i + 1] * a + 255 * (1 - a); b += rgba[i + 2] * a + 255 * (1 - a); n++;
        }
        const o = (y * nw + x) * 4;
        out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
      }
    }
    rgba = out; w = nw; h = nh;
  }
  return { w, h, rgba };
}

/* bitmaps -> ESC/POS raster bytes (GS v 0), centered, cut at the end */
export function escpos(bitmaps) {
  const out = [0x1b, 0x40];
  for (const c of bitmaps) {
    const d = c.rgba, wb = Math.ceil(c.w / 8);
    out.push(0x1b, 0x61, 1);
    for (let y0 = 0; y0 < c.h; y0 += 128) {
      const h = Math.min(128, c.h - y0);
      out.push(0x1d, 0x76, 0x30, 0, wb & 255, wb >> 8, h & 255, h >> 8);
      for (let y = y0; y < y0 + h; y++) {
        for (let bx = 0; bx < wb; bx++) {
          let v = 0;
          for (let bit = 0; bit < 8; bit++) {
            const x = bx * 8 + bit;
            if (x < c.w) {
              const i = (y * c.w + x) * 4;
              const a = d[i + 3] / 255;
              const lum = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * a + 255 * (1 - a);
              if (lum < 160) v |= 128 >> bit;
            }
          }
          out.push(v);
        }
      }
    }
    out.push(0x1b, 0x64, 3);
  }
  out.push(0x1d, 0x56, 0x42, 0);
  return new Uint8Array(out);
}
