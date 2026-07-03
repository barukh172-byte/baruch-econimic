/**
 * Simple retry utility with exponential backoff
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: { maxRetries?: number; delayMs?: number; label?: string } = {}
): Promise<T> {
  const { maxRetries = 2, delayMs = 1000, label = 'Task' } = options;
  let attempts = 0;

  while (attempts <= maxRetries) {
    try {
      return await fn();
    } catch (error: any) {
      attempts++;
      if (attempts > maxRetries) {
        throw new Error(`${label} failed after ${attempts} attempts: ${error.message}`);
      }
      
      const waitTime = delayMs * Math.pow(2, attempts - 1);
      console.warn(`[RETRY] ${label} failed (Attempt ${attempts}/${maxRetries}). Retrying in ${waitTime}ms...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
  
  throw new Error(`${label} unreachable execution path`);
}
