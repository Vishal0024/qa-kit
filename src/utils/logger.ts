/** Writes one line to the current test's log. */
export type Log = (message: string) => void;

/**
 * The log of a single test: lines stamped with the time since the test started.
 *
 * It does not print anything. The `log` fixture attaches the lines to the test's result, so they
 * show up in the HTML report and the trace next to the step that failed, instead of interleaving
 * with other workers' output in the terminal.
 */
export class TestLog {
  readonly #lines: string[] = [];
  readonly #startedAt = performance.now();

  /** Records one line. Bound to the instance, so it can be handed out on its own. */
  readonly write: Log = (message) => {
    const elapsed = Math.round(performance.now() - this.#startedAt);
    this.#lines.push(`+${String(elapsed)}ms ${message}`);
  };

  /** True until the first line is written. */
  get isEmpty(): boolean {
    return this.#lines.length === 0;
  }

  /** Every line, oldest first, one per line. */
  toString(): string {
    return this.#lines.join('\n');
  }
}
