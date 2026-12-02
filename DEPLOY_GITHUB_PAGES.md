# Публикация «Векторного маршрута»

## Подготовка репозитория

Создайте отдельный **public** GitHub repository для проекта (например, `vector-route`). При создании не добавляйте автоматически README, лицензию или `.gitignore`, если загружаете эту папку целиком.

## Загрузка

Загрузите все файлы и папки из этой папки непосредственно в корень репозитория. В корне должны находиться `index.html`, `app.js`, `data.js`, `styles.css`, а также папки `assets/`, `board/` и `.github/`.

Если используете GitHub Desktop:

1. Клонируйте пустой репозиторий.
2. Скопируйте содержимое этой папки в локальную папку репозитория.
3. Сделайте commit с сообщением `Publish Vector Route game`.
4. Нажмите **Push origin**.

## Включение GitHub Pages

В репозитории откройте **Settings → Pages → Build and deployment → Source** и выберите **GitHub Actions**. Этот параметр задаётся один раз.

Workflow `.github/workflows/deploy-pages.yml` автоматически соберёт и опубликует статические файлы при каждом push в `main`. Для ручного повторного запуска используйте **Actions → Deploy Vector Route to GitHub Pages → Run workflow**.

## Адрес сайта

Для репозитория `OWNER/REPOSITORY` ожидаемый адрес проекта GitHub Pages:

`https://OWNER.github.io/REPOSITORY/`

Проверяйте окончательный адрес в **Settings → Pages** после успешного запуска workflow.
