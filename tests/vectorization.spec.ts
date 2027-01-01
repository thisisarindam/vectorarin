import { expect, test } from '@playwright/test';

test('browser WASM converts a generated PNG into a valid SVG', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') pageErrors.push(message.text());
  });

  await page.goto('/');
  const png = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(8, 8, 24, 48);
    ctx.fillStyle = '#1d3557';
    ctx.fillRect(32, 8, 24, 48);
    ctx.fillStyle = '#f4a261';
    ctx.fillRect(24, 24, 16, 16);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(value => value ? resolve(value) : reject(new Error('PNG encoding failed')), 'image/png')
    );
    return new Uint8Array(await blob.arrayBuffer());
  });

  await page.locator('input[type="file"]').first().setInputFiles({
    name: 'wasm-smoke-fixture.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png)
  });

  const vector = page.locator('img.vector-image');
  await expect(vector).toBeVisible();
  await expect.poll(async () => vector.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBe(64);

  const svgText = await vector.evaluate(async img => {
    const response = await fetch((img as HTMLImageElement).src);
    if (!response.ok) throw new Error('Could not read generated SVG blob');
    return response.text();
  });
  expect(svgText).toContain('<svg');
  expect(svgText).toMatch(/<path\b/);
  expect(svgText).toMatch(/<svg[^>]*width="64"[^>]*height="64"/);
  expect(svgText).toContain('xmlns="http://www.w3.org/2000/svg"');
  expect(pageErrors, pageErrors.join('\n')).toEqual([]);
});


test('transparent PNG remains a vector document with source dimensions', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const png = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.clearRect(0, 0, 48, 48);
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(24, 24, 16, 0, Math.PI * 2);
    ctx.fill();
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(value => value ? resolve(value) : reject(new Error('PNG encoding failed')), 'image/png')
    );
    return new Uint8Array(await blob.arrayBuffer());
  });
  await page.locator('input[type="file"]').first().setInputFiles({
    name: 'transparent-fixture.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png)
  });
  const vector = page.locator('img.vector-image');
  await expect(vector).toBeVisible();
  await expect.poll(async () => vector.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBe(48);
  const svg = await vector.evaluate(async img => (await (await fetch((img as HTMLImageElement).src)).text()));
  expect(svg).toContain('<svg');
  expect(svg).not.toMatch(/<image\b[^>]*data:image\/png/i);
  expect(svg).toMatch(/<path\b/);
  expect(errors).toEqual([]);
});

test('region and geometry refinement controls are available', async ({ page }) => {
  await page.goto('/');
  const png = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 24;
    canvas.height = 24;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 24, 24);
    ctx.fillStyle = '#000'; ctx.fillRect(6, 6, 12, 12);
    const blob = await new Promise<Blob>(resolve => canvas.toBlob(value => resolve(value!), 'image/png'));
    return new Uint8Array(await blob.arrayBuffer());
  });
  await page.locator('input[type="file"]').first().setInputFiles({
    name: 'controls-fixture.png', mimeType: 'image/png', buffer: Buffer.from(png)
  });
  await expect(page.locator('img.vector-image')).toBeVisible();
  await page.getByRole('button', { name: 'Regions' }).click();
  await expect(page.getByText('Segmentation strategy')).toBeVisible();
  await page.getByRole('button', { name: 'watershed' }).click();
  await expect(page.getByText('Watershed detail')).toBeVisible();
  await page.getByRole('button', { name: 'Geometry' }).click();
  await expect(page.getByText('Curve simplification')).toBeVisible();
});


test('conversion history restores previous and next SVG results', async ({ page }) => {
  await page.goto('/');
  const png = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#123456'; ctx.beginPath(); ctx.arc(32, 32, 22, 0, Math.PI * 2); ctx.fill();
    const blob = await new Promise<Blob>(resolve => canvas.toBlob(value => resolve(value!), 'image/png'));
    return new Uint8Array(await blob.arrayBuffer());
  });
  await page.locator('input[type="file"]').first().setInputFiles({
    name: 'history-fixture.png', mimeType: 'image/png', buffer: Buffer.from(png)
  });
  const vector = page.locator('img.vector-image');
  await expect(vector).toBeVisible();
  const readSvg = () => vector.evaluate(async img => (await (await fetch((img as HTMLImageElement).src)).text()));
  await expect.poll(async () => (await readSvg()).length).toBeGreaterThan(0);
  const original = await readSvg();

  await page.getByRole('button', { name: 'polygon', exact: true }).click();
  await expect.poll(async () => readSvg()).not.toBe(original);
  const polygon = await readSvg();

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(async () => readSvg()).toBe(original);

  await page.getByRole('button', { name: 'Redo' }).click();
  await expect.poll(async () => readSvg()).toBe(polygon);
});
