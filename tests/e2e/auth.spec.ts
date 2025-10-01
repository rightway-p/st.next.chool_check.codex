import { expect, test } from '@playwright/test';

test.describe('인증 화면', () => {
  test('로그인 페이지가 랜더링된다', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByRole('heading', { name: '로그인' })).toBeVisible();
    await expect(page.getByRole('button', { name: '로그인' })).toBeVisible();
  });

  test('회원가입 페이지가 랜더링된다', async ({ page }) => {
    await page.goto('/sign-up');

    await expect(page.getByRole('heading', { name: '회원가입' })).toBeVisible();
    await expect(page.getByRole('button', { name: '가입하기' })).toBeVisible();
  });
});
