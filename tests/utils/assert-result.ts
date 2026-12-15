const describeValue = (value: unknown): string => {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
};

export function assertInstanceOf<T>(
  value: unknown,
  constructor: new (...args: never[]) => T
): asserts value is T {
  if (!(value instanceof constructor)) {
    throw new Error(
      `Expected an instance of ${constructor.name}, received: ${describeValue(value)}`
    );
  }
}

export function assertDefined<T>(value: T | undefined): asserts value is T {
  if (value === undefined) {
    throw new Error('Expected a defined value, received undefined');
  }
}

export function elementAt<T>(items: readonly T[], index: number): T {
  const value = items[index];

  if (value === undefined) {
    throw new Error(
      `Expected an element at index ${index}, received a collection of ${items.length}`
    );
  }

  return value;
}
