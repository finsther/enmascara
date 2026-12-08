interface Hidden {
  readonly value: number;
}

/**
 * Wraps a number.
 *
 * @param value - Number to wrap.
 * @returns The wrapped number.
 */
export function wrap(value: number): Hidden {
  return { value };
}
