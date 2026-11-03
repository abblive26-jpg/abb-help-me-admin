const U = 'ABCDEFGHJKMNPQRSTUVWXYZ', L = 'abcdefghjkmnpqrstuvwxyz', D = '23456789'; // no look-alike characters (I l 1 O 0)

/** A random starting password for a locked-out person. Generated here, shown once, never stored. */
export function startingPassword(length = 10): string {
  const all = U + L + D;
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint32Array(length));
    const p = Array.from(bytes, (b) => all[b % all.length]).join('');
    if ([U, L, D].every((set) => [...p].some((c) => set.includes(c)))) return p;
  }
}
