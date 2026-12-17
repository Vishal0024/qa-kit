import type { Credentials } from '../config/env.js';

/**
 * Products in the demo shop, named exactly as the shop shows them. Specs refer to products through
 * this object, so a renamed product is fixed in one place and a typo fails the type check.
 */
export const products = {
  backpack: 'Sauce Labs Backpack',
  bikeLight: 'Sauce Labs Bike Light',
} as const;

export type ProductName = (typeof products)[keyof typeof products];

/**
 * The same account with a password that is guaranteed to be wrong. Derived from the configured
 * password, so no second credential has to live in code or in `.env`.
 */
export function withWrongPassword(credentials: Credentials): Credentials {
  return { ...credentials, password: `${credentials.password}-wrong` };
}
