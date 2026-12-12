import { test, expect, type Page } from '@playwright/test';

// Run real SDK interactions in sequence so concurrent map loads don't interfere with drag events.
if (process.env.AMAP_E2E) test.describe.configure({ mode: 'default' });

const stores = [
  ['木浦喜肉堂·韩式烤肉', '餐饮服务', 120.2294, 30.1688, 'grill'],
  ['乡妹鱼庄(明星路店)', '餐饮服务', 120.2491, 30.1675, 'fish'],
  ['卜卜泰·泰式现炒打抛饭', '餐饮服务', 120.2373, 30.1623, 'rice'],
  ['SunSung 咖啡', '餐饮服务', 120.2227, 30.1701, 'coffee'],
  ['玖亲府·吃饭的地方', '中餐厅', 120.2204, 30.1511, 'restaurant'],
  ['牛家牛排', '餐饮服务', 120.2114, 30.1647, 'steak'],
  ['青山茶室', '餐饮服务', 120.2517, 30.1598, 'tea'],
  ['阿明牛肉面', '快餐厅', 120.2442, 30.1571, 'noodles'],
  ['玖号', '餐饮服务', 120.2172, 30.1595, 'hotpot'],
] as const;

async function openHangzhou(page: Page) {
  await page.route('**/api/sync/pull?*', (route) =>
    route.fulfill({
      json: {
        ok: true,
        shops: stores.map(([name, category, lng, lat], i) => ({
          id: 'shop-' + i,
          name,
          category,
          lng,
          lat,
          address: '杭州市萧山区',
          tags: name === '玖号' ? ['火锅'] : [],
          createdAt: '2026-01-01',
          updatedAt: '2026-01-01',
        })),
        reviews: [],
        syncStatuses: [],
      },
    }),
  );
  await page.addInitScript(() => {
    localStorage.setItem('sync_user_token', 'test-fixture');
    localStorage.setItem('map_city', JSON.stringify({ mode: 'manual', city: '杭州' }));
    localStorage.setItem('map_viewport', JSON.stringify({ lng: 120.2319, lat: 30.1615, zoom: 14.62 }));
  });
  await page.goto('/');
  await expect(page.getByRole('article')).toHaveCount(stores.length);
}

test('food markers and card covers use dish names and tags even with a generic POI category', async ({
  page,
}) => {
  await page.route('https://webapi.amap.com/maps?**', (route) => route.abort());
  await openHangzhou(page);
  await expect(page.locator('.shop-marker')).toHaveCount(stores.length);
  for (const [name, , , , icon] of stores) {
    for (const label of [name, '地图标记 · ' + name]) {
      await expect(page.getByRole('button', { name: label, exact: true }).locator('img')).toHaveAttribute(
        'src',
        '/guide/' + icon + '-pin.webp',
      );
    }
  }
  await page.getByRole('button', { name: '美食', exact: true }).click();
  await expect(page.getByRole('article')).toHaveCount(stores.length - 2);
  await page.getByRole('button', { name: '咖啡', exact: true }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
});

test('zooming out replaces icons and labels with clickable shop counts', async ({ page }) => {
  if (!process.env.AMAP_E2E) await page.route('https://webapi.amap.com/maps?**', (route) => route.abort());
  await openHangzhou(page);
  if (process.env.AMAP_E2E) await expect(page.locator('.map-credit.live')).toBeAttached({ timeout: 20000 });
  const markers = page.locator('.shop-marker');
  const zoomOut = page.getByRole('button', { name: '缩小' });
  await expect(markers.locator('img')).toHaveCount(stores.length);
  await zoomOut.click();
  await expect(markers.locator('img, svg, span')).toHaveCount(0);
  const readCounts = async () => (await markers.allTextContents()).map(Number).sort((a, b) => a - b);
  const counts = await readCounts();
  expect(counts).toContain(1);
  expect(counts.some((count) => count > 1)).toBe(true);
  expect(counts.reduce((sum, count) => sum + count, 0)).toBe(stores.length);

  await page.getByRole('button', { name: stores[2][0], exact: true }).hover();
  await expect(page.locator('.shop-marker.highlighted')).toHaveCount(1);
  expect(await readCounts()).toEqual(counts);

  const group = page.getByRole('button', { name: /^附近 \d+ 家店铺$/ }).first();
  const count = Number(await group.innerText());
  await group.click();
  await expect(page.locator('.cluster-menu button')).toHaveCount(count + 1);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '放大' }).click();
  await expect(markers.locator('img')).toHaveCount(stores.length);
  await expect(markers.locator('span').first()).toBeVisible();

  await zoomOut.click();
  const single = markers.filter({ hasText: /^1$/ }).first();
  const name = (await single.getAttribute('aria-label'))!.replace('地图标记 · ', '');
  await single.click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
});

// The SDK reads the key from the application's build. No secrets or test hooks are shipped to the client.
test('real AMap keeps shop pins aligned when dragging, zooming and resizing', async ({ page }) => {
  test.skip(!process.env.AMAP_E2E, 'Requires a JS API key configured in the running app');
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1640, height: 855 });
  await page.addInitScript(() => {
    document.addEventListener(
      'load',
      (event) => {
        if (!(event.target instanceof HTMLScriptElement) || !window.AMap?.Map || window.observedMap) return;
        const api = window.AMap;
        api.Map = new Proxy(api.Map, {
          construct(Type, args) {
            const map = Reflect.construct(Type, args);
            window.observedMap = map;
            return map;
          },
        });
      },
      true,
    );
  });
  await openHangzhou(page);
  await expect(page.locator('.map-credit.live')).toBeAttached({ timeout: 20000 });
  const frame = page.getByRole('region', { name: '店铺地图' });
  const current = () =>
    page.evaluate(() => {
      const map = window.observedMap;
      return { zoom: map.getZoom(), lng: map.getCenter().lng };
    });
  const aligned = async () => {
    await expect
      .poll(() =>
        frame.evaluate((container, shops) => {
          const map = window.observedMap;
          const rect = container.getBoundingClientRect();
          const errors = Array.from(container.querySelectorAll('.shop-marker')).map((el) => {
            const shop = shops.find(([name]) => name === el.querySelector('span')?.textContent);
            if (!shop) return Infinity;
            const p = map.lngLatToContainer([shop[2], shop[3]]);
            const b = el.getBoundingClientRect();
            return Math.hypot(b.x + b.width / 2 - rect.x - p.x, b.y + b.height / 2 - rect.y - p.y);
          });
          return errors.length ? Math.max(...errors) : Infinity;
        }, stores),
      )
      .toBeLessThan(2);
  };
  await aligned();
  const start = await current();
  const box = (await frame.boundingBox())!;
  await page.mouse.move(box.x + 135, box.y + 145);
  await page.mouse.down();
  await page.mouse.move(box.x + 230, box.y + 215, { steps: 8 });
  await page.mouse.up();
  await page.mouse.move(20, 20);
  await expect.poll(async () => Math.abs((await current()).lng - start.lng)).toBeGreaterThan(0.001);
  await aligned();
  await page.mouse.move(box.x + 302, box.y + 341);
  await page.mouse.wheel(0, -95);
  await page.mouse.move(20, 20);
  await expect.poll(async () => (await current()).zoom).toBeGreaterThan(start.zoom + 0.2);
  await aligned();
  await page.getByRole('button', { name: '全屏地图' }).click();
  await expect(frame).toHaveCSS('width', '1640px');
  await aligned();
  await page.getByRole('button', { name: '地图标记 · 木浦喜肉堂·韩式烤肉' }).click();
  await expect(page.getByRole('heading', { name: '木浦喜肉堂·韩式烤肉' })).toBeVisible();
  await expect(page.getByRole('button', { name: '关闭位置菜单' })).toHaveCount(0);
});

declare global {
  interface Window {
    observedMap: {
      getZoom(): number;
      getCenter(): { lng: number; lat: number };
      lngLatToContainer(point: [number, number]): { x: number; y: number };
    };
  }
}
