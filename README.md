# Furniture Showroom

Пет-проект мебельного шоурума на React и TypeScript. Первый коммит содержит основу приложения. Следующий шаг — каталог и карточка товара.

## Локальный запуск

Нужны Node.js 22.12+ или 24+ и npm. На Windows в PowerShell можно использовать `npm.cmd`.

```sh
npm ci
npm run dev
```

Откройте адрес из терминала. В VS Code доступна задача **Furniture Showroom: dev** через **Tasks: Run Task**.

## Проверки

```sh
npm run lint
npm run build
npm run preview
```

`lint` проверяет код через Oxlint. `build` запускает TypeScript и собирает приложение в `dist`. `preview` позволяет открыть эту сборку локально.
