/**
 * Your fixtures live here, not in `src/fixtures/`.
 *
 * This file extends the kit's `test` without changing it. Specs that need the extra fixtures import
 * `test` and `expect` from this file; specs that do not can keep importing from `src/fixtures/`.
 * Add fixtures to the object below, or start a second file the same way and combine the two with
 * Playwright's `mergeTests()`.
 */
import { env } from '../src/config/env.js';
import { test as base } from '../src/fixtures/index.js';
import type { InventoryPage } from '../src/pages/InventoryPage.js';

export interface ProjectFixtures {
  /** Signs in through the login form with the configured account and returns the loaded inventory. */
  signedIn: InventoryPage;
}

export const test = base.extend<ProjectFixtures>({
  // Built from the kit's own fixtures: anything in QaKitFixtures can be asked for here.
  signedIn: async ({ loginPage, inventoryPage, log }, use) => {
    log(`Signing in as ${env.credentials.username} on ${env.testEnv}`);
    await loginPage.goto();
    await loginPage.login(env.credentials);
    await inventoryPage.expectLoaded();
    await use(inventoryPage);
  },
});

export { expect } from '../src/fixtures/index.js';
