import type { Section, Wardrobe } from './model'

export type Niche = { width: number; height: number; depth: number; front: number }

export const sampleNiche: Niche = { width: 1840, height: 2300, depth: 650, front: 600 }
export const hardwareClearance = 45

export function clearance(wardrobe: Wardrobe, niche: Niche) {
  const side = (niche.width - wardrobe.width) / 2
  const top = niche.height - wardrobe.height
  const back = niche.depth - wardrobe.depth
  const doors = wardrobe.sections.filter(section => section.door)
  const requiredFront = doors.length ? Math.max(...doors.map(section => Math.ceil(section.width / (section.leaves ?? 1)) + hardwareClearance)) : 0
  return { side, top, back, front: niche.front - requiredFront, requiredFront, bodyFits: side >= 0 && top >= 0 && back >= 0 }
}

export function openingAngle(section: Section, niche: Niche) {
  const available = Math.max(0, niche.front - hardwareClearance)
  return Math.asin(Math.min(1, available / (section.width / (section.leaves ?? 1))))
}
