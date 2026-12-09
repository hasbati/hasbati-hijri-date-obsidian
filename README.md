# Hasbati Hijri Date

Keep the Islamic calendar inside your vault. Write the Umm al-Qura date into journal entries as you type, store it as a note property you can sort and query, turn Gregorian dates in your notes into Hijri ones, and drop a monthly Hijri calendar into any page.

<div dir="rtl">

## لمن هذه الإضافة؟

لكل من يكتب يومياته أو ملاحظاته في Obsidian ويتابع مواعيده بالهجري: مواعيد الصيام والمناسبات، وخطط رمضان، وقراءة الورد اليومي، وأي عمل مرتبط بالتقويم الهجري. اكتب ‎@هجري‎ في أي مكان من الملاحظة واختر الصيغة، أو اعرض شهرًا هجريًا كاملًا داخل الصفحة.

</div>

## Typing a date

Type `@hijri` or `@هجري` in a note and a list of today's date in six styles opens right where you are writing:

```
الأربعاء، 29 جمادى الآخرة 1448 هـ
29 جمادى الآخرة 1448 هـ
1448-06-29
29/06/1448 هـ
الأربعاء، 29 جمادى الآخرة 1448 هـ، الموافق 9 ديسمبر 2026 م
Wednesday, 29 Jumada II 1448 AH
```

Keep typing to filter the list, for example `@hijri en` for the English style. You can change or add triggers in the settings.

The same list is available from the command palette (**Insert Hijri date**), from the right-click menu in the editor, and from the date in the status bar on desktop.

## A Hijri calendar in your note

Add a code block named `hijri-calendar`:

````markdown
```hijri-calendar
```
````

It shows the current Hijri month as a grid. Each day carries its Gregorian date underneath, and today is highlighted. Use the arrows to move between months. To pin a block to one month, for example Ramadan 1448, write the month inside it:

````markdown
```hijri-calendar
1448-09
```
````

## Hijri dates as properties

Run **Add today's Hijri date to note properties** and the note gets a property like this:

```yaml
hijri: 1448-06-29
```

The value is always `year-month-day` with Latin digits, so it sorts correctly in Bases, Dataview and search. You can rename the property in the settings.

## Converting dates already in a note

Put the cursor on a date, or select it, and run **Convert date between Gregorian and Hijri**. The command works with several cursors at once and accepts:

- `2026-12-09`, `09/12/2026` and `2026.12.09`
- `1448-06-29` and `29/6/1448 هـ`
- Arabic-Indic (١٤٤٨) and Persian (۱۴۴۸) digits

Years from 1300 to 1600 are read as Hijri, and years from 1700 to 2400 as Gregorian. A date that does not exist, such as 30 February or the 30th of a 29-day Hijri month, is reported instead of being changed. Turn on **Keep the original date** to get `2026-12-09 = 1448-06-29` instead of a replacement.

## Status bar

On desktop, the status bar shows today's Hijri date. Hover over it to see the Gregorian date and the number of days left until Ramadan. Click it to insert the date into the open note.

## Settings

| Setting | What it changes |
|---|---|
| Interface language | Follow Obsidian, or force English or Arabic menus |
| Digits | 29 or ٢٩ in Arabic dates |
| Default format | The first style in every list, used by the one-step insert command |
| Moon-sighting offset | Moves today's date by up to two days, for regions that follow local sighting |
| Inline triggers | The words that open the date list while typing |
| Property name | The property written by the properties command |
| Conversion output | Number only, text only, or both |
| First day of the week | Saturday, Sunday or Monday in calendar blocks |

## How accurate is it?

Dates come from the Umm al-Qura tables that are built into Obsidian's JavaScript engine. Nothing is downloaded, and the plugin never connects to the internet. The test suite converts every day from 1300 to 1600 AH both ways.

Mobile works too. The only part missing there is the status bar, because Obsidian does not show one on phones.

## Installing by hand

Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/hasbati/hasbati-hijri-date-obsidian/releases/latest) into `.obsidian/plugins/hasbati-hijri-date/` inside your vault, then enable the plugin under **Settings → Community plugins**.

## Building

```bash
npm install
npm test
npm run lint
npm run build
```

To publish a version, raise `version` in `manifest.json` and `package.json`, add the same version to `versions.json`, and run the **Release** workflow from the Actions tab.

## More from Hasbati

The same calendar is available for [VS Code and Cursor](https://github.com/hasbati/hasbati-hijri-date) and [JetBrains IDEs](https://github.com/hasbati/hasbati-hijri-date-jetbrains). For quick lookups in a browser, try the [Hijri calendar converter](https://hasbati.com/date-converter/?utm_source=github&utm_medium=readme&utm_campaign=hijri_date_obsidian) or [count the days between two dates](https://hasbati.com/difference-between-two-date/?utm_source=github&utm_medium=readme&utm_campaign=hijri_date_obsidian) on Hasbati.com.

## License

[MIT](LICENSE)
