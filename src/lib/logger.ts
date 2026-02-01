/**
 * Secure logging utility that only logs in development mode
 * to prevent information leakage in production
 */

export const logError = (context: string, error: unknown) => {
  if (import.meta.env.DEV) {
    console.error(`[${context}]`, error);
  }
  // In production, errors are not logged to console
  // Could integrate with error tracking service (e.g., Sentry) here
};

export const logWarning = (context: string, message: string) => {
  if (import.meta.env.DEV) {
    console.warn(`[${context}]`, message);
  }
};

export const logDebug = (context: string, ...args: unknown[]) => {
  if (import.meta.env.DEV) {
    console.log(`[${context}]`, ...args);
  }
};
