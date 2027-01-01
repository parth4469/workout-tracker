export class AssertionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AssertionError';
  }
}

export function ok(condition: unknown, message?: string): asserts condition {
  if (!condition) {
    throw new AssertionError(message || 'Expected truthy value');
  }
}

export function equal<T>(actual: T, expected: T, message?: string): void {
  if (!Object.is(actual, expected)) {
    throw new AssertionError(
      message || `Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`
    );
  }
}

export function deepEqual(actual: unknown, expected: unknown, message?: string): void {
  const aJson = JSON.stringify(actual);
  const bJson = JSON.stringify(expected);
  if (aJson !== bJson) {
    throw new AssertionError(
      message || `Deep equality mismatch.\nExpected: ${bJson}\nActual:   ${aJson}`
    );
  }
}
