export async function runPool<T>(
  items: readonly T[],
  limit: number,
  worker: (item: T, index: number) => Promise<void>,
): Promise<void> {
  if (items.length === 0) return;

  const runners = Math.max(1, Math.min(limit, items.length));
  let next = 0;

  const workers = Array.from({ length: runners }, async () => {
    while (true) {
      const index = next;
      next += 1;
      if (index >= items.length) return;
      await worker(items[index], index);
    }
  });

  await Promise.all(workers);
}
