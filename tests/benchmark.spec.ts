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
        for (let channel = 0; channel < 3; channel++) {
          const delta = Math.abs(output[i + channel] - sourcePixels[i + channel]);
          error += delta; squared += delta * delta;
        }
      }
      const samples = 64 * 64 * 3;
      const mse = squared / samples;
      const makeMask = (pixels: ArrayLike<number>) => {
        const mask = new Uint8Array(64 * 64);
        for (let i = 0; i < mask.length; i++) {
          const p = i * 4;
          mask[i] = Math.min(pixels[p], pixels[p + 1], pixels[p + 2]) < 225 ? 1 : 0;
        }
        return mask;
      };
      const topology = (mask: Uint8Array) => {
        const seen = new Uint8Array(mask.length);
        const flood = (start: number, target: number) => {
          const stack = [start]; seen[start] = 1; let touchesEdge = false;
          while (stack.length) {
            const at = stack.pop()!;
            const x = at % 64, y = Math.floor(at / 64);
            if (x === 0 || y === 0 || x === 63 || y === 63) touchesEdge = true;
            const neighbours = [x > 0 ? at - 1 : -1, x < 63 ? at + 1 : -1, y > 0 ? at - 64 : -1, y < 63 ? at + 64 : -1];
            for (const next of neighbours) {
              if (next >= 0 && !seen[next] && mask[next] === target) { seen[next] = 1; stack.push(next); }
            }
          }
          return touchesEdge;
        };
        let components = 0, holes = 0;
        for (let i = 0; i < mask.length; i++) if (mask[i] === 1 && !seen[i]) { components++; flood(i, 1); }
        seen.fill(0);
        for (let i = 0; i < mask.length; i++) if (mask[i] === 0 && !seen[i] && !flood(i, 0)) holes++;
        return { components, holes };
      };
      const sourceMask = makeMask(sourcePixels), outputMask = makeMask(output);
      const edges = (mask: Uint8Array) => {
        const result: number[] = [];
        for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
          const i = y * 64 + x;
          if ((x < 63 && mask[i] !== mask[i + 1]) || (y < 63 && mask[i] !== mask[i + 64])) result.push(i);
        }
        return result;
      };
      const sourceEdges = edges(sourceMask), outputEdges = edges(outputMask);
      const near = (a: number, b: number) => Math.abs(a % 64 - b % 64) <= 1 && Math.abs(Math.floor(a / 64) - Math.floor(b / 64)) <= 1;
      const matchedOutput = outputEdges.filter(a => sourceEdges.some(b => near(a, b))).length;
      const matchedSource = sourceEdges.filter(a => outputEdges.some(b => near(a, b))).length;
      const precision = outputEdges.length ? matchedOutput / outputEdges.length : 0;
      const recall = sourceEdges.length ? matchedSource / sourceEdges.length : 0;
      const boundaryF1 = precision + recall ? 2 * precision * recall / (precision + recall) : 1;
      const sourceTopology = topology(sourceMask), outputTopology = topology(outputMask);
      return {
        mae: error / samples,
        psnr: mse === 0 ? 99 : 10 * Math.log10(255 * 255 / mse),
        boundaryF1,
        sourceComponents: sourceTopology.components,
        outputComponents: outputTopology.components,
        sourceHoles: sourceTopology.holes,
        outputHoles: outputTopology.holes,
        pathCount: (svgText.match(/<path\b/g) || []).length,
        svgBytes: new Blob([svgText]).size
      };
    } finally {
      URL.revokeObjectURL(url);
    }
  }, { svgText: svg, sourcePixels: source.sourcePixels });

  expect(svg).toContain('<svg');
  expect(svg).not.toMatch(/<image\b/i);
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


test('thin-line configuration sweep records reconstruction trade-offs', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/');
  const source = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(7 + i * 12, 7); ctx.lineTo(7 + i * 12, 57); ctx.stroke();
    }
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(6, 32); ctx.bezierCurveTo(21, 14, 43, 50, 58, 32); ctx.stroke();
    const pixels = Array.from(ctx.getImageData(0, 0, 64, 64).data);
    const blob = await new Promise<Blob>(resolve => canvas.toBlob(value => resolve(value!), 'image/png'));
    return { bytes: Array.from(new Uint8Array(await blob.arrayBuffer())), pixels };
  });
  await page.locator('input[type="file"]').first().setInputFiles({
    name: 'thin-line-sweep.png', mimeType: 'image/png', buffer: Buffer.from(source.bytes)
  });
  const vector = page.locator('img.vector-image');
  await expect(vector).toBeVisible();
  await expect.poll(() => vector.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBe(64);

  const measure = async (name: string) => {
    const svg = await vector.evaluate(async img => (await (await fetch((img as HTMLImageElement).src)).text()));
    const result = await page.evaluate(async ({ svgText, sourcePixels }) => {
      const url = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml' }));
      try {
        const image = new Image(); image.src = url; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 64;
        const ctx = canvas.getContext('2d')!; ctx.drawImage(image, 0, 0);
        const output = ctx.getImageData(0, 0, 64, 64).data;
        let absolute = 0, squared = 0;
        for (let i = 0; i < output.length; i += 4) for (let c = 0; c < 3; c++) {
          const d = output[i + c] - sourcePixels[i + c]; absolute += Math.abs(d); squared += d * d;
        }
        const samples = 64 * 64 * 3, mse = squared / samples;
        return {
          mae: absolute / samples,
          psnr: mse === 0 ? 99 : 10 * Math.log10(255 * 255 / mse),
          pathCount: (svgText.match(/<path\\b/g) || []).length,
          svgBytes: new Blob([svgText]).size
        };
      } finally { URL.revokeObjectURL(url); }
    }, { svgText: svg, sourcePixels: source.pixels });
    expect(result.pathCount).toBeGreaterThan(0);
    console.log('VECTORARIN_THIN_SWEEP ' + JSON.stringify({ configuration: name, ...result }));
  };
  const rerender = async () => {
    await expect(page.locator('.processing-banner')).toBeVisible();
    await expect(page.locator('.processing-banner')).toBeHidden({ timeout: 30_000 });
  };

  await measure('color-spline-speckle-4-default');
  await page.getByRole('button', { name: 'Regions' }).click();
  const range = page.locator('input[type="range"]').last();
  await range.evaluate((element: HTMLInputElement) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    setter.call(element, '0');
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await rerender();
  await measure('color-spline-speckle-0');

  await page.getByRole('button', { name: 'binary', exact: true }).click();
  await rerender();
  await measure('binary-spline-speckle-0');

  await page.getByRole('button', { name: 'watershed', exact: true }).click();
  await rerender();
  await measure('watershed-spline-detail-128-speckle-0');

  await page.getByRole('button', { name: 'Palette' }).click();
  await page.getByRole('button', { name: 'polygon', exact: true }).click();
  await rerender();
  await measure('color-polygon-speckle-0');

  await page.getByRole('button', { name: 'pixel', exact: true }).click();
  await rerender();
  await measure('color-pixel-speckle-0');
});
