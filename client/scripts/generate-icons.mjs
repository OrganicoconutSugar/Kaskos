import sharp from 'sharp';
await Promise.all(
  [192, 512].map((size) =>
    sharp('public/icon.svg').resize(size, size).png().toFile(`public/pwa-${size}.png`),
  ),
);
await sharp({
  create: { width: 512, height: 512, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
})
  .composite([
    { input: await sharp('public/icon.svg').resize(360).png().toBuffer(), gravity: 'centre' },
  ])
  .png()
  .toFile('public/pwa-512-maskable.png');
