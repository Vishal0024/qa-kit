# qa-kit

A strictly typed Playwright + TypeScript test automation framework, built in public.

## What works today

- Playwright + TypeScript in strict mode, with ESLint rules that fail the build on flaky patterns such as `waitForTimeout`
- Environment config (dev, qa, stage) validated with Zod at startup, so a bad `.env` stops the run with a readable message. Each environment has its own base URL and login; passwords are never printed
- Page objects for the public [Sauce Demo](https://www.saucedemo.com/) shop, on a shared `BasePage`
- Playwright fixtures: specs ask for `loginPage`, `inventoryPage` and `log` by name instead of building page objects by hand. `log` lines are attached to the test's report entry and trace
- 4 web specs tagged `@smoke` and `@regression`, plus 18 browserless `@unit` specs for the config loader
- Failures leave a screenshot, a video and a trace, locally and in CI
- GitHub Actions CI: every pull request runs the static checks and the `@smoke` + `@unit` specs within a 5-minute budget; every push to `main` runs the full suite. The HTML report is uploaded on every run, including failures
- Dependabot for npm and GitHub Actions, with actions pinned to full commit SHAs

## Adding your own fixtures

Don't edit `src/fixtures/`. Extend it in a file of your own and import `test` from there:

```ts
// tests/fixtures.ts
import { test as base } from '../src/fixtures/index.js';
import { CartPage } from './pages/CartPage.js';

export const test = base.extend<{ cartPage: CartPage }>({
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
});
export { expect } from '../src/fixtures/index.js';
```

Your fixtures can use the kit's (`loginPage`, `inventoryPage`, `log`) and can replace any of them by defining one with the same name. [`tests/fixtures.ts`](tests/fixtures.ts) is a working example: it adds a `signedIn` fixture, and [`tests/web/cart.spec.ts`](tests/web/cart.spec.ts) uses it. To combine several fixture files, use Playwright's `mergeTests()`.

## What's next

A README built around what happens to a test framework after its author leaves.
