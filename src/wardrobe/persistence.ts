import { dimensions, maximumSections, minimumWidth, type Section, type Wardrobe } from './model'

const storageKey = 'furniture-showroom.wardrobe'
type LoadResult =
  | { kind: 'loaded'; wardrobe: Wardrobe }
  | { kind: 'empty' }
  | { kind: 'error'; message: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function inside(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

function parseSection(value: unknown): Section | undefined {
  if (!isRecord(value)) return
  const { id, width, filling, material, door, leaves, shelves } = value
  if (typeof id !== 'string' || !id.trim() || id.length > 80 || typeof door !== 'boolean') return
  if (filling !== 'shelves' && filling !== 'rail' && filling !== 'drawers') return
  if (material !== 'oak' && material !== 'white') return
  if (!inside(width, minimumWidth({ filling }), dimensions.width.max)) return
  if (shelves !== undefined && !inside(shelves, 1, 7)) return
  if (leaves !== undefined && leaves !== 2) return
  return { id, width, filling, material, door, leaves, shelves }
}

function parseWardrobe(value: unknown): Wardrobe | undefined {
  if (!isRecord(value)) return
  const { width, height, depth, sections } = value
  if (!inside(width, dimensions.width.min, dimensions.width.max)) return
  if (!inside(height, dimensions.height.min, dimensions.height.max)) return
  if (!inside(depth, dimensions.depth.min, dimensions.depth.max)) return
  if (!Array.isArray(sections) || sections.length < 1 || sections.length > maximumSections) return
  const valid: Section[] = []
  for (const candidate of sections) {
    const section = parseSection(candidate)
    if (!section) return
    valid.push(section)
  }
  if (new Set(valid.map(section => section.id)).size !== valid.length) return
  if (valid.reduce((sum, section) => sum + section.width, 0) !== width) return
  return { width, height, depth, sections: valid }
}

export function loadWardrobe(): LoadResult {
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (raw === null) return { kind: 'empty' }

    // Не доверяем данным из localStorage: их могли записать более старые версии приложения.
    const value: unknown = raw.length < 20_000 ? JSON.parse(raw) : null
    const wardrobe = isRecord(value) && value.version === 1 ? parseWardrobe(value.wardrobe) : undefined
    return wardrobe
      ? { kind: 'loaded', wardrobe }
      : { kind: 'error', message: 'Сохранённый проект несовместим с этой версией.' }
  } catch {
    return { kind: 'error', message: 'Не удалось прочитать сохранённый проект.' }
  }
}

export function saveWardrobe(wardrobe: Wardrobe): string | undefined {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify({ version: 1, wardrobe }))
  } catch {
    return 'Не удалось сохранить проект. Проверьте доступ к локальному хранилищу браузера.'
  }
}
