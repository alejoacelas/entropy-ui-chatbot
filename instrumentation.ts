/**
 * Next.js Instrumentation
 * This file runs at server startup before any requests are processed.
 * Use it to pre-warm connections and measure startup time.
 *
 * @see https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 */

export async function register() {
  const startTime = performance.now();

  // Only run on server (not edge runtime)
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Pre-warm storage connection
    const { StorageFactory } = await import('./storage/StorageFactory');
    StorageFactory.getStorage();

    const duration = (performance.now() - startTime).toFixed(2);
    console.log(`[instrumentation] Server startup completed in ${duration}ms`);
  }
}
