const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const webDir = path.join(root, 'www');
const androidRes = path.join(
  __dirname,
  'android/app/src/main/res'
);

const source = path.join(webDir, 'icon.svg');

const foregroundSvg = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 432 432">
  <g fill="none" stroke="#f5c65e" stroke-width="12">
    <path d="M216 125 72 65l144-58 144 58z" fill="#f5c65e"/>
    <path d="M216 125v35"/>
    <path d="M100 190q58-25 116 12v125q-58-37-116-12z"
          fill="#f5c65e"/>
    <path d="M332 190q-58-25-116 12v125q58-37 116-12z"
          fill="#d99a27"/>
    <path d="M216 202v125" stroke="#fff0bd"/>
    <path d="M125 225q40-13 75 8M125 258q40-13 75 8
             M307 225q-40-13-75 8M307 258q-40-13-75 8"
          stroke="#172747"/>
  </g>
</svg>
`);

async function makeDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

async function writePng(buffer, file, size) {
  await makeDir(path.dirname(file));

  await sharp(buffer)
    .resize(size, size, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .png()
    .toFile(file);
}

async function main() {
  if (!fs.existsSync(source)) {
    throw new Error('www/icon.svg غير موجود');
  }

  const svg = fs.readFileSync(source);

  const webIcons = path.join(webDir, 'assets/icons');

  await writePng(svg, path.join(webIcons, 'icon-192.png'), 192);
  await writePng(svg, path.join(webIcons, 'icon-512.png'), 512);
  await writePng(svg, path.join(webIcons, 'icon-maskable-512.png'), 512);

  const densities = {
    mdpi: 48,
    hdpi: 72,
    xhdpi: 96,
    xxhdpi: 144,
    xxxhdpi: 192
  };

  for (const [density, size] of Object.entries(densities)) {
    const dir = path.join(androidRes, `mipmap-${density}`);

    await makeDir(dir);

    await writePng(
      svg,
      path.join(dir, 'ic_launcher.png'),
      size
    );

    await writePng(
      svg,
      path.join(dir, 'ic_launcher_round.png'),
      size
    );

    await writePng(
      foregroundSvg,
      path.join(dir, 'ic_launcher_foreground.png'),
      size
    );
  }

  const adaptiveDir = path.join(
    androidRes,
    'mipmap-anydpi-v26'
  );

  await makeDir(adaptiveDir);

  const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/medad_icon_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>`;

  fs.writeFileSync(
    path.join(adaptiveDir, 'ic_launcher.xml'),
    adaptiveXml
  );

  fs.writeFileSync(
    path.join(adaptiveDir, 'ic_launcher_round.xml'),
    adaptiveXml
  );

  const valuesDir = path.join(androidRes, 'values');
  await makeDir(valuesDir);

  fs.writeFileSync(
    path.join(valuesDir, 'medad_icon_colors.xml'),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="medad_icon_background">#070B14</color>
</resources>`
  );

  console.log('Medad icons generated successfully.');
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
