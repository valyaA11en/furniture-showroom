import { isChaise, isTabletop, type Chaise, type Tabletop } from './furniture-options'

export type Preferences = { width: number; finish: number; count: number; tabletop: Tabletop; chaise: Chaise }
export type SavedVariant = { id: string; name: string; preferences: Preferences }
export type VariantLibrary = { activeId: string; variants: SavedVariant[] }
type Allowed = { widths: number[]; count: number[]; finishes: number }
const key = (product: string) => 'furniture-showroom.catalog.v1.' + product

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parsePreferences(value: unknown, allowed: Allowed): Preferences | undefined {
  if (!record(value)) return
  const { width, finish, count, tabletop, chaise } = value
  if (typeof width !== 'number' || !allowed.widths.includes(width) ||
      typeof finish !== 'number' || !Number.isInteger(finish) || finish < 0 || finish >= allowed.finishes ||
      typeof count !== 'number' || !allowed.count.includes(count) || !isTabletop(tabletop) || !isChaise(chaise)) return
  return { width, finish, count, tabletop, chaise }
}

export function loadVariants(product: string, allowed: Allowed): VariantLibrary {
  const empty = { activeId: '', variants: [] }
  try {
    const raw = localStorage.getItem(key(product))
    if (raw === null) return empty
    const value: unknown = JSON.parse(raw)
    const legacy = parsePreferences(value, allowed)
    if (legacy) return { activeId: 'original', variants: [{ id: 'original', name: 'Вариант 1', preferences: legacy }] }
    if (!record(value) || !Array.isArray(value.variants)) return empty
    const variants: SavedVariant[] = []
    const ids = new Set<string>()
    for (const candidate of value.variants.slice(0, 30)) {
      if (!record(candidate) || typeof candidate.id !== 'string' || !candidate.id || ids.has(candidate.id) ||
        typeof candidate.name !== 'string' || !candidate.name.trim() || candidate.name.length > 60) continue
      const preferences = parsePreferences(candidate.preferences, allowed)
      if (!preferences) continue
      ids.add(candidate.id)
      variants.push({ id: candidate.id, name: candidate.name, preferences })
    }
    const activeId = variants.find(item => item.id === value.activeId)?.id ?? variants[0]?.id ?? ''
    return { activeId, variants }
  } catch { return empty }
}

export function saveVariants(product: string, library: VariantLibrary) {
  try {
    localStorage.setItem(key(product), JSON.stringify(library))
    return true
  } catch { return false }
}
