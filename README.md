# qa-kit

A strictly typed Playwright + TypeScript test automation framework, built in public.

## What works today

- Playwright + TypeScript in strict mode, with ESLint rules that fail the build on flaky patterns such as `waitForTimeout`
- Environment config (dev, qa, stage) validated with Zod at startup, so a bad `.env` stops the run with a readable message. Each environment has its own base URL and login; passwords are never printed
- Page objects for the public [Sauce Demo](https://www.saucedemo.com/) shop, on a shared `BasePage`
- 3 web specs tagged `@smoke` and `@regression`, plus 18 browserless `@unit` specs for the config loader
- GitHub Actions CI: every pull request runs the static checks and the `@smoke` + `@unit` specs within a 5-minute budget; every push to `main` runs the full suite. The HTML report is uploaded on every run, including failures
- Dependabot for npm and GitHub Actions, with actions pinned to full commit SHAs

## What's next

Custom Playwright fixtures, so specs get their page objects without building them by hand.
