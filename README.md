# qa-kit

A strictly typed Playwright + TypeScript test automation framework, built in public.

## What works today

- Playwright + TypeScript in strict mode, with ESLint rules that fail the build on flaky patterns such as `waitForTimeout`
- Environment config (dev, qa, stage) validated with Zod at startup, so a bad `.env` stops the run with a readable message
- Page objects for the public [Sauce Demo](https://www.saucedemo.com/) shop, on a shared `BasePage`
- 3 passing web specs, tagged `@smoke` and `@regression`

## What's next

CI on GitHub Actions: install, cache, run, and publish the HTML report.
