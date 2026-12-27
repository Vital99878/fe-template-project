# Как защитить master и development на GitHub

Эту настройку один раз выполняет владелец репозитория. После активации GitHub проверяет каждое обновление веток.
В [стратегии выпуска](releases.md) описано, какой способ слияния выбирать.

**Цель.** Изменения в обе ветки проходят через PR и проверку `Quality (lint/format/typecheck/test)`.
Прямой push, force push и удаление этих веток запрещены. Владелец может принять свой PR после CI
без одобрения второго человека. Рабочие и релизные ветки остаются доступными для обычного push и удаления.

## 1. Проверьте возможности репозитория

1. Откройте [Settings](https://github.com/Vital99878/fe-template-project/settings) → **General**.
   В разделе **Pull Requests** найдите **Allow merge commits** и **Allow squash merging**.
   Обе опции должны быть включены. Если GitHub показывает **Pull requests** отдельным пунктом
   слева, откройте его и найдите эти же опции.
2. **Allow rebase merging** на уровне репозитория можно оставить как есть. В правилах ниже метод
   **Rebase** будет выключен для обеих постоянных веток.
3. Оставьте **Automatically delete head branches** выключенным. По правилам проекта агент
   удаляет временную ветку только после успешной проверки итогового коммита.
4. Откройте [Settings → Rulesets](https://github.com/Vital99878/fe-template-project/settings/rules).
   В некоторых версиях меню путь называется **Settings → Rules → Rulesets**.
   Убедитесь, что другие активные правила не запрещают обычный merge в `development`.
   Набор со статусом **Disabled** не действует. Его можно оставить выключенным.
   Если уже есть активный набор с теми же целями, сначала проверьте его. Правила из разных наборов суммируются.

## 2. Создайте два набора правил

Сначала пройдите шаги 2–5 для `master`. Затем повторите их для `development`.
У веток разные допустимые способы слияния, поэтому для каждой нужен свой **Branch ruleset**.

| Поле                       | Первый набор      | Второй набор           |
| -------------------------- | ----------------- | ---------------------- |
| **Ruleset Name**           | `Protect master`  | `Protect development`  |
| **Enforcement status**     | **Active**        | **Active**             |
| **Branch naming pattern**  | `master`          | `development`          |
| **Allowed merge methods**  | Только **Squash** | **Squash** и **Merge** |
| **Required approvals**     | `0`               | `0`                    |
| **Require linear history** | Выключено         | Выключено              |

1. Нажмите **New ruleset → New branch ruleset**.
2. Заполните **Ruleset Name** по таблице. В **Enforcement status** смените **Disabled** на **Active**.
3. Оставьте **Bypass list** пустым. Так текущие правила применяются и к владельцу.
   Администратор по-прежнему может изменить сами правила в настройках.
4. В **Target branches** нажмите **Add target → Include by pattern**.
5. В **Branch naming pattern** введите точное имя ветки из таблицы, без `origin/`, `refs/heads/`
   и звёздочек. Нажмите **Add Inclusion pattern**.
6. Проверьте строку **Include: master** либо **Include: development**. В каждом наборе должна
   быть ровно одна цель. **Include all branches** помешает работе с временными ветками.

## 3. Ограничьте запись и выберите способ слияния

В **Branch rules** установите следующие значения в каждом наборе.

| Параметр                                  | Значение  | Что это даёт                                                                                |
| ----------------------------------------- | --------- | ------------------------------------------------------------------------------------------- |
| **Restrict deletions**                    | Включить  | Запрещает удалять целевую ветку                                                             |
| **Block force pushes**                    | Включить  | Запрещает принудительную перезапись истории                                                 |
| **Require a pull request before merging** | Включить  | Изменения должны пройти через PR                                                            |
| **Require status checks to pass**         | Включить  | Без успешной обязательной проверки слияние блокируется                                      |
| **Restrict creations**                    | Выключить | Не ограничивает создание веток дополнительно                                                |
| **Restrict updates**                      | Выключить | При пустом списке исключений может заблокировать и принятие PR                              |
| **Require linear history**                | Выключить | Позволяет выполнить обратное слияние в `development`. В `master` методы ограничены отдельно |

Раскройте **Show additional settings** у **Require a pull request before merging**, если настройки скрыты.

- В **Required approvals** выберите **0**. Сам PR остаётся обязательным. Это подходит для работы в одиночку.
- Оставьте **Require review from Code Owners** и **Require approval of the most recent reviewable push**
  выключенными. Не добавляйте обязательных рецензентов.
- В **Allowed merge methods** снимите **Rebase** у обоих наборов. Для `master` оставьте только
  **Squash**. Для `development` оставьте **Squash** и **Merge**.

GitHub применяет эти ограничения по целевой ветке. В `development` для обычного подэтапа
выбирайте **Squash and merge**. Для обратного PR из `master` выбирайте **Create a merge commit**.
Сам набор правил не определяет, какой из этих двух вариантов нужен для конкретного источника.

## 4. Сделайте CI обязательным

[Workflow CI](../.github/workflows/ci.yml) уже запускается при PR и push в обе ветки.
Теперь нужно указать GitHub, какого результата ждать перед слиянием.

1. В блоке **Require status checks to pass** раскройте дополнительные настройки.
2. В **Required status checks** нажмите **Add checks**.
3. Введите `Quality`. Дождитесь варианта **Quality (lint/format/typecheck/test)**
   с подписью **GitHub Actions**. Выберите его и закройте список.
4. Проверьте, что строка появилась под **Required status checks** и источником указан
   **GitHub Actions**. Если видите **No checks have been added**, выбор ещё не сохранён.
   Не выбирайте **Add manually: Quality** или **Any source** — это другая настройка.
5. Оставьте **Require branches to be up to date before merging** выключенным. Иначе GitHub
   может потребовать подтянуть незавершённую разработку в `master` перед обратным PR.
   Обязательный CI остаётся включён. Если целевая ветка успела измениться, проверьте актуальность
   результата перед слиянием. **Do not require status checks on creation** оставьте выключенным.

**Если проверка не находится.** GitHub предлагает проверки, успешно выполнявшиеся в репозитории
за последние семь дней. Откройте [Actions → CI](https://github.com/Vital99878/fe-template-project/actions/workflows/ci.yml),
нажмите **Run workflow**, выберите нужную ветку, снова нажмите **Run workflow**.
Дождитесь зелёного результата, вернитесь к правилам и повторите поиск.
Если имя задачи в YAML изменится, обновите обязательную проверку в обоих наборах.

## 5. Сохраните и проверьте

1. Нажмите **Create**. При редактировании существующего набора нажмите **Save changes**.
   Если появится **Confirm access**, подтвердите действие непосредственно на GitHub.
2. Вернитесь к списку. Проверьте **Active** и одну целевую ветку. Повторите шаги 2–5
   для второго набора.
3. На странице [действующих правил](https://github.com/Vital99878/fe-template-project/rules)
   выберите по очереди `master` и `development`. Убедитесь, что к каждой применяется
   соответствующий набор. На рабочую ветку эти два набора распространяться не должны.
4. При следующем обычном PR проверьте блок слияния. Должна отображаться обязательная
   проверка **Quality (lint/format/typecheck/test)**. У PR в `master` доступен только
   **Squash and merge**. У PR в `development` дополнительно доступен **Create a merge commit**.

### Необязательная проверка через GitHub CLI

Если установлен и авторизован `gh`, выполните в PowerShell. Команды только читают настройки.

```powershell
gh api repos/Vital99878/fe-template-project/rules/branches/master
gh api repos/Vital99878/fe-template-project/rules/branches/development
```

В каждом ответе найдите `deletion`, `non_fast_forward`, `pull_request`, `required_status_checks`.
Проверьте `required_approving_review_count` со значением `0`, имя обязательной проверки и
`allowed_merge_methods`. Для `master` ожидается `squash`, для `development` — `squash` и `merge`.
Пустой массив означает, что активные правила Rulesets не применяются к указанному имени.
Для проверки защиты не требуется пробовать удаление ветки или принудительную отправку изменений.

## Документация GitHub

- [Создание набора правил](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)
- [Ограничения веток и разрешённые способы слияния](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
- [Диагностика обязательных проверок](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)
- [Чтение активных правил через API](https://docs.github.com/en/rest/repos/rules#get-rules-for-a-branch)
