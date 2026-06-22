/**
 * Calculates a random jitter delay in milliseconds.
 * Spans between 10% and 30% of the configured base interval.
 * This random delay offset helps mimic human actions to avoid spam checks.
 */
export function calculateJitterMs(baseIntervalMs: number): number {
  if (baseIntervalMs <= 0) return 0;
  
  const minJitter = 0.1;
  const maxJitter = 0.3;
  const factor = minJitter + Math.random() * (maxJitter - minJitter);
  
  return Math.floor(baseIntervalMs * factor);
}
