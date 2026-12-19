// Imports from tests/fixtures.ts, the project's own extension of the kit's fixtures, to show the
// pattern working end to end: `signedIn` is defined there, not in src/.
import { products } from '../../src/utils/testData.js';
import { expect, test } from '../fixtures.js';

test.describe('cart', () => {
  test(
    'removing a product clears the cart badge',
    { tag: '@regression' },
    async ({ signedIn, log }) => {
      await signedIn.addToCart(products.bikeLight);
      await signedIn.expectCartCount(1);
      log(`Added ${products.bikeLight}; removing it again`);

      await signedIn.item(products.bikeLight).getByRole('button', { name: 'Remove' }).click();

      await signedIn.expectCartCount(0);
      await expect(
        signedIn.item(products.bikeLight).getByRole('button', { name: 'Add to cart' }),
      ).toBeVisible();
    },
  );
});
