/**
 * Tiny localStorage-backed table for mock data (VITE_USE_MOCKS=true only).
 * The seed is used until the first write, so a fresh browser (or test) always
 * starts from the same data, and changes survive a reload.
 */
export interface MockTable<T> {
  all(): T[]
  save(rows: T[]): void
  /** Replace the row with the same id, or add it. */
  upsert(row: T): T
  reset(): void
}

export function mockTable<T extends { id: string }>(key: string, seed: () => T[]): MockTable<T> {
  function all(): T[] {
    try {
      const raw = localStorage.getItem(key)
      if (raw === null) return seed()
      const parsed: unknown = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as T[]) : seed()
    } catch {
      return seed()
    }
  }

  function save(rows: T[]): void {
    try {
      localStorage.setItem(key, JSON.stringify(rows))
    } catch {
      // Storage blocked — the change just won't survive a reload.
    }
  }

  function upsert(row: T): T {
    const rows = all()
    const i = rows.findIndex((r) => r.id === row.id)
    save(i === -1 ? [...rows, row] : rows.map((r, j) => (j === i ? row : r)))
    return row
  }

  function reset(): void {
    try {
      localStorage.removeItem(key)
    } catch {
      // ignore
    }
  }

  return { all, save, upsert, reset }
}
