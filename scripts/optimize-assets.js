const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

async function toCrispWebpBuffer(inputSource, options = {}) {
  const {
    width,
    height,
    fit = 'inside',
    withoutEnlargement = true,
    sharpen = { sigma: 0.6, m1: 0.9, m2: 1.6 },
    quality = 86,
    alphaQuality = 95,
    smartSubsample = true,
  } = options;

  let pipeline = sharp(inputSource, { failOnError: false }).rotate();

  if (width || height) {
    pipeline = pipeline.resize({
      width,
      height,
      fit,
      kernel: sharp.kernel.lanczos3,
      withoutEnlargement,
    });
  }

  if (sharpen) {
    pipeline = pipeline.sharpen(sharpen);
  }

  return pipeline
    .webp({
      quality,
      alphaQuality,
      effort: 6,
      smartSubsample,
    })
    .toBuffer();
}

async function writeTarget(relPath, buffer) {
  const fullPath = path.join(PUBLIC_DIR, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, buffer);
  const meta = await sharp(buffer).metadata();
  console.log(
    `OK  ${relPath.padEnd(44)} ${meta.width}x${meta.height}  ${(buffer.length / 1024).toFixed(1)} KB`
  );
}

async function main() {
  console.log('Re-optimizing laboratory logos, badges, certificates, and patents to crisp fast WebP...\n');

  // 1. Laboratory logos (max display size on page is 160x160px -> 480px = 3x Retina crispness)
  const ifbilLogoBuf = await toCrispWebpBuffer(path.join(PUBLIC_DIR, 'logo.jpg'), {
    width: 480,
    withoutEnlargement: true,
    sharpen: { sigma: 0.6, m1: 0.9, m2: 1.6 },
    quality: 88,
  });
  await writeTarget('logo-ifbil.webp', ifbilLogoBuf);
  await writeTarget('images/logo-ifbil.webp', ifbilLogoBuf);
  await writeTarget('logo.webp', ifbilLogoBuf);

  const slipcLogoBuf = await toCrispWebpBuffer(path.join(PUBLIC_DIR, 'slipc-logo.jpg'), {
    width: 480,
    withoutEnlargement: true,
    sharpen: { sigma: 0.6, m1: 0.9, m2: 1.6 },
    quality: 88,
  });
  await writeTarget('logo-slipc.webp', slipcLogoBuf);
  await writeTarget('images/logo-slipc.webp', slipcLogoBuf);
  await writeTarget('slipc-logo.webp', slipcLogoBuf);

  const toshfarmiSource = fs.readFileSync(path.join(PUBLIC_DIR, 'logo-toshfarmi.webp'));
  const toshfarmiLogoBuf = await toCrispWebpBuffer(toshfarmiSource, {
    width: 480,
    height: 480,
    fit: 'contain',
    withoutEnlargement: true,
    sharpen: { sigma: 0.6, m1: 0.9, m2: 1.6 },
    quality: 88,
    alphaQuality: 96,
  });
  await writeTarget('logo-toshfarmi.webp', toshfarmiLogoBuf);
  await writeTarget('images/logo-toshfarmi.webp', toshfarmiLogoBuf);

  // 2. Certification badges (rendered ~80-112px tall -> 400-480px wide with transparency)
  const isoBadgeBuf = await toCrispWebpBuffer(
    path.join(PUBLIC_DIR, 'images/badges/iso-17025-certified-badge.png'),
    {
      width: 480,
      withoutEnlargement: false,
      sharpen: { sigma: 0.55, m1: 0.8, m2: 1.4 },
      quality: 88,
      alphaQuality: 96,
    }
  );
  await writeTarget('images/badges/iso-17025-certified-badge.webp', isoBadgeBuf);

  const glpBadgeBuf = await toCrispWebpBuffer(
    path.join(PUBLIC_DIR, 'images/badges/glp-certified-badge.png'),
    {
      width: 400,
      withoutEnlargement: false,
      sharpen: { sigma: 0.55, m1: 0.8, m2: 1.4 },
      quality: 88,
      alphaQuality: 96,
    }
  );
  await writeTarget('images/badges/glp-certified-badge.webp', glpBadgeBuf);

  // 3. Certificates (preserve native crisp text resolution, apply mild sharpening, convert JPG -> fast WebP)
  const licenseCertBuf = await toCrispWebpBuffer(path.join(PUBLIC_DIR, 'certificate.jpg'), {
    sharpen: { sigma: 0.65, m1: 1.0, m2: 1.8 },
    quality: 86,
  });
  await writeTarget('certificate.webp', licenseCertBuf);

  const glpP1Buf = await toCrispWebpBuffer(path.join(PUBLIC_DIR, 'glp-certificate-p1.jpg'), {
    sharpen: { sigma: 0.65, m1: 1.0, m2: 1.8 },
    quality: 86,
  });
  await writeTarget('glp-certificate-p1.webp', glpP1Buf);

  const glpP2Buf = await toCrispWebpBuffer(path.join(PUBLIC_DIR, 'glp-certificate-p2.jpg'), {
    sharpen: { sigma: 0.65, m1: 1.0, m2: 1.8 },
    quality: 86,
  });
  await writeTarget('glp-certificate-p2.webp', glpP2Buf);

  // 4. Handover ceremony photo (buffer existing 4k source -> fast 1200w default + crisp 1920w srcset)
  const handoverSource = fs.readFileSync(
    path.join(PUBLIC_DIR, 'images/certificate-handover-4k.webp')
  );
  const handoverStdBuf = await toCrispWebpBuffer(handoverSource, {
    width: 1200,
    withoutEnlargement: true,
    sharpen: { sigma: 0.6, m1: 0.9, m2: 1.5 },
    quality: 84,
  });
  await writeTarget('images/certificate-handover.webp', handoverStdBuf);

  const handoverHiBuf = await toCrispWebpBuffer(handoverSource, {
    width: 1920,
    withoutEnlargement: true,
    sharpen: { sigma: 0.55, m1: 0.85, m2: 1.4 },
    quality: 82,
  });
  await writeTarget('images/certificate-handover-4k.webp', handoverHiBuf);

  // 5. Patents (buffer each WebP -> sharpen text/seals -> compact fast WebP)
  const patentFiles = [
    'images/patents/patent-fap-2647.webp',
    'images/patents/patent-iap-7952.webp',
    'images/patents/patent-iap-8557.webp',
  ];
  for (const rel of patentFiles) {
    const srcBuf = fs.readFileSync(path.join(PUBLIC_DIR, rel));
    const outBuf = await toCrispWebpBuffer(srcBuf, {
      sharpen: { sigma: 0.6, m1: 1.0, m2: 1.7 },
      quality: 83,
    });
    await writeTarget(rel, outBuf);
  }

  console.log('\nDone!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
