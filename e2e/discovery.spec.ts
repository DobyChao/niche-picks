import { test, expect, type Page } from '@playwright/test';
import { openWithShops } from './shops';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const places = (page: Page) => page.getByRole('region', { name: '店铺列表' }).getByRole('article');
async function add(page: Page, name: string) {
  await button(page, '新增店铺').click();
  await page.locator('#shop-name').fill(name);
  await button(page, '添加店铺').click();
  await expect(button(page, name)).toBeVisible();
}

test('the list and map share category, price, rating and address filters', async ({ page }) => {
  await openWithShops(page);
  await button(page, '咖啡').click();
  await expect(places(page)).toHaveCount(2);
  await expect(page.getByRole('button', { name: /地图标记/ })).toHaveCount(2);
  await button(page, '筛选').click();
  await button(page, '¥30 以内').click();
  await button(page, '查看结果').click();
  await expect(places(page)).toHaveCount(1);
  await expect(places(page)).toContainText('慢半拍');
  await page.reload();
  await expect(places(page)).toHaveCount(1);
  await expect(places(page)).toContainText('慢半拍');
  await button(page, '清空筛选').click();
  await page.getByPlaceholder('搜索店铺、地址或标签').fill('奉贤路');
  await expect(places(page)).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: '梧桐里咖啡' })).toBeVisible();
  await button(page, '返回列表').click();
  await button(page, '清空搜索').click();
  await button(page, '最近更新').click();
  await button(page, '评分最高').click();
  await expect(places(page).first()).toContainText('4.9');
});

test('favorites and visits stay local after deleting a draft review', async ({ page }) => {
  await openWithShops(page);
  await button(page, '收藏 常青书店').click();
  await page.getByRole('link', { name: '我的收藏' }).click();
  await expect(places(page)).toHaveCount(1);
  await button(page, '常青书店').click();
  await button(page, '写点评').click();
  await page.locator('#review-content').fill('沿路探店的好时光');
  await page.getByRole('slider').fill('0');
  await button(page, '提交点评').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('沿路探店的好时光')).toBeVisible();
  await page.reload();
  await expect(button(page, '取消收藏 常青书店')).toBeVisible();
  await page.getByRole('link', { name: '探店足迹' }).click();
  await expect(places(page)).toHaveCount(1);
  await button(page, '常青书店').click();
  await expect(page.getByText('沿路探店的好时光')).toBeVisible();
  await button(page, '删除点评').click();
  await button(page, '删除').click();
  await expect(page.getByText('沿路探店的好时光')).toHaveCount(0);
  await page.getByRole('link', { name: '同步管理' }).click();
  await expect(page.getByText('暂无变更')).toBeVisible();
});

test('choosing coordinates preserves unsaved inputs and the cover image', async ({ page }) => {
  await page.goto('/');
  await button(page, '新增店铺').click();
  await page.locator('#shop-name').fill('选址测试');
  await page.locator('#shop-tags').fill('测试，读书');
  await page.getByLabel('上传本机封面').setInputFiles('public/guide/books.webp');
  await expect(button(page, '移除照片')).toBeVisible();
  await button(page, '地图选点').click();
  await page.getByTestId('map-surface').click({ position: { x: 290, y: 170 } });
  await button(page, '确认选取此位置').click();
  await expect(page.locator('#shop-name')).toHaveValue('选址测试');
  await expect(page.locator('#shop-tags')).toHaveValue('测试，读书');
  await expect(page.locator('#shop-lng')).not.toHaveValue('');
  await button(page, '添加店铺').click();
  await expect(button(page, '选址测试')).toBeVisible();
  await page.reload();
  await expect(button(page, '选址测试').locator('img')).toHaveAttribute('src', /^blob:/);
  await button(page, '地图标记 · 选址测试').click();
  await button(page, '编辑店铺').click();
  await page.locator('#shop-phone').fill('123456');
  await button(page, '从地图重新选取位置').click();
  await button(page, '取消').click();
  await expect(page.locator('#shop-phone')).toHaveValue('123456');
});

test('zero rating is stored, aggregated, edited and removed together with a new shop', async ({ page }) => {
  await page.goto('/');
  await add(page, '本机店');
  await button(page, '本机店').click();
  await button(page, '写点评').click();
  await page.locator('#review-content').fill('评分边界');
  await page.getByRole('slider').fill('0');
  await button(page, '提交点评').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('评分边界')).toBeVisible();
  await expect(page.getByText('0.0', { exact: true }).filter({ visible: true })).toHaveCount(2);
  await button(page, '编辑点评').click();
  await expect(page.getByRole('slider')).toHaveValue('0');
  await page.getByRole('slider').fill('3.7');
  await button(page, '更新点评').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('3.7', { exact: true }).filter({ visible: true })).toHaveCount(2);
  await button(page, '删除店铺').click();
  await button(page, '删除').click();
  await expect(button(page, '本机店')).toHaveCount(0);
  await page.getByRole('link', { name: '同步管理' }).click();
  await expect(page.getByText('暂无变更')).toBeVisible();
});

test('random picker respects category and never repeats the current suggestion', async ({ page }) => {
  await openWithShops(page);
  await button(page, '咖啡').click();
  await button(page, '随机探店').click();
  const title = page.getByRole('dialog').getByRole('heading');
  const first = await title.innerText();
  expect(['梧桐里咖啡', '慢半拍 Coffee']).toContain(first);
  await button(page, '换一家').click();
  await expect(title).not.toHaveText(first);
  const next = await title.innerText();
  await button(page, '查看详情').click();
  await expect(page.getByRole('heading', { name: next })).toBeVisible();
});

test('pan, zoom, select within area, and reset a persistent distance anchor', async ({ page }) => {
  await openWithShops(page);
  const total = await places(page).count();
  const map = page.getByTestId('map-surface');
  await button(page, '放大').click();
  await map.focus();
  await page.keyboard.press('ArrowLeft');
  await button(page, '搜索此区域').click();
  await expect(button(page, '取消区域筛选')).toBeVisible();
  expect(await places(page).count()).toBeLessThan(total);
  await button(page, '取消区域筛选').click();
  await button(page, '地图图层').click();
  await button(page, '设置距离起点').click();
  await button(page, '使用地图中心').click();
  await expect(button(page, '距离最近')).toBeVisible();
  await page.reload();
  await expect(button(page, '距离最近')).toBeVisible();
  await page.getByRole('region', { name: '店铺列表' }).getByText('地图中心').click();
  await expect(button(page, '最近更新')).toBeVisible();
});

test('pending changes survive incomplete and unrelated pull results', async ({ page }) => {
  let pull = { ok: true, shops: [], reviews: [], syncStatuses: [] as { syncId: string; status: string }[] };
  let incomplete = false;
  await page.route('**/api/sync/pull?*', (route) =>
    route.fulfill({ json: incomplete ? { ok: true, shops: [] } : pull }),
  );
  await page.route('**/api/sync/push', (route) =>
    route.fulfill({ json: { ok: true, syncId: 'one', autoApproved: false } }),
  );
  await page.goto('/');
  await add(page, '同步测试店');
  await expect(button(page, '快捷推送')).toBeHidden();
  await button(page, '打开菜单').click();
  await page.getByRole('button', { name: /快捷推送/ }).click();
  await expect(page.getByText('未设置同步身份')).toBeVisible();
  await page.goto('/identity');
  await page.locator('#identity-token').fill('fixture');
  await page.locator('#identity-author').fill('小小');
  await button(page, '验证并保存').click();
  await expect(page.getByText('已保存', { exact: true })).toBeVisible();
  await page.goto('/sync');
  await button(page, '推送本机变更').click();
  await expect(page.getByText('等待管理员审批', { exact: false })).toBeVisible();
  incomplete = true;
  await button(page, '拉取云端数据').click();
  await expect(page.getByText(/同步数据不完整/)).toBeVisible();
  await expect(page.getByText('同步测试店').first()).toBeVisible();
  incomplete = false;
  pull.syncStatuses = [{ syncId: 'other', status: 'approved' }];
  await button(page, '拉取云端数据').click();
  await expect(page.getByText('拉取成功', { exact: false })).toBeVisible();
  await expect(page.getByText('同步测试店').first()).toBeVisible();
  pull = { ...pull, syncStatuses: [{ syncId: 'one', status: 'approved' }] };
  await button(page, '拉取云端数据').click();
  await expect(page.getByText('暂无变更')).toBeVisible();
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('refresh and quick push work directly beside the list title', async ({ page }) => {
    const reply = Promise.withResolvers<void>();
    await page.route('**/api/sync/push', async (route) => {
      await reply.promise;
      await route.fulfill({ json: { ok: true, syncId: 'mobile', autoApproved: false } });
    });
    await openWithShops(page);
    const heading = page.locator('.list-heading');
    const refresh = heading.getByRole('button', { name: '刷新' });
    const push = heading.getByRole('button', { name: '快捷推送' });
    await expect(push).toBeVisible();
    await expect(push).toBeDisabled();
    await refresh.tap();
    await expect(page.getByText('已刷新 3 家店铺、2 条点评')).toBeVisible();

    await add(page, '手机同步测试');
    await expect(push).toHaveText('1');
    await expect(push).toHaveAccessibleDescription('快捷推送 1 条变更');
    await push.tap();
    await expect(push).toHaveAttribute('aria-busy', 'true');
    await expect(push).toBeDisabled();
    await expect(refresh).toBeDisabled();
    reply.resolve();
    await expect(page.getByText('已推送 1 条变更')).toBeVisible();
    await expect(refresh).toBeEnabled();
    await expect(push).toBeDisabled();
    await expect(push).toHaveText('');
  });

  test('sync, sort and filter controls fit on small phones in both orientations', async ({ page }) => {
    await page.goto('/');
    for (const viewport of [
      { width: 320, height: 568 },
      { width: 667, height: 375 },
    ]) {
      await page.setViewportSize(viewport);
      const heading = page.locator('.list-heading');
      const title = (await heading.getByRole('heading').boundingBox())!;
      let right = title.x + title.width;
      for (const name of ['刷新', '快捷推送', '最近更新', '筛选']) {
        const control = heading.getByRole('button', { name, exact: true });
        await expect(control).toBeVisible();
        const box = (await control.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(right);
        expect(box.y + box.height / 2).toBeCloseTo(title.y + title.height / 2, 0);
        right = box.x + box.width;
      }
      const panel = (await page.getByRole('region', { name: '店铺列表' }).boundingBox())!;
      expect(right).toBeLessThanOrEqual(panel.x + panel.width);
    }
  });

  test('mobile list and full map can both open stores and save visits', async ({ page }) => {
    await openWithShops(page);
    await button(page, '折叠列表').tap();
    await button(page, '地图标记 · 梧桐里咖啡').tap();
    await button(page, '去过').tap();
    await page.getByRole('link', { name: '探店足迹' }).tap();
    await expect(places(page)).toHaveCount(1);
    await button(page, '新增店铺').tap();
    await page.locator('#shop-name').fill('手机新店');
    await button(page, '添加店铺').tap();
    await expect(button(page, '手机新店')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
test('detail links restore the shop and browser back preserves the filtered list and zoom', async ({
  page,
}) => {
  await openWithShops(page);
  await button(page, '咖啡').click();
  await button(page, '放大').click();
  const savedViewport = () => page.evaluate(() => localStorage.getItem('map_viewport'));
  await expect.poll(savedViewport).toBeTruthy();
  const before = await savedViewport();
  await button(page, '梧桐里咖啡').click();
  await expect(page).toHaveURL(/shop=coffee/);
  await expect(page.getByRole('link', { name: '导航' })).toBeVisible();
  await expect.poll(savedViewport).not.toBe(before);
  await page.goBack();
  await expect(places(page)).toHaveCount(2);
  await expect.poll(savedViewport).toBe(before);
  await page.goForward();
  await expect(page.getByRole('heading', { name: '梧桐里咖啡' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: '梧桐里咖啡' })).toBeVisible();
  await button(page, '返回列表').click();
  await expect(places(page)).toHaveCount(2);
  await expect(page).toHaveURL('/');
});

test('small phones show a single-line brand and direct access to personal lists', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openWithShops(page);
  await expect(button(page, '梧桐里咖啡')).toBeVisible();
  expect(
    (await page.getByRole('link', { name: '小众点评首页' }).locator('span').boundingBox())?.height,
  ).toBeLessThan(25);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('link', { name: '我的收藏' }).click();
  await expect(page.getByRole('heading', { name: '还没有收藏' })).toBeVisible();
  await button(page, '去探索').click();
  await expect(places(page)).toHaveCount(3);
});

test('upgrading an existing local database preserves shops, original data, and unsubmitted drafts', async ({
  page,
}) => {
  // Load a route without any database hooks before creating the previous Dexie schema.
  await page.goto('/friends');
  await page.evaluate(async () => {
    const old = await new Promise<IDBDatabase>((resolve, reject) => {
      // Dexie maps version 1 to IndexedDB version 10.
      const request = indexedDB.open('XiaozhongReviewDB_v2', 10);
      request.onupgradeneeded = () => {
        for (const [name, fields] of Object.entries({
          localShops: ['category', 'isDeleted'],
          localReviews: ['shopId', 'visitDate', 'isDeleted'],
          shopChanges: ['status', 'syncId'],
          reviewChanges: ['shopId', 'status', 'syncId'],
        })) {
          const table = request.result.createObjectStore(name, { keyPath: 'id' });
          for (const field of fields) table.createIndex(field, field);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const tx = old.transaction(['localShops', 'shopChanges', 'reviewChanges'], 'readwrite');
    const date = '2025-11-02T00:00:00.000Z';
    const shop = {
      id: crypto.randomUUID(),
      name: '从前的店名',
      address: '长乐路',
      category: '书店',
      tags: [],
      lng: 121.45,
      lat: 31.22,
      isDeleted: false,
      updatedAt: date,
      createdAt: date,
    };
    tx.objectStore('localShops').put(shop);
    tx.objectStore('shopChanges').put({ ...shop, status: 'draft', syncId: null, name: '街角书店' });
    tx.objectStore('reviewChanges').put({
      id: crypto.randomUUID(),
      shopId: shop.id,
      status: 'draft',
      syncId: null,
      author: '小雨',
      content: '从前的点评',
      rating: 0,
      tags: [],
      isDeleted: false,
      updatedAt: date,
      createdAt: date,
    });
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    old.close();
  });
  await page.goto('/');
  await expect(places(page)).toHaveCount(1);
  await expect(places(page).first()).toContainText('0.0');
  await button(page, '收藏 街角书店').click();
  await button(page, '街角书店').click();
  await expect(page.getByText('从前的点评')).toBeVisible();
  await button(page, '显示原始').click();
  await expect(page.getByRole('heading', { name: '从前的店名' })).toBeVisible();
  await page.reload();
  await expect(button(page, '取消收藏 街角书店')).toBeVisible();
  await expect(page.getByText('从前的点评')).toBeVisible();
  await page.goto('/sync');
  await expect(button(page, '回退')).toHaveCount(2);
});
