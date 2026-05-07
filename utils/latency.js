// ----------------------------------------
// Latency Utility
// Measures precise execution time for
// any async operation (model API calls).
// Uses process.hrtime.bigint() for
// nanosecond precision — much more accurate
// than Date.now() which is millisecond only.
// ----------------------------------------

/**
 * Wraps an async function and measures how long it takes to resolve.
 *
 * @param {Function} fn - Any async function to measure
 * @returns {{ result: any, latencyMs: number }}
 *
 * @example
 * const { result, latencyMs } = await measureLatency(() => callMistral(prompt));
 * console.log(`Mistral responded in ${latencyMs}ms`);
 */
export async function measureLatency(fn) {
    const start = process.hrtime.bigint();
  
    const result = await fn();
  
    const end = process.hrtime.bigint();
  
    // Convert nanoseconds → milliseconds, rounded to 2 decimal places
    const latencyMs = Number((end - start) / 1_000_000n);
  
    return { result, latencyMs };
  }
  
  /**
   * Returns the current high-resolution timestamp in milliseconds.
   * Useful for manually marking start/end points.
   *
   * @returns {bigint}
   */
  export function startTimer() {
    return process.hrtime.bigint();
  }
  
  /**
   * Calculates elapsed time in milliseconds from a previously recorded start time.
   *
   * @param {bigint} start - Value returned from startTimer()
   * @returns {number} Elapsed time in milliseconds
   */
  export function elapsedMs(start) {
    const end = process.hrtime.bigint();
    return Number((end - start) / 1_000_000n);
  }