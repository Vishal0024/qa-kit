import { expect, test } from '@playwright/test';
import { env } from '../../src/config/env.js';
import { InventoryPage } from '../../src/pages/InventoryPage.js';
import { LoginPage } from '../../src/pages/LoginPage.js';

test.describe('login', () => {
  test('a valid user lands on the inventory', { tag: '@smoke' }, async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await loginPage.login(env.credentials);

    await new InventoryPage(page).expectLoaded();
  });

  test('a wrong password is refused with a message', { tag: '@regression' }, async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await loginPage.login({ ...env.credentials, password: `${env.credentials.password}-wrong` });

    await loginPage.expectError('Username and password do not match');
    await expect(page).not.toHaveURL(/inventory/);
  });
});

test.describe('inventory', () => {
  test('adding a product updates the cart badge', { tag: '@smoke' }, async ({ page }) => {
    const loginPage = new LoginPage(page);
    const inventoryPage = new InventoryPage(page);
    await loginPage.goto();
    await loginPage.login(env.credentials);
    await inventoryPage.expectLoaded();
    await inventoryPage.expectCartCount(0);

    await inventoryPage.addToCart('Sauce Labs Backpack');

    await inventoryPage.expectCartCount(1);
    await expect(
      inventoryPage.item('Sauce Labs Backpack').getByRole('button', { name: 'Remove' }),
    ).toBeVisible();
  });
});
