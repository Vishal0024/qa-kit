import type { Page } from '@playwright/test';

/**
 * Shared behaviour for every page object.
 *
 * A page object knows two things about its page: where it lives (`path`) and how to tell it has
 * finished loading (`expectLoaded`). Navigation always ends with that check, so a spec never acts on
 * a half-rendered page and never needs a sleep.
 */
export abstract class BasePage {
  /**
   * Path of the page, relative to `baseURL`. Write it without a leading slash (`inventory.html`, or
   * `./` for the root) so a `baseURL` that includes a sub-path such as `https://host/app/` keeps it.
   */
  protected abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  /** Opens the page and waits until it is ready to use. */
  async goto(): Promise<void> {
    await this.page.goto(this.path);
    await this.expectLoaded();
  }

  /** Resolves once the page is visibly ready, using web-first assertions; fails with a readable message otherwise. */
  abstract expectLoaded(): Promise<void>;
}
