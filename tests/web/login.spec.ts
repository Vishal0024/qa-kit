import { env } from '../../src/config/env.js';
import { expect, test } from '../../src/fixtures/index.js';
import { products, withWrongPassword } from '../../src/utils/testData.js';

test.describe('login', () => {
  test(
    'a valid user lands on the inventory',
    { tag: '@smoke' },
    async ({ loginPage, inventoryPage }) => {
      await loginPage.goto();

      await loginPage.login(env.credentials);

      await inventoryPage.expectLoaded();
    },
  );

  test(
    'a wrong password is refused with a message',
    { tag: '@regression' },
    async ({ page, loginPage }) => {
      await loginPage.goto();

      await loginPage.login(withWrongPassword(env.credentials));

      await loginPage.expectError('Username and password do not match');
      await expect(page).not.toHaveURL(/inventory/);
    },
  );
});

test.describe('inventory', () => {
  test(
    'adding a product updates the cart badge',
    { tag: '@smoke' },
    async ({ loginPage, inventoryPage }) => {
      await loginPage.goto();
      await loginPage.login(env.credentials);
      await inventoryPage.expectLoaded();
      await inventoryPage.expectCartCount(0);

      await inventoryPage.addToCart(products.backpack);

      await inventoryPage.expectCartCount(1);
      await expect(
        inventoryPage.item(products.backpack).getByRole('button', { name: 'Remove' }),
      ).toBeVisible();
    },
  );
});
