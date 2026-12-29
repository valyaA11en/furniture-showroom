import { expect, test } from '@playwright/test'

test('расширение под ящики меняет цену, отменяется и сохраняется', async ({ page }) => {
  await page.goto('/')
  const width = page.getByLabel('Ширина секции')
  const drawers = page.getByRole('radio', { name: 'Ящики' })
  const price = page.getByLabel('Итоговая стоимость')
  const expand = page.getByRole('button', { name: 'Расширить до 450 мм' })
  const openFaces = page.getByRole('button', { name: 'Без дверец' })

  await openFaces.click()
  await expect(openFaces).toHaveAttribute('aria-pressed', 'true')
  await expect(width).toHaveValue('400')
  await expect(drawers).toBeDisabled()
  await expect(price).not.toBeEmpty()
  const originalPrice = await price.innerText()

  await expand.click()
  await expect(width).toHaveValue('450')
  await expect(drawers).toBeChecked()
  await expect(price).not.toHaveText(originalPrice)
  await page.getByRole('button', { name: 'Отменить последнее изменение' }).click()
  await expect(width).toHaveValue('400')
  await expect(price).toHaveText(originalPrice)

  await expand.click()
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await expect(page.getByText('Проект сохранён в этом браузере.')).toBeVisible()
  await page.reload()
  await expect(width).toHaveValue('450')
  await expect(drawers).toBeChecked()
})

test('перетягивание перегородки отменяется одним действием', async ({ page }) => {
  await page.goto('/')
  const divider = page.getByRole('slider').first()
  const original = Number(await divider.getAttribute('aria-valuenow'))
  const area = await divider.boundingBox()
  if (!area) throw new Error('Divider not visible')

  const x = area.x + area.width / 2
  const y = area.y + area.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 24, y, { steps: 4 })
  await page.mouse.up()
  await expect.poll(async () => Number(await divider.getAttribute('aria-valuenow'))).toBeGreaterThan(original)
  await page.getByRole('button', { name: 'Отменить последнее изменение' }).click()
  await expect(divider).toHaveAttribute('aria-valuenow', String(original))
})

test('на телефоне настройки открываются в нижней панели', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const trigger = page.getByRole('button', { name: 'Настройки секции' })
  const panel = page.getByRole('region', { name: 'Выбранная секция', includeHidden: true })
  await expect(panel).toBeHidden()
  await trigger.click()
  await expect(panel).toBeVisible()
  expect(await panel.evaluate(element => getComputedStyle(element).position)).toBe('fixed')
  await page.getByRole('button', { name: 'Закрыть настройки' }).click()
  await expect(trigger).toBeFocused()
})
