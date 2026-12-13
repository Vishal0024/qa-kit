import { expect, type Locator, type Page } from '@playwright/test';
import type { Credentials } from '../config/env.js';
import { BasePage } from './BasePage.js';

/** The sign-in form at the root of the application. */
export class LoginPage extends BasePage {
  protected readonly path = './';

  readonly username: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    super(page);
    this.username = page.getByLabel('Username');
    this.password = page.getByLabel('Password');
    this.submit = page.getByRole('button', { name: 'Login' });
    this.error = page.getByTestId('error');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.username).toBeVisible();
    await expect(this.password).toBeVisible();
    await expect(this.submit).toBeEnabled();
  }

  /** Fills in and submits the form. Says nothing about the outcome: assert on the page that should follow. */
  async login({ username, password }: Credentials): Promise<void> {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submit.click();
  }

  /** Asserts that sign-in was refused with a message containing `message`. */
  async expectError(message: string | RegExp): Promise<void> {
    await expect(this.error).toBeVisible();
    await expect(this.error).toContainText(message);
  }
}
