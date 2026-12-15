import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';
import { z } from 'zod';

/** Environments a test run can target. Selected with `TEST_ENV`. */
export const TEST_ENVIRONMENTS = ['dev', 'qa', 'stage'] as const;
export type TestEnvironment = (typeof TEST_ENVIRONMENTS)[number];

/** The variables that configure each environment. Only the selected environment's are required. */
const ENV_KEYS = {
  dev: { baseURL: 'DEV_BASE_URL', username: 'DEV_USERNAME', password: 'DEV_PASSWORD' },
  qa: { baseURL: 'QA_BASE_URL', username: 'QA_USERNAME', password: 'QA_PASSWORD' },
  stage: { baseURL: 'STAGE_BASE_URL', username: 'STAGE_USERNAME', password: 'STAGE_PASSWORD' },
} as const satisfies Record<
  TestEnvironment,
  Readonly<Record<'baseURL' | 'username' | 'password', string>>
>;

/** The account the tests sign in with. */
export interface Credentials {
  readonly username: string;
  readonly password: string;
}

/** Validated, read-only configuration for the current run. */
export interface Env {
  readonly testEnv: TestEnvironment;
  readonly baseURL: string;
  readonly credentials: Credentials;
}

/** Thrown when the environment cannot be turned into a valid {@link Env}. Lists every invalid value it found. */
export class EnvValidationError extends Error {
  readonly #problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(
      [
        'Invalid test configuration. Fix the following and run again:',
        ...problems.map((problem) => `  - ${problem}`),
        '',
        'Values come from your shell first, then from .env (copy .env.example to .env to start).',
      ].join('\n'),
    );
    this.name = 'EnvValidationError';
    this.#problems = Object.freeze([...problems]);
    // A configuration error is the user's to fix, not a code path to debug: print the message alone.
    this.stack = `${this.name}: ${this.message}`;
  }

  /** Each problem as a single sentence, in the order found. */
  get problems(): readonly string[] {
    return this.#problems;
  }
}

const httpUrl = (key: string): z.ZodOptional<z.ZodURL> =>
  z
    .url({
      protocol: /^https?$/,
      error: (issue) =>
        `${key} must be a full http(s) URL such as https://example.com, got ${JSON.stringify(issue.input)}.`,
    })
    .optional();

/** A free-form secret or name. Never echoed in error messages, so a password cannot leak into logs. */
const optionalText = z.string().optional();

const schema = z
  .object({
    TEST_ENV: z
      .enum(TEST_ENVIRONMENTS, {
        error: (issue) =>
          `TEST_ENV must be one of ${TEST_ENVIRONMENTS.join(', ')}, got ${JSON.stringify(issue.input)}.`,
      })
      .default('dev'),
    DEV_BASE_URL: httpUrl(ENV_KEYS.dev.baseURL),
    QA_BASE_URL: httpUrl(ENV_KEYS.qa.baseURL),
    STAGE_BASE_URL: httpUrl(ENV_KEYS.stage.baseURL),
    DEV_USERNAME: optionalText,
    DEV_PASSWORD: optionalText,
    QA_USERNAME: optionalText,
    QA_PASSWORD: optionalText,
    STAGE_USERNAME: optionalText,
    STAGE_PASSWORD: optionalText,
  })
  .transform((value, ctx): Env => {
    const keys = ENV_KEYS[value.TEST_ENV];
    for (const key of [keys.baseURL, keys.username, keys.password]) {
      if (value[key] === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: `${key} is required when TEST_ENV=${value.TEST_ENV}.`,
        });
      }
    }
    const baseURL = value[keys.baseURL];
    const username = value[keys.username];
    const password = value[keys.password];
    if (baseURL === undefined || username === undefined || password === undefined) {
      return z.NEVER;
    }
    return Object.freeze({
      testEnv: value.TEST_ENV,
      baseURL,
      credentials: Object.freeze({ username, password }),
    });
  });

/** Blank values (`KEY=` in .env) count as unset, so defaults and "required" checks behave predictably. */
function withoutBlanks(source: NodeJS.Dict<string>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(source)) {
    const trimmed = value?.trim();
    if (trimmed !== undefined && trimmed !== '') {
      result[key] = trimmed;
    }
  }
  return result;
}

/**
 * Validates raw environment variables and returns the configuration for the selected environment.
 * Pure: reads nothing from disk or `process.env`, so it can be tested directly.
 *
 * @throws {EnvValidationError} listing every invalid value; missing values are reported once the values present are valid.
 */
export function parseEnvironment(source: NodeJS.Dict<string>): Env {
  const result = schema.safeParse(withoutBlanks(source));
  if (!result.success) {
    throw new EnvValidationError(result.error.issues.map((issue) => issue.message));
  }
  return result.data;
}

/** Reads a dotenv file if it exists. A missing file is fine: CI usually sets variables directly. */
function readEnvFile(path: string): NodeJS.Dict<string> {
  return existsSync(path) ? parseEnv(readFileSync(path, 'utf8')) : {};
}

/** Project root, resolved from this file so it works whatever directory the run starts from. */
const PROJECT_ROOT = resolve(import.meta.dirname, '..', '..');

/**
 * Loads `.env` from the project root, lets real environment variables override it, and validates the result.
 *
 * A blank shell variable does not override the file. CI maps optional secrets to variables
 * (`DEV_PASSWORD: ${{ secrets.DEV_PASSWORD }}`), and an unset secret arrives as an empty string:
 * it must fall back to `.env`, not erase the value.
 *
 * @throws {EnvValidationError} listing every invalid or missing variable.
 */
export function loadEnv(
  envFilePath: string = resolve(PROJECT_ROOT, '.env'),
  shell: NodeJS.Dict<string> = process.env,
): Env {
  return parseEnvironment({ ...withoutBlanks(readEnvFile(envFilePath)), ...withoutBlanks(shell) });
}

/** Configuration for this run, validated once when first imported. */
export const env: Env = loadEnv();
