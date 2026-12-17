const WEAK = new Set(['12345678', '87654321', '11223344', '12121212', '12341234', '98765432']);

/** A random numeric-only starting password for a locked-out person. Generated here, shown once, never stored. */
export function startingPassword(length = 8): string {
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint32Array(length));
    const p = String(1 + (bytes[0] % 9)) + Array.from(bytes.slice(1), (b) => String(b % 10)).join('');
    if (!WEAK.has(p) && !/^(\d)\1+$/.test(p)) return p;
  }
}
