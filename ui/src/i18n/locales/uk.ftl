# Freally Teleprompt — Українська (Ukrainian).
#
# Translated from en.ftl: same keys, same order. `npm run i18n:lint` fails the
# build on any drift. Placeables and the literal " -- " token are app syntax and
# must survive translation untouched.

## App shell
app-name = Freally Teleprompt
toolbar-library = Сценарії
toolbar-import = Імпорт
toolbar-find = Пошук
toolbar-shortcuts = Гарячі клавіші
toolbar-projector = Відкрити проєктор
toolbar-settings = Налаштування
toolbar-about = Про програму
toolbar-bug-report = Повідомити про проблему
toolbar-updates = Перевірити оновлення

## Window controls (the app draws its own title bar)
window-minimize = Згорнути
window-maximize = Розгорнути
window-restore = Відновити
window-close = Закрити

## System tray
tray-show = Показати Freally Teleprompt
tray-quit = Вийти

## About
about-version = Версія { $version }
about-tagline = Локальний телесуфлер для авторів, доповідачів і виконавців. Один посимвольний рушій тримає попередній перегляд, проєктор і мережеву трансляцію на тому самому слові.
about-privacy = Жодного ШІ, облікових записів і телеметрії. Ваші сценарії лишаються на вашому пристрої.
about-copyright = © 2026 Mike Weaver. Вільне програмне забезпечення за ліцензією AGPL-3.0.
about-website = Сайт
about-source = Вихідний код
about-close = Закрити

## Transport
transport-play = Пуск
transport-pause = Пауза
transport-stop = Стоп
transport-restart = На початок
transport-rewind = Крок назад
transport-forward = Крок вперед
transport-slower = Повільніше
transport-faster = Швидше
transport-seek = Перемотування тексту

## Editor
editor-label = Сценарій
editor-dictate = Диктувати
editor-dictate-stop = Зупинити диктування
editor-dictate-hint = Натисніть запис, щоб почати диктування
editor-dictate-hint-stop = Натисніть стоп, щоб завершити диктування
editor-placeholder = Введіть або вставте свій сценарій. Використовуйте " -- " для паузи або " --2 ", щоб зупинитися на 2 секунди.
editor-caesura-hint = Введіть -- для паузи
editor-est-time = Час читання { $time }
editor-speed = Швидкість (символів за секунду)
editor-speed-bpm = Швидкість (BPM)
editor-bpm-mode = Режим BPM (спів)
editor-read-aloud = Читати вголос за допомогою синтезу мовлення ОС
editor-save-failed = Не вдалося зберегти: { $error }

## Script library
library-title = Сценарії
library-new = Створити
library-new-placeholder = Назва нового сценарію
library-empty = Сценаріїв ще немає. Введіть назву вище, щоб почати.
library-open = Відкрити
library-current = відкрито
library-rename = Перейменувати
library-save-name = Зберегти
library-delete = Видалити
library-delete-confirm = Видалити?
library-delete-yes = Так
library-delete-no = Ні
library-close = Закрити

## Projector
projector-title = Відкрити проєктор
projector-display = Дисплей
projector-windowed = Плаваюче вікно (цей екран)
projector-display-option = Дисплей { $n } — { $w }×{ $h }
projector-primary = (основний)
projector-fill = Заповнити весь екран
projector-mirror = Віддзеркалити горизонтально (для світлоподільного скла)
projector-mirror-hint = Вмикайте лише якщо текст читають крізь скло суфлера — воно перевертає зображення.
projector-open = Відкрити
projector-cancel = Скасувати
projector-exit-hint = Натисніть Esc для виходу
projector-window-title = Freally Teleprompt — проєктор

## Prompter surface
teleprompter-empty = Сценарій ще не завантажено. Відкрийте його у «Сценаріях» або почніть друкувати ліворуч.

## Settings
settings-title = Налаштування
settings-search-placeholder = Пошук налаштувань…
settings-search-none = Немає відповідних налаштувань.
settings-changed = Змінено після відкриття
settings-ok = Гаразд
settings-cat-general = Загальні
settings-cat-editor = Редактор
settings-cat-reading = Читання
settings-cat-appearance = Вигляд
settings-cat-projector = Проєктор
settings-cat-network = Мережа
settings-language = Мова
settings-language-auto = Як у системі
settings-theme = Тема
settings-theme-system = Як у системі
settings-theme-dark = Темна
settings-theme-light = Світла
settings-window-section = Вікно
settings-minimize-to-tray = Згортати в системний лоток
settings-minimize-to-tray-note = Кнопка «Згорнути» ховає вікно замість того, щоб надіслати його на панель задач. Клацніть піктограму в лотку, щоб повернути вікно. Піктограма існує лише поки вікно приховане — після відновлення вона зникає.
settings-autocomplete-section = Автодоповнення
settings-autocomplete = Пропонувати слова під час набору
settings-autocomplete-note = Запропонований текст показується приглушеним перед курсором. Натисніть Tab, щоб прийняти його, або Esc, щоб відхилити. Підказки беруться зі списків слів усередині програми — ніщо з написаного вами нікуди не надсилається.
settings-autocomplete-language = Мова підказок
settings-autocomplete-language-auto = Як мова програми
settings-lan-off-hint = Трансляцію вимкнено. Увімкніть її та натисніть «Застосувати», щоб отримати посилання та QR-код.
settings-section-reading = Читання
settings-speed = Швидкість читання — { $value } символів за секунду
settings-font-size = Розмір шрифту — { $value } px
settings-caesura = Типова пауза для " -- " — { $value } сек.
settings-countdown = Зворотний відлік перед стартом — { $value } сек.
settings-section-appearance = Вигляд
settings-font-family = Шрифт
settings-font-system = Системний
settings-font-sans = Без засічок
settings-font-serif = Із засічками
settings-font-mono = Моноширинний
settings-font-rounded = Заокруглений
settings-font-slab = Брускований
settings-font-weight = Насиченість
settings-text-color = Колір тексту
settings-line-height = Міжрядковий інтервал — { $value }
settings-margins = Бічні поля — { $value } %
settings-guide = Лінія читання — { $value } % згори
settings-section-projector = Проєктор
settings-mirror = Дзеркалити зображення проєктора (для світлоподільного скла)
settings-section-mirror = Трансляція в мою мережу
settings-lan-enabled = Транслювати сценарій на пристрої в моїй мережі
settings-lan-all-interfaces = Дозволити інші пристрої, а не лише цей комп'ютер
settings-lan-warning = Посилання містить одноразовий ключ і не шифрується — користуйтеся ним лише в мережі, якій довіряєте. Трансляція доступна тільки для перегляду, а ваш сценарій нікуди не завантажується.
settings-lan-port = Порт
settings-lan-open = Відкрити у браузері
settings-lan-open-hint = Відскануйте код або відкрийте це посилання на будь-якому пристрої в тій самій мережі.
settings-lan-failed = Не вдалося запустити трансляцію: { $error }
mirror-qr-aria = QR-код посилання на трансляцію
settings-cancel = Скасувати
settings-apply = Застосувати

## Onboarding tour (FT-50)
tour-step = { $n } з { $total }
tour-skip = Пропустити
tour-back = Назад
tour-next = Далі
tour-done = Почати писати
tour-welcome-title = Вітаємо у Freally Teleprompt
tour-welcome-body = Телесуфлер, який працює цілком на вашому власному комп'ютері. Без облікового запису, без хмари, без ШІ, без передплати. Це займе близько хвилини — натисніть «Пропустити» будь-коли, а повторити можна з налаштувань.
tour-write-title = Напишіть свій текст
tour-write-body = Друкуйте або вставляйте ліворуч. Відкрийте «Тексти», щоб мати кілька; усе зберігається під час роботи. Два дефіси позначають паузу, яку ви хочете витримати, а бліді підказки перед курсором дописують довгі слова за вас.
tour-read-title = Задайте свій темп
tour-read-body = Швидкість — це справжній темп читання, символи за секунду, або перемкніться на BPM, якщо читаєте реп чи співаєте під біт. Відтворення, пауза й перемотування — під редактором, або клацніть будь-яке слово в перегляді, щоб почати з нього. Підсвічене слово завжди стоїть на лінії читання.
tour-show-title = Покажіть тому, хто читає
tour-show-body = Проєктор виводить текст на другий екран, віддзеркалений для напівпрозорого скла, якщо ви читаєте крізь нього, або передає його на телефон у вашій власній мережі. Усе інше — шрифт, колір, поля, мова, тема — за шестірнею в заголовку вікна.
settings-tour-section = З чого почати
settings-tour-replay = Показати знайомство ще раз
settings-tour-replay-note = Запускає знайомство з чотирьох кроків: редактор, керування темпом і проєктор. Налаштування спершу закриються, щоб ви бачили, про що йдеться.

## First-run agreement
eula-title = Ліцензійна угода з кінцевим користувачем
eula-version = Версія { $version }
eula-intro = Будь ласка, прочитайте цю угоду. Її потрібно прийняти, перш ніж користуватися Freally Teleprompt.
eula-scroll-hint = Прокрутіть до кінця, щоб продовжити.
eula-thanks = Дякуємо за прочитання.
eula-agree = Я погоджуюсь
eula-decline = Відхилити й вийти

## Problem report
bug-title = Повідомити про проблему
bug-intro = Нічого не надсилається автоматично. Ви самі обираєте спосіб надсилання й можете спершу прочитати точний текст нижче.
bug-picture-ready = Зображення цього вікна є в буфері обміну. Коли задача або лист відкриються, натисніть Ctrl+V (Cmd+V на Mac) у тексті, щоб додати його.
bug-crash-attached = Минулого разу Freally Teleprompt завершив роботу несподівано. Подробиці додано нижче.
bug-what-happened = Що сталося?
bug-what-happened-placeholder = Що ви робили, коли виникла проблема?
bug-preview-label = Що саме буде надіслано
bug-open-github = Відкрити issue на GitHub
bug-compose-gmail = Створити в Gmail
bug-send-email = Надіслати електронною поштою
bug-copy = Копіювати звіт
bug-copied = Скопійовано
bug-dismiss-crash = Сховати повідомлення про збій
bug-close = Закрити

## Updates
updates-title = Доступне оновлення
updates-available = Доступна версія Freally Teleprompt { $version }. У вас { $current }.
updates-notes-label = Що нового
updates-yes = Так, оновити зараз
updates-no = Ні, не зараз
updates-installing = Завантаження та встановлення…
updates-none = У вас найновіша версія.
updates-error = Не вдалося перевірити оновлення.
updates-checking = Перевірка оновлень…

## Startup
startup-failed = Не вдалося запустити Freally Teleprompt.

## Voice control (FT-31)
settings-cat-voice = Голос
settings-dictation-enabled = Писати сценарій голосом
settings-dictation-note = Натисніть кнопку запису над сценарієм, і сказане буде записано в нього. Розпізнавання відбувається на цьому пристрої — без облікового запису, без мережі, і нічого зі сказаного не зберігається у файл. Мікрофон відкритий лише під час запису. Якщо сценарій транслюється на пристрої у вашій мережі, продиктовані слова потрапляють туди одразу після запису — так само, як усе, що ви набираєте.
settings-dictation-unavailable-model = Мовну модель не встановлено, тож диктування не працюватиме.
settings-dictation-unavailable-build = Диктування недоступне в цій збірці.

## Musical time (FT-N03 / FT-N04)
tempo-bar-beat = Такт { $bar } · { $beat }
tempo-count-in = Відлік { $count }

## Rehearsal and pace (FT-N01 / FT-N05)
editor-rehearse = Репетирувати та вимірювати моє читання
pace-behind = Відставання на { $time }
pace-ahead = Випередження на { $time }
rehearsal-title = Звіт про репетицію
rehearsal-empty = Поки нічого не виміряно. Увімкніть це, прогоніть сценарій повністю, потім вимкніть.
rehearsal-col-section = Фрагмент
rehearsal-col-planned = План
rehearsal-col-actual = Факт
rehearsal-col-delta = Різниця
rehearsal-unfinished = не завершено
rehearsal-suggest = Ви прочитали це приблизно на { $to } символах за секунду, а не на { $from }.
rehearsal-suggest-apply = Узяти цю швидкість
rehearsal-close = Закрити

## Timing, calibration and skipped words (FT-N02 / FT-M02)
settings-cat-timing = Хронометраж
settings-tempo-section = Темп
settings-metronome = Клацання в поточному темпі
settings-metronome-note = Тихе клацання на кожну долю, поки триває прокручування, з акцентом на першій долі такту. Зворотний відлік перед стартом стає вступним відліком. Звук створює сам застосунок — нічого не завантажується.
settings-beats-per-bar = Долей у такті
settings-calibration-section = Ваш власний темп
settings-chars-per-beat = { $value } символів на долю
settings-chars-per-beat-note = Темп перетворюється на швидкість читання через одне число: скільки символів ви проходите за долю. Відстукайте темп, у якому виступаєте, і його виміряють за вашою швидкістю читання, а не візьмуть навмання.
settings-tap-tempo = Відстукати
settings-tap-hint = Відстукайте три рази або більше
settings-tap-bpm = Відстукано: { $bpm } BPM
settings-tap-apply = Узяти цей темп
settings-tap-reset = Повернути типове
settings-skip-section = Слова, які ви не виконуєте
settings-skip-words = Пропущені слова
settings-skip-words-note = По одному в рядку. Рядок, що складається лише з такого слова — Приспів, Куплет 1, Брідж — не коштує жодного часу, тож текст лишається на тому такті, для якого написаний. Те саме слово всередині справжнього рядка пропускає лише себе. Вони лишаються на екрані приглушеними, і читання вголос їх ніколи не вимовляє.
settings-skip-words-placeholder = По одному слову в рядку

## Document import (FT-M01)
import-title = Імпорт документа
import-choose = Вибрати документ...
import-hint = Word, RTF, PDF, звичайний текст або Markdown.
import-filter = Документи
import-reading = Читання документа...
import-format-txt = звичайний текст
import-format-markdown = Markdown
import-format-docx = документ Word
import-format-rtf = RTF
import-format-pdf = PDF
import-summary = Прочитано ({ $format }): { $chars } символів у { $paragraphs } абзацах.
import-flattened = Напівжирний, курсив, шрифти й кольори зведено до простого тексту.
import-truncated = Документ виявився довшим, ніж дозволено для сценарію, і його обрізано.
import-nothing-dropped = Більше нічого не втрачено.
import-not-itemised = Вміст PDF неможливо перелічити - порівняйте текст з оригіналом.
import-drop-encoding = Файл збережено не в Unicode; його прочитано як західноєвропейський текст.
import-drop-images = Пропущено зображень: { $count }
import-drop-footnotes = Пропущено виносок: { $count }
import-drop-comments = Пропущено коментарів: { $count }
import-drop-headersFooters = Пропущено колонтитулів: { $count }
import-drop-linkTargets = Пропущено адрес посилань (текст залишився): { $count }
import-drop-objects = Пропущено вбудованих об'єктів: { $count }
import-preview = Текст для суфлера
import-name = Зберегти як
import-confirm = Імпортувати
import-cancel = Скасувати

## Find and replace (FT-M07)
find-title = Пошук і заміна
find-what = Знайти
find-with = Замінити на
find-case = Враховувати регістр
find-whole-word = Лише цілі слова
find-count = { $at } з { $total }
find-none = Збігів немає
find-replaced = Замінено: { $count }
find-previous = Назад
find-next = Далі
find-replace = Замінити
find-replace-all = Замінити все
find-close = Закрити

## Гарячі клавіші, педалі та глобальні сполучення (FT-M04 / FT-M13 / FT-M16)
shortcuts-title = Гарячі клавіші та педалі
shortcuts-intro = Натисніть призначення, щоб змінити його, а потім натисніть потрібну клавішу, кнопку пульта або педалі. Сполучення «У застосунку» працюють, поки Freally Teleprompt на передньому плані; «Будь-де» працюють незалежно від того, де ви працюєте.
shortcuts-search = Пошук команд і клавіш
shortcuts-command = Команда
shortcuts-in-app = У застосунку
shortcuts-global = Будь-де
shortcuts-window-only = Лише в застосунку
shortcuts-no-matches = Немає відповідних команд.
shortcuts-listening = Натисніть клавішу для «{ $command }» або Esc, щоб скасувати
shortcuts-listening-short = Натисніть клавішу…
shortcuts-rebind = Змінити призначення для «{ $command }»
shortcuts-clear = Очистити призначення для «{ $command }»
shortcuts-conflict = Також призначено: { $others }
shortcuts-not-registered = Цю клавішу використовує інша програма ({ $reason })
shortcuts-wayland = Wayland не дозволяє застосункам займати клавіші на рівні системи, тому призначення «Будь-де» у цьому сеансі можуть не працювати.
shortcuts-reset = Відновити типові
shortcuts-cancel = Скасувати
shortcuts-apply = Застосувати
cmd-play-pause = Відтворення / пауза
cmd-stop = Зупинити
cmd-top = На початок
cmd-faster = Швидше
cmd-slower = Повільніше
cmd-step-back = Крок назад
cmd-step-forward = Крок уперед
cmd-next-marker = Наступний розділ
cmd-prev-marker = Попередній розділ
cmd-find = Знайти й замінити

## Section markers (FT-M05)
marker-list = Перейти до розділу
marker-previous = Попередній розділ
marker-next = Наступний розділ
marker-none-yet = До першої позначки

## Script statistics (FT-M03)
stats-counts = Слів: { $words }, символів: { $chars }
stats-long-line = Рядок { $line } дуже довгий ({ $chars } символів)

# Settings ▸ Accessibility (2026-12-05)
settings-cat-accessibility = Доступність
settings-color-vision = Кольоровий зір
settings-color-vision-none = Стандартний
settings-color-vision-red-green = Червоно-зелений
settings-color-vision-blue-yellow = Синьо-жовтий
settings-color-vision-mono = Монохромний
settings-contrast = Контраст
settings-contrast-system = Як у системі
settings-contrast-normal = Звичайний
settings-contrast-high = Високий
settings-motion = Анімація
settings-motion-system = Як у системі
settings-motion-on = Зменшена
settings-motion-off = Повна
settings-text-size = Розмір тексту — { $value } %
settings-accessibility-hint = Кольори, що несуть значення, перефарбовуються для обраного режиму; кожне значення має також слово або знак.
