import { expect, test } from '@playwright/test';

type Fixture = { name: string; draw: (ctx: CanvasRenderingContext2D) => void };

const fixtures: Fixture[] = [
  {
    name: 'flat-logo',
    draw: ctx => {
      ctx.fillStyle = '#f8f7f2'; ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#14213d'; ctx.fillRect(12, 12, 104, 104);
      ctx.fillStyle = '#fca311'; ctx.beginPath(); ctx.arc(64, 64, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(57, 27, 14, 74);
    }
  },
  {
    name: 'thin-apparel-lines',
    draw: ctx => {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        ctx.beginPath(); ctx.moveTo(14 + i * 15, 14); ctx.lineTo(14 + i * 15, 114); ctx.stroke();
      }
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(12, 64); ctx.bezierCurveTo(42, 28, 86, 100, 116, 64); ctx.stroke();
    }
  },
  {
    name: 'nested-holes',
    draw: ctx => {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#2563eb'; ctx.fillRect(12, 12, 104, 104);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(30, 30, 68, 68);
      ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(64, 64, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(64, 64, 8, 0, Math.PI * 2); ctx.fill();
    }
  },
  {
    name: 'near-touching-regions',
    draw: ctx => {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#16a34a'; ctx.fillRect(12, 20, 48, 88);
      ctx.fillStyle = '#9333ea'; ctx.fillRect(62, 20, 54, 88);
      ctx.fillStyle = '#111827'; ctx.fillRect(60, 20, 2, 88);
    }
  },
  {
    name: 'primitive-shapes',
    draw: ctx => {
      ctx.fillStyle = '#f1f5f9'; ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#0f766e'; ctx.beginPath(); ctx.ellipse(36, 38, 22, 15, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ea580c'; ctx.beginPath(); ctx.roundRect(70, 16, 42, 42, 9); ctx.fill();
      ctx.fillStyle = '#7c3aed'; ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 13 : 28;
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const x = 64 + Math.cos(a) * r, y = 91 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    }
  }
];

test('reconstruction benchmark records image error and SVG complexity for artwork fixtures', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/');
  const results: Array<{ fixture: string; mae: number; psnr: number; pathCount: number; svgBytes: number }> = [];

  for (const fixture of fixtures) {
    test.info().annotations.push({ type: 'benchmark-fixture', description: `Processing ${fixture.name}` });
    console.log(`VECTORARIN_BENCHMARK_START ${fixture.name}`);
    const source = await page.evaluate(async (name) => {
      const fixtureDraw = (ctx: CanvasRenderingContext2D) => {
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 128, 128);
        if (name === 'flat-logo') {
          ctx.fillStyle = '#14213d'; ctx.fillRect(12, 12, 104, 104);
          ctx.fillStyle = '#fca311'; ctx.beginPath(); ctx.arc(64, 64, 34, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.fillRect(57, 27, 14, 74);
        } else if (name === 'thin-apparel-lines') {
          ctx.strokeStyle = '#111827'; ctx.lineWidth = 2;
          for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(14 + i * 15, 14); ctx.lineTo(14 + i * 15, 114); ctx.stroke(); }
          ctx.strokeStyle = '#e63946'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(12, 64); ctx.bezierCurveTo(42, 28, 86, 100, 116, 64); ctx.stroke();
        } else if (name === 'nested-holes') {
          ctx.fillStyle = '#2563eb'; ctx.fillRect(12, 12, 104, 104);
          ctx.fillStyle = '#fff'; ctx.fillRect(30, 30, 68, 68);
          ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(64, 64, 20, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(64, 64, 8, 0, Math.PI * 2); ctx.fill();
        } else if (name === 'near-touching-regions') {
          ctx.fillStyle = '#16a34a'; ctx.fillRect(12, 20, 48, 88);
          ctx.fillStyle = '#9333ea'; ctx.fillRect(62, 20, 54, 88);
          ctx.fillStyle = '#111827'; ctx.fillRect(60, 20, 2, 88);
        } else {
          ctx.fillStyle = '#0f766e'; ctx.beginPath(); ctx.ellipse(36, 38, 22, 15, 0.25, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ea580c'; ctx.beginPath(); ctx.roundRect(70, 16, 42, 42, 9); ctx.fill();
          ctx.fillStyle = '#7c3aed'; ctx.beginPath();
          for (let i = 0; i < 10; i++) { const r = i % 2 ? 13 : 28; const a = -Math.PI / 2 + i * Math.PI / 5; const x = 64 + Math.cos(a) * r, y = 91 + Math.sin(a) * r; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
          ctx.closePath(); ctx.fill();
        }
      };
      const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 128;
      const ctx = canvas.getContext('2d')!; fixtureDraw(ctx);
      const sourcePixels = Array.from(ctx.getImageData(0, 0, 128, 128).data);
      const blob = await new Promise<Blob>(resolve => canvas.toBlob(value => resolve(value!), 'image/png'));
      return { bytes: Array.from(new Uint8Array(await blob.arrayBuffer())), sourcePixels };
    }, fixture.name);

    const previousSrc = await page.locator('img.vector-image').getAttribute('src').catch(() => null);
    await page.locator('input[type="file"]').first().setInputFiles({
      name: `${fixture.name}.png`, mimeType: 'image/png', buffer: Buffer.from(source.bytes)
    });
    const vector = page.locator('img.vector-image');
    await expect(vector).toBeVisible();
    await expect.poll(() => vector.getAttribute('src')).not.toBe(previousSrc);
    await expect.poll(() => vector.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBe(128);
    const svg = await vector.evaluate(async img => (await (await fetch((img as HTMLImageElement).src)).text()));
    const metrics = await page.evaluate(async ({ svgText, sourcePixels }) => {
      const blob = new Blob([svgText], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      try {
        const image = new Image(); image.src = url; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 128;
        const ctx = canvas.getContext('2d')!; ctx.drawImage(image, 0, 0, 128, 128);
        const output = ctx.getImageData(0, 0, 128, 128).data;
        let error = 0, squared = 0;
        for (let i = 0; i < output.length; i += 4) {
          for (let c = 0; c < 3; c++) { const d = Math.abs(output[i + c] - sourcePixels[i + c]); error += d; squared += d * d; }
        }
        const samples = 128 * 128 * 3;
        const mse = squared / samples;
        return { mae: error / samples, psnr: mse === 0 ? 99 : 10 * Math.log10(255 * 255 / mse), pathCount: (svgText.match(/<path\b/g) || []).length, svgBytes: new Blob([svgText]).size };
      } finally { URL.revokeObjectURL(url); }
    }, { svgText: svg, sourcePixels: source.sourcePixels });
    results.push({ fixture: fixture.name, ...metrics });
    expect(svg).toContain('<svg');
    expect(svg).not.toMatch(/<image\b/i);
  }

  console.log('VECTORARIN_BENCHMARK ' + JSON.stringify(results));
  expect(results).toHaveLength(fixtures.length);
  expect(results.every(result => result.pathCount > 0 && result.svgBytes > 0)).toBeTruthy();
});
