import { expect, test, type Page } from '@playwright/test';

const fixtures = [
  'flat-logo',
  'thin-apparel-lines',
  'nested-holes',
  'near-touching-regions',
  'primitive-shapes'
] as const;

type FixtureName = typeof fixtures[number];

async function benchmarkFixture(page: Page, name: FixtureName) {
  await page.goto('/');
  const source = await page.evaluate(async (fixtureName) => {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);

    if (fixtureName === 'flat-logo') {
      ctx.fillStyle = '#14213d'; ctx.fillRect(6, 6, 52, 52);
      ctx.fillStyle = '#fca311'; ctx.beginPath(); ctx.arc(32, 32, 17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(29, 13, 7, 38);
    } else if (fixtureName === 'thin-apparel-lines') {
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(7 + i * 12, 7); ctx.lineTo(7 + i * 12, 57); ctx.stroke();
      }
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(6, 32); ctx.bezierCurveTo(21, 14, 43, 50, 58, 32); ctx.stroke();
    } else if (fixtureName === 'nested-holes') {
      ctx.fillStyle = '#2563eb'; ctx.fillRect(6, 6, 52, 52);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(15, 15, 34, 34);
      ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(32, 32, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(32, 32, 4, 0, Math.PI * 2); ctx.fill();
    } else if (fixtureName === 'near-touching-regions') {
      ctx.fillStyle = '#16a34a'; ctx.fillRect(6, 10, 24, 44);
      ctx.fillStyle = '#9333ea'; ctx.fillRect(32, 10, 26, 44);
      ctx.fillStyle = '#111827'; ctx.fillRect(30, 10, 2, 44);
    } else {
      ctx.fillStyle = '#0f766e'; ctx.beginPath(); ctx.ellipse(18, 19, 11, 8, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ea580c'; ctx.beginPath(); ctx.roundRect(35, 8, 21, 21, 5); ctx.fill();
      ctx.fillStyle = '#7c3aed'; ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 6.5 : 14;
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const x = 32 + Math.cos(a) * r, y = 46 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    }

    const sourcePixels = Array.from(ctx.getImageData(0, 0, size, size).data);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(value => value ? resolve(value) : reject(new Error('PNG encoding failed')), 'image/png')
    );
    return { bytes: Array.from(new Uint8Array(await blob.arrayBuffer())), sourcePixels };
  }, name);

  await page.locator('input[type="file"]').first().setInputFiles({
    name: `${name}.png`,
    mimeType: 'image/png',
    buffer: Buffer.from(source.bytes)
  });

  const vector = page.locator('img.vector-image');
  await expect(vector).toBeVisible();
  await expect.poll(() => vector.evaluate(img => (img as HTMLImageElement).naturalWidth), { timeout: 20_000 }).toBe(64);
  const svg = await vector.evaluate(async img => {
    const response = await fetch((img as HTMLImageElement).src);
    if (!response.ok) throw new Error('Could not read generated SVG');
    return response.text();
  });

  const metrics = await page.evaluate(async ({ svgText, sourcePixels }) => {
    const blob = new Blob([svgText], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 64; canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(image, 0, 0, 64, 64);
      const output = ctx.getImageData(0, 0, 64, 64).data;
      let error = 0, squared = 0;
      for (let i = 0; i < output.length; i += 4) {
        for (let c = 0; c < 3; c++) {
          const delta = Math.abs(output[i + c] - sourcePixels[i + c]);
          error += delta; squared += delta * delta;
        }
      }
      const samples = 64 * 64 * 3;
      const mse = squared / samples;
      return {
        mae: error / samples,
        psnr: mse === 0 ? 99 : 10 * Math.log10(255 * 255 / mse),
        pathCount: (svgText.match(/<path\\b/g) || []).length,
        svgBytes: new Blob([svgText]).size
      };
    } finally {
      URL.revokeObjectURL(url);
    }
  }, { svgText: svg, sourcePixels: source.sourcePixels });

  expect(svg).toContain('<svg');
  expect(svg).not.toMatch(/<image\\b/i);
  expect(metrics.pathCount).toBeGreaterThan(0);
  expect(metrics.svgBytes).toBeGreaterThan(0);
  console.log('VECTORARIN_BENCHMARK ' + JSON.stringify({ fixture: name, ...metrics }));
}

for (const fixture of fixtures) {
  test(`benchmark: ${fixture}`, async ({ page }) => {
    test.setTimeout(45_000);
    await benchmarkFixture(page, fixture);
  });
}
