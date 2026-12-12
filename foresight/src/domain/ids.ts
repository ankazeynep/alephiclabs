let counter = 0;

/** Locally unique identifier (time + counter + randomness). Not a security token. */
export function newId(prefix = ''): string {
  counter = (counter + 1) % 1_000_000;
  const t = Date.now().toString(36);
  const c = counter.toString(36).padStart(3, '0');
  const r = Math.floor(Math.random() * 36 ** 4).toString(36).padStart(4, '0');
  return `${prefix}${t}${c}${r}`;
}

export function nowStamp(): string {
  return new Date().toISOString();
}
