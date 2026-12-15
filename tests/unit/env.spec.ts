import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { EnvValidationError, loadEnv, parseEnvironment } from '../../src/config/env.js';

const urls = {
  DEV_BASE_URL: 'https://dev.example.com',
  QA_BASE_URL: 'https://qa.example.com',
  STAGE_BASE_URL: 'https://stage.example.com',
};

const accounts = {
  DEV_USERNAME: 'dev-user',
  DEV_PASSWORD: 'dev-pass',
  QA_USERNAME: 'qa-user',
  QA_PASSWORD: 'qa-pass',
  STAGE_USERNAME: 'stage-user',
  STAGE_PASSWORD: 'stage-pass',
};

/** A complete, valid configuration for every environment. */
const full = { ...urls, ...accounts };

function problemsFor(source: NodeJS.Dict<string>): readonly string[] {
  try {
    parseEnvironment(source);
  } catch (error) {
    if (error instanceof EnvValidationError) {
      return error.problems;
    }
    throw error;
  }
  throw new Error('Expected parseEnvironment to throw EnvValidationError');
}

test.describe('env parser', { tag: '@unit' }, () => {
  test('defaults to dev when TEST_ENV is unset', () => {
    expect(parseEnvironment(full)).toEqual({
      testEnv: 'dev',
      baseURL: 'https://dev.example.com',
      credentials: { username: 'dev-user', password: 'dev-pass' },
    });
  });

  for (const [testEnv, baseURL, username] of [
    ['qa', urls.QA_BASE_URL, accounts.QA_USERNAME],
    ['stage', urls.STAGE_BASE_URL, accounts.STAGE_USERNAME],
  ] as const) {
    test(`selects the ${testEnv} base URL and credentials`, () => {
      const result = parseEnvironment({ ...full, TEST_ENV: testEnv });
      expect(result.testEnv).toBe(testEnv);
      expect(result.baseURL).toBe(baseURL);
      expect(result.credentials.username).toBe(username);
    });
  }

  test('only requires the values for the selected environment', () => {
    expect(
      parseEnvironment({
        TEST_ENV: 'qa',
        QA_BASE_URL: 'http://localhost:3000',
        QA_USERNAME: 'qa-user',
        QA_PASSWORD: 'qa-pass',
      }),
    ).toEqual({
      testEnv: 'qa',
      baseURL: 'http://localhost:3000',
      credentials: { username: 'qa-user', password: 'qa-pass' },
    });
  });

  test('treats blank and padded values as unset or trimmed', () => {
    expect(
      parseEnvironment({
        TEST_ENV: ' ',
        DEV_BASE_URL: '  https://dev.example.com  ',
        DEV_USERNAME: ' dev-user ',
        DEV_PASSWORD: 'dev-pass',
      }),
    ).toEqual({
      testEnv: 'dev',
      baseURL: 'https://dev.example.com',
      credentials: { username: 'dev-user', password: 'dev-pass' },
    });
  });

  test('returns a frozen object, credentials included', () => {
    const result = parseEnvironment(full);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.credentials)).toBe(true);
  });

  test('rejects an unknown TEST_ENV and names the allowed values', () => {
    expect(problemsFor({ ...full, TEST_ENV: 'prod' })).toEqual([
      'TEST_ENV must be one of dev, qa, stage, got "prod".',
    ]);
  });

  test('reports a missing base URL for the selected environment', () => {
    expect(problemsFor({ ...full, STAGE_BASE_URL: undefined, TEST_ENV: 'stage' })).toEqual([
      'STAGE_BASE_URL is required when TEST_ENV=stage.',
    ]);
  });

  test('reports missing credentials for the selected environment', () => {
    expect(problemsFor({ ...urls, TEST_ENV: 'qa', QA_USERNAME: 'qa-user' })).toEqual([
      'QA_PASSWORD is required when TEST_ENV=qa.',
    ]);
  });

  test('lists every missing value for the selected environment in one error', () => {
    expect(problemsFor({ TEST_ENV: 'stage' })).toEqual([
      'STAGE_BASE_URL is required when TEST_ENV=stage.',
      'STAGE_USERNAME is required when TEST_ENV=stage.',
      'STAGE_PASSWORD is required when TEST_ENV=stage.',
    ]);
  });

  test('never echoes a password in the error message', () => {
    const secret = 'do-not-print-me';
    expect(() =>
      parseEnvironment({ TEST_ENV: 'prod', DEV_BASE_URL: 'oops', DEV_PASSWORD: secret }),
    ).toThrow(EnvValidationError);
    expect(problemsFor({ TEST_ENV: 'prod', DEV_PASSWORD: secret }).join('\n')).not.toContain(
      secret,
    );
  });

  test('rejects URLs that are not http(s)', () => {
    expect(problemsFor({ DEV_BASE_URL: 'ftp://dev.example.com' })).toEqual([
      'DEV_BASE_URL must be a full http(s) URL such as https://example.com, got "ftp://dev.example.com".',
    ]);
  });

  test('lists every invalid value in one error', () => {
    expect(
      problemsFor({ TEST_ENV: 'prod', DEV_BASE_URL: 'not a url', QA_BASE_URL: 'example.com' }),
    ).toEqual([
      'TEST_ENV must be one of dev, qa, stage, got "prod".',
      'DEV_BASE_URL must be a full http(s) URL such as https://example.com, got "not a url".',
      'QA_BASE_URL must be a full http(s) URL such as https://example.com, got "example.com".',
    ]);
  });

  test('error message tells the reader where values come from', () => {
    expect(() => parseEnvironment({ TEST_ENV: 'qa' })).toThrow(/copy \.env\.example to \.env/);
  });
});

test.describe('env file loading', { tag: '@unit' }, () => {
  let dir: string;
  let envFile: string;

  test.beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'qa-kit-env-'));
    envFile = join(dir, '.env');
    writeFileSync(
      envFile,
      [
        'DEV_BASE_URL=https://file.example.com',
        'DEV_USERNAME=file-user',
        'DEV_PASSWORD=file-pass',
      ].join('\n'),
    );
  });

  test.afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  test('reads values from the .env file', () => {
    expect(loadEnv(envFile, {})).toEqual({
      testEnv: 'dev',
      baseURL: 'https://file.example.com',
      credentials: { username: 'file-user', password: 'file-pass' },
    });
  });

  test('a shell variable overrides the file', () => {
    expect(loadEnv(envFile, { DEV_PASSWORD: 'shell-pass' }).credentials.password).toBe(
      'shell-pass',
    );
  });

  test('a blank shell variable falls back to the file, as an unset CI secret does', () => {
    const loaded = loadEnv(envFile, { DEV_BASE_URL: '', DEV_PASSWORD: '  ' });
    expect(loaded.baseURL).toBe('https://file.example.com');
    expect(loaded.credentials.password).toBe('file-pass');
  });

  test('a missing .env file is allowed when the shell sets every value', () => {
    expect(
      loadEnv(join(dir, 'absent.env'), {
        DEV_BASE_URL: 'https://shell.example.com',
        DEV_USERNAME: 'u',
        DEV_PASSWORD: 'p',
      }).baseURL,
    ).toBe('https://shell.example.com');
  });
});
