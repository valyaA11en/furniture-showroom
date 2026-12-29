export const fillings = { shelves: 'Полки', rail: 'Штанга', drawers: 'Ящики' } as const
export const materials = { oak: 'Светлый дуб', white: 'Матовый белый' } as const

export type Filling = keyof typeof fillings
export type Material = keyof typeof materials
export type Section = {
  id: string
  width: number
  filling: Filling
  material: Material
  door: boolean
  leaves?: 2
  shelves?: number
}

export type Wardrobe = {
  width: number
  height: number
  depth: number
  sections: Section[]
}

export const dimensions = {
  width: { label: 'Ширина шкафа', min: 600, max: 3600 },
  height: { label: 'Высота шкафа', min: 1800, max: 2800 },
  depth: { label: 'Глубина шкафа', min: 450, max: 750 },
} as const

export type Dimension = keyof typeof dimensions
export const maximumSections = 6
export const drawerMinimum = 450
export const drawerCount = 3
const sectionMinimum = 300

export const demoWardrobe: Wardrobe = {
  width: 1800,
  height: 2200,
  depth: 600,
  sections: [
    { id: 'left', width: 700, filling: 'rail', material: 'oak', door: true },
    { id: 'center', width: 400, filling: 'shelves', material: 'white', door: true },
    { id: 'right', width: 700, filling: 'shelves', material: 'oak', door: true },
  ],
}

export type Edit =
  | { type: 'dimension'; dimension: Dimension; value: number }
  | { type: 'resize'; id: string; neighbor: string; width: number }
  | { type: 'reorder'; id: string; direction: -1 | 1 }
  | { type: 'filling'; id: string; filling: Filling; donor?: string }
  | { type: 'appearance'; id: string; appearance: Partial<Pick<Section, 'material' | 'door' | 'shelves'>> }
  | { type: 'add'; id: string }
  | { type: 'remove'; id: string }

type EditResult = { ok: true; value: Wardrobe } | { ok: false; message: string }

const success = (value: Wardrobe): EditResult => ({ ok: true, value })
const invalid = (message: string): EditResult => ({ ok: false, message })

export function minimumWidth(section: Pick<Section, 'filling'>) {
  return section.filling === 'drawers' ? drawerMinimum : sectionMinimum
}

export function neighboringSections(wardrobe: Wardrobe, index: number) {
  return [wardrobe.sections[index + 1], wardrobe.sections[index - 1]].filter(Boolean)
}

export function drawerExpansion(wardrobe: Wardrobe, id: string) {
  const index = wardrobe.sections.findIndex(section => section.id === id)
  const section = wardrobe.sections[index]
  if (!section || section.width >= drawerMinimum) return undefined

  const difference = drawerMinimum - section.width
  const neighbor = neighboringSections(wardrobe, index)
    .find(candidate => candidate.width - minimumWidth(candidate) >= difference)

  return neighbor && { neighbor, number: wardrobe.sections.indexOf(neighbor) + 1, difference }
}

export function resizeLimits(section: Section, neighbor: Section) {
  return { min: minimumWidth(section), max: section.width + neighbor.width - minimumWidth(neighbor) }
}

function resize(wardrobe: Wardrobe, id: string, neighborId: string, width: number): EditResult {
  const index = wardrobe.sections.findIndex(section => section.id === id)
  const target = wardrobe.sections[index]
  const neighbor = neighboringSections(wardrobe, index).find(section => section.id === neighborId)
  if (!target || !neighbor || target === neighbor) return invalid('Для изменения ширины нужна соседняя секция.')

  const { min, max } = resizeLimits(target, neighbor)
  if (!Number.isInteger(width) || width < min || width > max) {
    return invalid(`Введите от ${min} до ${max} мм. У соседней секции должно остаться ${minimumWidth(neighbor)} мм или больше.`)
  }
  if (width === target.width) return success(wardrobe)

  const delta = width - target.width
  return success({
    ...wardrobe,
    sections: wardrobe.sections.map(section => {
      if (section.id === id) return { ...section, width }
      if (section.id === neighborId) return { ...section, width: section.width - delta }
      return section
    }),
  })
}

function reclaimWidth(sections: Section[], amount: number) {
  let remaining = amount
  return sections.map(section => {
    const taken = Math.min(remaining, section.width - minimumWidth(section))
    remaining -= taken
    return taken ? { ...section, width: section.width - taken } : section
  })
}

function updateDimension(wardrobe: Wardrobe, dimension: Dimension, value: number): EditResult {
  const { min, max, label } = dimensions[dimension]
  if (!Number.isInteger(value) || value < min || value > max) return invalid(`${label}: от ${min} до ${max} мм.`)
  if (wardrobe[dimension] === value) return success(wardrobe)
  if (dimension !== 'width') return success({ ...wardrobe, [dimension]: value })

  const totalMinimum = wardrobe.sections.reduce((sum, section) => sum + minimumWidth(section), 0)
  if (value < totalMinimum) return invalid(`Для текущего наполнения ширина шкафа должна быть не меньше ${totalMinimum} мм.`)
  const delta = value - wardrobe.width
  if (delta < 0) return success({ ...wardrobe, width: value, sections: reclaimWidth(wardrobe.sections, -delta) })

  const share = Math.floor(delta / wardrobe.sections.length)
  const remainder = delta % wardrobe.sections.length
  const sections = wardrobe.sections.map((section, index) => ({
    ...section,
    width: section.width + share + (index < remainder ? 1 : 0),
  }))
  return success({ ...wardrobe, width: value, sections })
}

export function addSectionReason(wardrobe: Wardrobe) {
  if (wardrobe.sections.length >= maximumSections) return `В шкафу может быть до ${maximumSections} секций.`
  const available = wardrobe.sections.reduce((sum, section) => sum + section.width - minimumWidth(section), 0)
  return available < sectionMinimum ? `Расширьте шкаф ещё на ${sectionMinimum - available} мм для новой секции.` : undefined
}

export function applyEdit(wardrobe: Wardrobe, edit: Edit): EditResult {
  if (edit.type === 'dimension') return updateDimension(wardrobe, edit.dimension, edit.value)
  if (edit.type === 'resize') return resize(wardrobe, edit.id, edit.neighbor, edit.width)
  if (edit.type === 'add') {
    const reason = addSectionReason(wardrobe)
    if (reason) return invalid(reason)
    if (wardrobe.sections.some(section => section.id === edit.id)) return invalid('Секция с таким идентификатором уже существует.')
    const sections = reclaimWidth(wardrobe.sections, sectionMinimum)
    return success({ ...wardrobe, sections: [...sections, { id: edit.id, width: sectionMinimum, filling: 'shelves', material: 'oak', door: true }] })
  }

  const index = wardrobe.sections.findIndex(section => section.id === edit.id)
  const section = wardrobe.sections[index]
  if (!section) return invalid('Выберите секцию.')
  const replaceSection = (next: Section, base = wardrobe) => success({
    ...base,
    sections: base.sections.map(candidate => candidate.id === next.id ? next : candidate),
  })

  if (edit.type === 'reorder') {
    const adjacent = index + edit.direction
    if (!wardrobe.sections[adjacent]) return invalid('В этом направлении больше нет секций.')
    const sections = [...wardrobe.sections]
    ;[sections[index], sections[adjacent]] = [sections[adjacent], sections[index]]
    return success({ ...wardrobe, sections })
  }

  if (edit.type === 'remove') {
    if (wardrobe.sections.length < 2) return invalid('В шкафу должна остаться хотя бы одна секция.')
    const recipient = neighboringSections(wardrobe, index)[0]
    const sections = wardrobe.sections.filter(candidate => candidate.id !== section.id).map(candidate =>
      candidate.id === recipient.id ? { ...candidate, width: candidate.width + section.width } : candidate,
    )
    return success({ ...wardrobe, sections })
  }

  if (edit.type === 'appearance') {
    const shelves = edit.appearance.shelves
    if (shelves !== undefined && (!Number.isInteger(shelves) || shelves < 1 || shelves > 7)) {
      return invalid('Можно выбрать от одной до семи полок.')
    }
    const next = { ...section, ...edit.appearance }
    return next.door === section.door && next.material === section.material && next.shelves === section.shelves
      ? success(wardrobe) : replaceSection(next)
  }

  if (edit.filling === section.filling) return success(wardrobe)
  if (section.width >= minimumWidth({ filling: edit.filling })) {
    return replaceSection({ ...section, filling: edit.filling })
  }
  if (edit.filling === 'drawers' && edit.donor) {
    const resized = resize(wardrobe, section.id, edit.donor, drawerMinimum)
    if (resized.ok) return replaceSection({ ...section, width: drawerMinimum, filling: edit.filling }, resized.value)
    return resized
  }

  return invalid(`Для ящиков нужно минимум ${drawerMinimum} мм.`)
}

export function shelfLevels(section: Section) {
  const count = section.shelves ?? 4
  return Array.from({ length: count }, (_, index) => (index + 1) / (count + 1))
}
