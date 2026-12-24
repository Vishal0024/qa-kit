# Contributing

Thanks for looking. qa-kit is maintained by one person in a few hours a week, so replies can take several days.

## The most useful things you can send

1. **A quickstart that failed.** Follow the [README](README.md#quickstart) on a clean machine and open an issue if any step breaks. Windows and Linux reports are especially useful, because the kit has only been developed on macOS.
2. **A README claim that is wrong or unclear.** The README tries to say plainly what the kit does not do. If it missed something, say so.
3. **A bug fix**, ideally with a test that fails without it.

For anything larger than a small fix, please open an issue first. The kit is kept small on purpose, and I would rather say no to an idea than to your finished work.

## Set up

Follow the [quickstart](README.md#quickstart). `npm test` should pass before you change anything.

## Before you open a pull request

```bash
npm run check
npm test
```

`npm run check` must pass with no warnings. `npm run format` and `npm run lint:fix` fix most of what it finds.

If you added or changed a browser test, run it several times to show that it is stable:

```bash
npx playwright test tests/web/cart.spec.ts --repeat-each=5
```

Keep each pull request to one change, and say what you ran to check it.

## House rules

- **No sleeps.** `waitForTimeout()`, `networkidle` and `{ force: true }` are lint errors. Wait for something the user can see, with an assertion such as `await expect(locator).toBeVisible()`.
- **Exceptions need a reason.** Disable a rule for one line only, and explain why after `--`. The linter checks for it.
- **Find elements the way a user does.** Prefer `getByRole` and `getByLabel`. Use a test id when an element has no name a user would know it by.
- **Tag every browser test.** `@smoke` runs on every pull request, which has a 5-minute limit. `@regression` runs on `main`. An untagged test does not run on pull requests.
- **Public demo sites only.** Do not add code, addresses, names or data from an employer or a client.

## Keep secrets out of issues

Playwright reports and traces contain the passwords your tests typed ([why](README.md#known-limitation-passwords-end-up-in-reports)). If you ran the kit against your own app, do not attach `playwright-report/`, `trace.zip` or your `.env`. Paste the error text instead.

## License

By contributing, you agree that your work is released under the [MIT License](LICENSE).
