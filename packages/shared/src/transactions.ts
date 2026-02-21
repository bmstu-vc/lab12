export const DEFAULT_SERIALIZABLE_TRANSACTION_RETRY_LIMIT = 5;

export type TransactionRunner<TClient> = <T>(operation: (tx: TClient) => Promise<T>) => Promise<T>;

export function isRetryableTransactionError(error: unknown): error is { code?: string; message?: string; cause?: unknown } {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  if ("code" in error && error.code === "P2034") {
    return true;
  }

  if ("message" in error && typeof error.message === "string" && error.message.includes("TransactionWriteConflict")) {
    return true;
  }

  if ("cause" in error) {
    return isRetryableTransactionError(error.cause);
  }

  return false;
}

export function createRetryingTransactionRunner<TClient>(
  runTransaction: TransactionRunner<TClient>,
  options?: { maxRetries?: number },
): TransactionRunner<TClient> {
  const maxRetries = options?.maxRetries ?? DEFAULT_SERIALIZABLE_TRANSACTION_RETRY_LIMIT;

  return async function runWithRetries<T>(operation: (tx: TClient) => Promise<T>): Promise<T> {
    let attempt = 0;

    while (true) {
      try {
        return await runTransaction(operation);
      } catch (error) {
        if (!isRetryableTransactionError(error) || attempt >= maxRetries - 1) {
          throw error;
        }

        attempt += 1;
      }
    }
  };
}
