# qa-kit

[![CI](https://github.com/Vishal0024/qa-kit/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Vishal0024/qa-kit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A Playwright + TypeScript test framework built for the engineer who inherits it.

Getting a test framework running is the easy part. The expensive part comes later, when the person who set it up has left and someone else has to upgrade it, extend it and work out why it is red. This repo is organised around that second person.

## Quickstart

You need [Node.js](https://nodejs.org/) 22.13 or newer, and git.

```bash
git clone https://github.com/Vishal0024/qa-kit.git
cd qa-kit
npm install
npm run browsers:install
cp .env.example .env
npm test
```

You should see `22 passed`: 18 checks of the config loader and 4 browser tests against [Sauce Demo](https://www.saucedemo.com/), a public practice shop. Open the HTML report with `npm run report`.

The target is under 10 minutes from clone to green. On the author's Mac, with empty caches, it took two and a half minutes, nearly all of it the browser download. Nobody else has timed it yet.

- **Linux:** if the browser fails to start, install its system libraries with `npx playwright install --with-deps chromium`.
- **Windows:** in the old Command Prompt, use `copy` instead of `cp`. The kit has not been tested on Windows yet.

## What this is, and what it isn't

**It is** a small starting point that you copy and then own: strict TypeScript, validated config, page objects, fixtures, lint rules and a CI pipeline, with a few working tests that show how the pieces fit.

**It isn't:**

- **An npm package.** You own your copy. Improvements made here later do not reach it unless you bring them over yourself.
- **An API or mobile framework.** It tests web pages, in Chromium only.
- **Proven at scale.** It has 4 browser tests and one maintainer. See [question 6](#6-can-the-framework-scale-from-20-tests-to-2000-without-requiring-a-major-rewrite).
- **Safe for a real password in public CI yet.** Read the [known limitation](#known-limitation-passwords-end-up-in-reports) before you point it at your own app.

## Six questions for year two

When this project started, its pitch was the 10-minute setup. A reader replied that setup is a good first impression, and that the real test is what happens when the original engineer leaves. The six questions below are quoted from that reply, with the kit's answers, including where the answer is "not yet".

### 1. Can another engineer easily understand and extend the framework?

**Yes, as far as its author can judge.** There is little to learn, and each kind of change has one place to go:

| To change                                    | Go to                                                     |
| -------------------------------------------- | --------------------------------------------------------- |
| URLs, accounts, which environment is tested  | `.env` (start from `.env.example`)                        |
| What config is allowed, or a new environment | `src/config/env.ts`                                       |
| How a page is found and used                 | `src/pages/`, one class per page, on `BasePage`           |
| What tests can ask for by name (`loginPage`) | `tests/fixtures.ts`; the kit's own are in `src/fixtures/` |
| Test data                                    | `src/utils/testData.ts`                                   |
| The tests                                    | `tests/web/`                                              |
| Browsers, timeouts, retries, traces          | `playwright.config.ts`                                    |

Start with [`tests/web/login.spec.ts`](tests/web/login.spec.ts), then [`tests/web/cart.spec.ts`](tests/web/cart.spec.ts). Between them they use nearly everything in the kit.

A misconfigured clone tells you what to fix before any test runs:

```text
Invalid test configuration. Fix the following and run again:
  - TEST_ENV must be one of dev, qa, stage, got "prod".
  - DEV_BASE_URL must be a full http(s) URL such as https://example.com, got "oops".
```

**Not yet:** no outside engineer has inherited it, so this answer is untested.

### 2. Can dependencies be upgraded without breaking everything?

**Mostly.** You find out from a pull request instead of a broken Monday.

- [Dependabot](.github/dependabot.yml) proposes npm and GitHub Actions updates weekly, in small groups, a few days after release. CI runs on each one.
- GitHub Actions are pinned to full commit SHAs, so a moved tag cannot change what your pipeline runs.
- Two updates are held back on purpose, with the reason written next to the rule: TypeScript stays on 6.0 until `typescript-eslint` supports newer versions, and `@types/node` stays on the oldest supported Node version.

**Not yet:** the pull request check runs only the `@smoke` and `@unit` tests, so an upgrade can still break a `@regression` test after merging. Also, GitHub does not give Dependabot's pull requests your normal Actions secrets. If your CI uses real accounts, [add them as Dependabot secrets](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-on-actions) too, or those pull requests will fail to sign in.

### 3. Can custom commands and assertions be added without modifying the framework's core?

**Yes.** Add a page object, with its own assertions, in a file of your own:

```ts
// tests/pages/CartPage.ts
import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from '../../src/pages/BasePage.js';

export class CartPage extends BasePage {
  protected readonly path = 'cart.html';

  readonly items: Locator;

  constructor(page: Page) {
    super(page);
    this.items = page.getByTestId('inventory-item');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page.getByTestId('title')).toHaveText('Your Cart');
  }

  async expectItemCount(count: number): Promise<void> {
    await expect(this.items).toHaveCount(count);
  }
}
```

Make it available to tests by name, building on the fixtures that already exist:

```ts
// tests/cartFixtures.ts
import { test as base } from './fixtures.js';
import { CartPage } from './pages/CartPage.js';

export const test = base.extend<{ cartPage: CartPage }>({
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
});
export { expect } from './fixtures.js';
```

Then use it. `signedIn` comes from [`tests/fixtures.ts`](tests/fixtures.ts), which extends the kit the same way:

```ts
// tests/web/cartPage.spec.ts
import { products } from '../../src/utils/testData.js';
import { test } from '../cartFixtures.js';

test('the cart lists what was added', { tag: '@regression' }, async ({ signedIn, cartPage }) => {
  await signedIn.addToCart(products.backpack);
  await cartPage.goto();
  await cartPage.expectItemCount(1);
});
```

Name assertion methods `expectSomething()`. The linter requires every test to assert something, and it counts those. You can replace a kit fixture by defining one with the same name, combine fixture files with Playwright's `mergeTests()`, and add matchers with [`expect.extend()`](https://playwright.dev/docs/test-assertions#add-custom-matchers-using-expectextend).

**Not yet:** the demo shop's pages and data live in `src/` beside the reusable parts. Moving to your own app means replacing those files; [the steps are below](#make-it-yours).

### 4. When a test fails, does the reporting provide enough information to diagnose it without spending half the day investigating?

**Yes, for what happens in the browser.** A failed test keeps a screenshot, a video and a trace, which is a step-by-step recording of the page. Here is a cart test broken on purpose. The failing step is in red, the page is shown as it was at that moment, and the error gives the expected and actual values:

![Playwright trace viewer showing a failed cart check in red, the shop page at that moment, and the error: expected 2, received 1](.github/images/failed-test-trace.png)

After a local failure, run `npm run report` and open the failed test. In CI, download the `playwright-report` artifact from the run's summary page, unzip it, and run `npx playwright show-report <unzipped folder>`.

CI retries a failed test up to twice and records the trace on the first retry. A test that passes on retry is reported as flaky. Tests can also leave notes with the `log` fixture, which appear in the report and the trace.

**Not yet:** nothing collects your application's server logs, and nothing tracks flaky tests from one run to the next. The report also [contains typed passwords](#known-limitation-passwords-end-up-in-reports).

### 5. Are engineering standards enforced automatically?

**Yes.** `npm run check` runs the type checker, the linter and the formatter, and CI runs it on every pull request. Common causes of flaky tests are errors, not review comments:

```text
5:9   error  Unexpected use of page.waitForTimeout()      playwright/no-wait-for-timeout
6:3   error  Replace isVisible() with toBeVisible()       playwright/prefer-web-first-assertions
7:3   error  Promises must be awaited, …                  @typescript-eslint/no-floating-promises
7:44  error  Unexpected use of { force: true } option     playwright/no-force-option
```

If you do need an exception, you can switch a rule off for one line, but the linter makes you write down why:

```ts
// eslint-disable-next-line playwright/no-wait-for-timeout -- the widget has no "ready" signal to wait for
```

**Not yet:** GitHub only blocks a merge on a red check if you protect the branch. That is a setting on your repo, and it is not copied with the code.

### 6. Can the framework scale from 20 tests to 2,000 without requiring a major rewrite?

**Not proven.** This repo has 4 browser tests, so any promise about 2,000 would be a guess. What is in place:

- Tests run in parallel, each in its own browser session.
- Tags decide what runs when. Pull requests run `@smoke` and `@unit` under a 5-minute limit; `main` runs everything.
- Playwright can split a run across machines, for example `npx playwright test --shard=1/4`.

What you would hit first:

- Every test that needs a signed-in user signs in through the form, which adds up. Reusing one sign-in is the next planned change.
- The CI workflow runs on one machine. Splitting it takes a matrix job and a step that merges the reports.

## Known limitation: passwords end up in reports

**Do not use a real password with this kit in a public repo's CI yet.**

Playwright records what a test types. The sign-in step appears in the HTML report as `Fill "your-password"`, **on passing runs too**, and a failed test's trace stores it again in the recorded page. CI uploads that report, and GitHub hides secrets in logs but not inside uploaded files. On a public repo, anyone signed in to GitHub can download it.

Nothing leaks as shipped, because the demo password is printed on the demo shop's own login page. It matters once you add your own.

**Until it is fixed:**

- Delete the `Upload HTML report` step from [`ci.yml`](.github/workflows/ci.yml), or keep the repo private and treat everyone who can read it as able to read the password.
- Use a test account that has access to nothing else.
- Treat local `playwright-report/` and `test-results/` folders as secret. Do not attach them to tickets.

**The planned fix** is to sign in once, outside the recorded tests, and let every test reuse the saved session (Playwright's `storageState`). Turning traces off for that sign-in is not enough by itself, because the report lists the step anyway, so the sign-in has to stay out of the report as well. This is the next piece of work.

## Make it yours

1. Create an empty repository on GitHub, then point your clone at it and push:

   ```bash
   git remote set-url origin https://github.com/YOUR-NAME/YOUR-REPO.git
   git push -u origin main
   ```

   CI runs on the push. If you use GitHub's Fork button instead, turn workflows on in the fork's Actions tab first.

2. Put your app's address and test account in `.env`. It is git-ignored; never commit a real password.
3. In `playwright.config.ts`, set `testIdAttribute` to the attribute your app uses. Playwright's default is `data-testid`; the demo shop uses `data-test`.
4. Replace `LoginPage` and `InventoryPage` in `src/pages/`, the products in `src/utils/testData.ts` and the tests in `tests/web/`. Update `src/fixtures/index.ts` and `tests/fixtures.ts` to match. `npm run typecheck` points out references you missed.
5. For CI, add `DEV_BASE_URL` and `DEV_USERNAME` as repository variables and `DEV_PASSWORD` as a secret, after reading the limitation above. `qa` and `stage` work the same way.
6. Protect `main` so that a red check blocks merging.

## Commands

| Command                | What it does                                          |
| ---------------------- | ----------------------------------------------------- |
| `npm test`             | Runs every test                                       |
| `npm run test:smoke`   | Runs what a pull request runs                         |
| `npm run test:headed`  | Runs with the browser visible                         |
| `npm run test:ui`      | Opens Playwright's interactive mode                   |
| `npm run report`       | Opens the last HTML report                            |
| `npm run check`        | Type check, lint and format check                     |
| `npm run lint:fix`     | Fixes the lint errors that can be fixed automatically |
| `npm run format`       | Formats every file                                    |
| `TEST_ENV=qa npm test` | Tests another environment (macOS, Linux)              |

On Windows, set `TEST_ENV` in `.env` instead.

## Contributing

Bug reports are welcome, especially "I followed the quickstart and it broke". See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
