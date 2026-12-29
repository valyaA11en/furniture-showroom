import { chaiseCenter, optionSurcharge } from './src/furniture-options'
import { gamingTabletopShape } from './src/furniture-geometry'
import { expect, test } from '@playwright/test'

test('расширение под ящики меняет цену, отменяется и сохраняется', async ({ page }) => {
  await page.goto('/configurator')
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
  await page.goto('/configurator')
  await page.getByRole('button', { name: 'Схема' }).click()
  const divider = page.getByRole('slider').first()
  const original = Number(await divider.getAttribute('aria-valuenow'))
  await divider.scrollIntoViewIfNeeded()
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
  await page.goto('/configurator')
  const trigger = page.getByRole('button', { name: 'Настройки секции' })
  const panel = page.getByRole('region', { name: 'Выбранная секция', includeHidden: true })
  await expect(panel).toBeHidden()
  await trigger.click()
  await expect(panel).toBeVisible()
  expect(await panel.evaluate(element => getComputedStyle(element).position)).toBe('fixed')
  await page.getByRole('button', { name: 'Закрыть настройки' }).click()
  await expect(trigger).toBeFocused()
})


test('из шоурума открывается отдельная страница с работающей 3D-моделью', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Собрать шкаф' }).click()
  await expect(page).toHaveURL(/\/configurator$/)
  const model = page.getByRole('region', { name: 'Трёхмерная модель шкафа' })
  await expect(model.locator('canvas')).toBeVisible()
  await model.getByRole('slider', { name: 'Поворот' }).fill('45')
  await expect(model.getByText('45°')).toBeVisible()
  await model.getByRole('button', { name: 'Без дверец' }).click()
  await expect(model.getByRole('button', { name: 'Без дверец' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('link', { name: 'В шоурум' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('ниша показывает зазоры и пересчитывает препятствие перед дверцами', async ({ page }) => {
  await page.goto('/configurator?mode=niche')
  await expect(page.getByText('Дверцам не хватает места')).toBeVisible()
  await expect(page.getByText('Добавьте перед фасадом 145 мм.')).toBeVisible()
  await expect(page.getByText('20 мм', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Показать открывание' }).click()
  await expect(page.getByRole('button', { name: 'Закрыть дверцы' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('Место перед фасадом, мм').fill('800')
  await expect(page.getByText('Шкаф помещается', { exact: true })).toBeVisible()
  await page.getByLabel('Ширина ниши, мм').fill('1700')
  await expect(page.getByText('Корпус не входит в нишу')).toBeVisible()
  await expect(page.getByText('-50 мм', { exact: true })).toBeVisible()
})

test('готовый проект, примерка створок, применение и лист проекта', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /Шкаф в спальню/ }).click()
  await expect(page.getByText('Дверцам не хватает места')).toBeVisible()
  const price = await page.getByLabel('Итоговая стоимость').innerText()
  await page.getByRole('button', { name: /Разделить широкие дверцы/ }).click()
  await expect(page.getByRole('region', { name: 'Сравнение вариантов' })).toBeVisible()
  await expect(page.getByText('Шкаф помещается', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Сохранить', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Применить вариант' }).click()
  await expect(page.getByLabel('Итоговая стоимость')).not.toHaveText(price)
  await page.getByRole('button', { name: 'Лист проекта' }).click()
  await expect(page.getByRole('region', { name: 'Лист проекта' }).getByText(/две створки/)).toHaveCount(2)
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await expect(page.getByText('Проект сохранён в этом браузере.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Шкаф помещается', { exact: true })).toBeVisible()
})

test('сцену можно повернуть перетягиванием и вернуть к исходному виду', async ({ page }) => {
  await page.goto('/configurator')
  const model = page.getByRole('region', { name: 'Трёхмерная модель шкафа' })
  const front = model.getByRole('button', { name: 'Спереди' })
  const angle = model.getByRole('slider', { name: 'Поворот' })
  await front.click()
  await expect(angle).toHaveValue('0')
  await model.getByRole('button', { name: 'Приблизить' }).click()
  const canvas = model.locator('canvas')
  const box = await canvas.boundingBox()
  if (!box) throw new Error('Canvas unavailable')
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 75, y, { steps: 6 })
  await page.mouse.up()
  await expect(angle).not.toHaveValue('0')
  await model.getByRole('button', { name: 'Сбросить вид' }).click()
  await expect(angle).toHaveValue('-28')
})

test('каталог фильтрует мебель, эскиз и цена меняются в карточке', async ({ page }) => {
  await page.goto('/')
  const catalog = page.getByRole('region', { name: 'Мебель для дома' })
  await catalog.getByRole('button', { name: 'Мягкая мебель' }).click()
  await expect(catalog.getByRole('link')).toHaveCount(1)
  await catalog.getByRole('link', { name: /Диван/ }).click()
  await expect(page).toHaveURL(/\/furniture\/sofa$/)
  const price = page.getByLabel('Стоимость изделия')
  const original = await price.innerText()
  await page.getByRole('button', { name: '2400 мм' }).click()
  await page.getByRole('radio', { name: 'Олива' }).check()
  await expect(page.getByText('2400 × 850 × 930 мм · Олива')).toBeVisible()
  await expect(price).not.toHaveText(original)
})

test('количество полок меняет цену и сохраняется', async ({ page }) => {
  await page.goto('/configurator')
  const shelves = page.getByLabel('Количество полок')
  const price = page.getByLabel('Итоговая стоимость')
  const original = await price.innerText()
  await shelves.fill('6')
  await shelves.press('Enter')
  await expect(price).not.toHaveText(original)
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await page.reload()
  await expect(shelves).toHaveValue('6')
})

test('все пять изделий открывают 3D и пересчитывают цену по своей настройке', async ({ page }) => {
  for (const [id, label, choice] of [
    ['cabinet', 'Ящики', '3'], ['dresser', 'Ящики', '4'], ['sofa', 'Подушки', '3'],
    ['table', 'Столешница', 'Овальная'], ['shelving', 'Полки', '7'],
  ]) {
    await page.goto('/furniture/' + id)
    await page.getByRole('button', { name: 'Открыть в 3D' }).click()
    const scene = page.getByRole('region', { name: '3D-модель изделия' })
    await expect(scene.locator('canvas')).toBeVisible()
    await scene.getByRole('button', { name: 'Сбоку' }).click()
    await expect(scene.getByRole('slider')).toHaveValue('90')
    const cost = page.getByLabel('Стоимость изделия')
    const original = await cost.innerText()
    await page.getByRole('group', { name: label }).getByRole('button', { name: choice, exact: true }).click()
    await expect(cost).not.toHaveText(original)
  }
})

test('угловой диван и игровой стол меняют комплектацию', async ({ page }) => {
  await page.goto('/furniture/sofa')
  const cost = page.getByLabel('Стоимость изделия')
  const straight = await cost.innerText()
  await page.getByRole('button', { name: 'Угол слева' }).click()
  await expect(page.getByText('1800 × 850 × 1550 мм', { exact: false })).toBeVisible()
  await expect(cost).not.toHaveText(straight)
  await page.getByRole('button', { name: 'Угол справа' }).click()
  await expect(page.getByRole('button', { name: 'Угол справа' })).toHaveAttribute('aria-pressed', 'true')

  await page.goto('/furniture/table')
  const rectangular = await cost.innerText()
  await page.getByRole('button', { name: 'Игровая с вырезом' }).click()
  await expect(page.getByText('Игровая столешница', { exact: false })).toBeVisible()
  await expect(cost).not.toHaveText(rectangular)
  await page.getByRole('button', { name: 'Открыть в 3D' }).click()
  const scene = page.getByRole('region', { name: '3D-модель изделия' })
  await scene.getByRole('button', { name: 'Приблизить' }).click()
  await scene.getByRole('button', { name: 'Сбросить вид' }).click()
  await expect(scene.getByRole('slider')).toHaveValue('-28')
})

test('при примерке перегородки не меняют исходный шкаф', async ({ page }) => {
  await page.goto('/configurator?mode=niche')
  await page.getByRole('button', { name: /Разделить широкие/ }).click()
  await page.getByRole('button', { name: 'Схема', exact: true }).click()
  const divider = page.getByRole('slider').first()
  await expect(divider).toHaveAttribute('aria-disabled', 'true')
  await divider.press('ArrowRight')
  await expect(divider).toHaveAttribute('aria-valuenow', '700')
  await expect(page.getByRole('button', { name: 'Применить вариант' })).toBeVisible()
  await page.getByRole('button', { name: 'Отменить предпросмотр' }).click()
  await expect(divider).toHaveAttribute('aria-valuenow', '700')
})

test('ссылка на нишу открывает параметры на мобильной ширине', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/configurator?mode=niche')
  await expect(page.getByLabel('Ширина ниши, мм')).toBeVisible()
})

test('сохранённый угловой диван восстанавливается после перезагрузки', async ({ page }) => {
  await page.goto('/furniture/sofa')
  await page.getByRole('button', { name: 'Угол справа' }).click()
  await page.getByRole('radio', { name: 'Олива' }).check()
  await page.getByRole('button', { name: 'Сохранить вариант' }).click()
  await expect(page.getByText('Вариант сохранён в этом браузере.', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Угол справа' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('radio', { name: 'Олива' })).toBeChecked()
})

test('геометрия зеркалит угол дивана и вырезает передний край стола', () => {
  const left = chaiseCenter(1.8, .93, 1.55, 'left')
  const right = chaiseCenter(1.8, .93, 1.55, 'right')
  expect(left.x).toBeLessThan(0)
  expect(right.x).toBe(-left.x)
  expect(right.z).toBe(left.z)
  expect(left.extension).toBeCloseTo(.62)
  const contour = gamingTabletopShape(1.2, .8).getPoints(32)
  expect(contour.some(point => Math.abs(point.x) < .001 && Math.abs(point.y - .28) < .001)).toBe(true)
  expect(Math.max(...contour.map(point => point.y))).toBeCloseTo(.4)
  expect(optionSurcharge({ kind: 'table', tabletop: 'gaming' }, 0)).toBe(1300)
})

test('варианты копируются и сравниваются после перезагрузки', async ({ page }) => {
  await page.goto('/furniture/table')
  await page.getByLabel('Название варианта').fill('Стол для кухни')
  await page.getByRole('button', { name: 'Сохранить вариант', exact: true }).click()
  await page.getByRole('button', { name: 'Игровая с вырезом' }).click()
  await page.getByLabel('Название варианта').fill('Рабочее место')
  await page.getByRole('button', { name: 'Сохранить как копию' }).click()
  await page.reload()
  await page.getByLabel('Сравнить с сохранённым').selectOption({ label: 'Стол для кухни' })
  const comparison = page.getByRole('region', { name: 'Сравнение вариантов мебели' })
  await expect(comparison.getByText('Стол для кухни', { exact: true })).toBeVisible()
  await expect(comparison.getByText('Столешница: Игровая с вырезом')).toBeVisible()
  await page.getByLabel('Открыть вариант').selectOption({ label: 'Стол для кухни' })
  await expect(page.getByRole('button', { name: 'Прямоугольная' })).toHaveAttribute('aria-pressed', 'true')
})

test('на телефоне фото загружается первым, настройки открываются касанием', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  try {
    await page.goto('/furniture/sofa')
    await expect(page.getByRole('img', { name: /базовый вариант/ })).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
    await page.getByRole('button', { name: 'Настроить', exact: true }).tap()
    await page.getByRole('button', { name: 'Угол слева' }).tap()
    await page.getByRole('button', { name: 'Закрыть настройки' }).tap()
    await expect(page.getByText('1800 × 850 × 1550 мм', { exact: false })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    await page.getByRole('button', { name: 'Открыть в 3D' }).tap()
    await expect(page.locator('canvas')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  } finally { await page.context().close() }
})

test('карточка работает с повреждённым сохранением и без WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('furniture-showroom.catalog.v1.table', '{bad')
    const getContext = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type === 'webgl2') return null
        return Reflect.apply(getContext, this, [type, ...args])
      },
    })
  })
  await page.goto('/furniture/table')
  await expect(page.getByRole('button', { name: '1200 мм' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Открыть в 3D' }).click()
  await expect(page.getByText(/нужен WebGL/)).toBeVisible()
  await page.getByText('Эскиз с размером', { exact: true }).click()
  await expect(page.getByRole('img', { name: 'Обеденный стол, вид спереди' })).toBeVisible()
})

test('ящики выдвигаются и показывают требуемое место', async ({ page }) => {
  await page.goto('/furniture/dresser')
  await page.getByRole('button', { name: 'Открыть в 3D' }).click()
  await page.getByRole('button', { name: 'Выдвинуть ящики' }).click()
  await expect(page.getByText(/259 мм/)).toBeVisible()
  await page.getByRole('button', { name: 'Закрыть ящики' }).click()
  await expect(page.getByText(/259 мм/)).toHaveCount(0)
})
