// One-off: regenerate site icons and social cards from the originals in design/.
// Run: node scripts/make-icons.ts (needs the `sharp` dev dependency). Outputs are committed; the build does not run this.
import { writeFile } from "node:fs/promises";
import sharp from "sharp";

const AVATAR = "design/avatar.jpg";
const OG = "design/og.png";
const BLACK = { r: 0, g: 0, b: 0 };

/**
 * Square icon flattened onto black. `rgba` keeps a fully opaque alpha channel (alpha = 255 everywhere):
 * Next's ICO decoder rejects PNG entries that are not RGBA.
 */
function icon(size: number, rgba = false) {
  const img = sharp(AVATAR).flatten({ background: BLACK }).resize(size, size, { kernel: "lanczos3" }).removeAlpha();
  return (rgba ? img.ensureAlpha(1) : img).png({ compressionLevel: 9 }).toBuffer();
}

/** ICO container holding PNG-encoded images (supported by all current browsers). */
function ico(images: { size: number; png: Buffer }[]) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  const dir = Buffer.alloc(16 * images.length);
  let offset = header.length + dir.length;
  images.forEach(({ size, png }, i) => {
    const o = i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, o); // width
    dir.writeUInt8(size >= 256 ? 0 : size, o + 1); // height
    dir.writeUInt8(0, o + 2); // palette colors
    dir.writeUInt8(0, o + 3); // reserved
    dir.writeUInt16LE(1, o + 4); // color planes
    dir.writeUInt16LE(32, o + 6); // bits per pixel
    dir.writeUInt32LE(png.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += png.length;
  });
  return Buffer.concat([header, dir, ...images.map((x) => x.png)]);
}

const og = sharp(OG);
const meta = await og.metadata();
// Social card: JPEG, exactly 1200x630, < 300 KB. No twitter-image: X falls back to og:image.
const ogJpg = await (meta.width === 1200 && meta.height === 630 ? og : og.resize(1200, 630, { fit: "cover", position: "centre" }))
  .flatten({ background: BLACK })
  .jpeg({ quality: 85, mozjpeg: true, chromaSubsampling: "4:4:4" })
  .toBuffer();
if (ogJpg.length >= 300_000) throw new Error(`opengraph-image.jpg is ${ogJpg.length} bytes, target < 300 KB`);

await writeFile("src/app/opengraph-image.jpg", ogJpg);
await writeFile("src/app/icon.png", await icon(512));
// Header logo: design/logo.svg, copied to src/assets/logo.svg by hand with the viewBox cropped to the mark.
await writeFile("src/app/apple-icon.png", await icon(180));
// Header background, stretched over the header's content column. The source's leftmost pixel column is grey
// (RGB ~22,21,20 next to ~0), which shows as a light 1 px line on the black header, so it is cropped off.
{
  const src = sharp("design/header-bg.png");
  const { width = 0, height = 0 } = await src.metadata();
  await writeFile("src/assets/header-bg.webp", await src.extract({ left: 1, top: 0, width: width - 1, height }).webp({ quality: 80 }).toBuffer());
}
const sizes = [16, 32, 48];
await writeFile("src/app/favicon.ico", ico(await Promise.all(sizes.map(async (size) => ({ size, png: await icon(size, true) })))));
console.log(`icons written (og source ${meta.width}x${meta.height})`);
