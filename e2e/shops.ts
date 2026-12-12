import { expect, type Page } from '@playwright/test';

// Only the tests that need a populated list receive these shops through the normal pull flow.
export async function openWithShops(page: Page) {
  const shops = [
    { id: 'coffee', name: '梧桐里咖啡', category: '咖啡', address: '奉贤路', lng: 121.461, lat: 31.232 },
    { id: 'slow', name: '慢半拍 Coffee', category: '咖啡', address: '建国中路', lng: 121.479, lat: 31.216 },
    { id: 'books', name: '常青书店', category: '书店', address: '山西南路', lng: 121.489, lat: 31.238 },
  ];
  const reviews = [
    { id: 'a', shopId: 'coffee', rating: 4.8, avgPrice: 38 },
    { id: 'b', shopId: 'slow', rating: 4.9, avgPrice: 26 },
  ];
  const dates = { createdAt: '2026-01-01', updatedAt: '2026-01-01' };
  await page.route('**/api/sync/pull?*', (route) =>
    route.fulfill({
      json: {
        ok: true,
        shops: shops.map((shop) => ({ ...shop, ...dates })),
        reviews: reviews.map((review) => ({ ...review, ...dates, author: '小满', content: '值得再去' })),
        syncStatuses: [],
      },
    }),
  );
  await page.addInitScript(() => localStorage.setItem('sync_user_token', 'test-fixture'));
  await page.goto('/');
  await expect(page.getByRole('article')).toHaveCount(shops.length);
}
