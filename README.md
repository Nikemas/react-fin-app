# FinSight (Vite + React + Tailwind v4)

## Запуск локально

```bash
npm ci
npm run dev
```

## Сборка

```bash
npm run build
```

## Деплой на GitHub Pages

1. Создайте репозиторий на GitHub и запушьте проект.
2. Убедитесь, что ветка называется `main` (или поменяйте в `.github/workflows/deploy.yml`).
3. GitHub Actions соберёт проект и задеплоит в Pages автоматически на каждый push в `main`.
4. В Settings → Pages выберите Source: `GitHub Actions`.

Workflow `deploy.yml` собирает проект с корректным `base` (`/<repo-name>/`), кладёт SPA-фоллбек `404.html` и публикует `dist/` в Pages.
