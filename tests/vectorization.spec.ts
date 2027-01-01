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
