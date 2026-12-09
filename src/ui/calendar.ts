import { setIcon } from "obsidian";
import {
	addDays,
	gregorianMonthName,
	hijriMonthName,
	hijriParts,
	hijriToGregorian,
	monthLength,
	todayUTC,
	toArabicDigits,
	weekdayNames,
	HIJRI_MAX_YEAR,
	HIJRI_MIN_YEAR,
} from "../core/hijri";
import type { HijriSettings } from "../settings";
import { isArabic, t } from "../i18n";

interface MonthRef {
	year: number;
	month: number;
}

export function parseMonthSource(source: string): MonthRef | null | "invalid" {
	const text = source.trim();
	if (!text) return null;
	const match = text.match(/(\d{4})\s*[-/.]\s*(\d{1,2})/);
	if (!match) return "invalid";
	const year = Number(match[1]);
	const month = Number(match[2]);
	if (year < HIJRI_MIN_YEAR || year > HIJRI_MAX_YEAR || month < 1 || month > 12) return "invalid";
	return { year, month };
}

function shift(ref: MonthRef, delta: number): MonthRef {
	const index = ref.year * 12 + (ref.month - 1) + delta;
	return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

function inRange(ref: MonthRef): boolean {
	return ref.year >= HIJRI_MIN_YEAR && ref.year <= HIJRI_MAX_YEAR;
}

export function renderCalendar(source: string, el: HTMLElement, settings: HijriSettings): void {
	const parsed = parseMonthSource(source);
	const root = el.createDiv({ cls: "hasbati-hijri-calendar" });
	root.dir = isArabic() ? "rtl" : "ltr";

	if (parsed === "invalid") {
		root.createDiv({ cls: "hasbati-hijri-calendar-error", text: t("badMonth") });
		return;
	}

	const today = todayUTC(0);
	const todayHijri = hijriParts(addDays(today, settings.dayOffset));
	const current: MonthRef = { year: todayHijri.year, month: todayHijri.month };
	let shown: MonthRef = parsed ?? current;

	const digits = (n: number | string): string => (settings.digits === "arabic" ? toArabicDigits(String(n)) : String(n));

	const draw = (): void => {
		root.empty();
		const first = hijriToGregorian(shown.year, shown.month, 1);
		if (!first) return;
		const length = monthLength(shown.year, shown.month);
		const last = addDays(first, length - 1);

		const header = root.createDiv({ cls: "hasbati-hijri-calendar-header" });
		const prev = header.createEl("button", { cls: "clickable-icon", attr: { "aria-label": t("previousMonth") } });
		setIcon(prev, root.dir === "rtl" ? "chevron-right" : "chevron-left");

		const titles = header.createDiv({ cls: "hasbati-hijri-calendar-titles" });
		titles.createDiv({ cls: "hasbati-hijri-calendar-title", text: `${hijriMonthName(shown.month)} ${digits(shown.year)} هـ` });
		const g1 = gregorianMonthName(first);
		const g2 = gregorianMonthName(last);
		const gYear = last.getUTCFullYear();
		const gYearFirst = first.getUTCFullYear();
		const subtitle =
			g1 === g2 ? `${g1} ${digits(gYear)} م` : gYear === gYearFirst ? `${g1} و${g2} ${digits(gYear)} م` : `${g1} ${digits(gYearFirst)} و${g2} ${digits(gYear)} م`;
		titles.createDiv({ cls: "hasbati-hijri-calendar-subtitle", text: subtitle });

		const next = header.createEl("button", { cls: "clickable-icon", attr: { "aria-label": t("nextMonth") } });
		setIcon(next, root.dir === "rtl" ? "chevron-left" : "chevron-right");

		prev.disabled = !inRange(shift(shown, -1));
		next.disabled = !inRange(shift(shown, 1));
		prev.addEventListener("click", () => {
			shown = shift(shown, -1);
			draw();
		});
		next.addEventListener("click", () => {
			shown = shift(shown, 1);
			draw();
		});

		const grid = root.createDiv({ cls: "hasbati-hijri-calendar-grid" });
		const names = weekdayNames(settings.digits);
		for (let i = 0; i < 7; i++) {
			grid.createDiv({ cls: "hasbati-hijri-calendar-weekday", text: names[(settings.weekStart + i) % 7] ?? "" });
		}

		const leading = (first.getUTCDay() - settings.weekStart + 7) % 7;
		for (let i = 0; i < leading; i++) grid.createDiv({ cls: "hasbati-hijri-calendar-cell is-empty" });

		for (let d = 1; d <= length; d++) {
			const date = addDays(first, d - 1);
			const cell = grid.createDiv({ cls: "hasbati-hijri-calendar-cell" });
			const isToday = shown.year === todayHijri.year && shown.month === todayHijri.month && d === todayHijri.day;
			if (isToday) cell.addClass("is-today");
			cell.createDiv({ cls: "hasbati-hijri-calendar-day", text: digits(d) });
			const gDay = date.getUTCDate();
			const gLabel = d === 1 || gDay === 1 ? `${digits(gDay)} ${gregorianMonthName(date)}` : digits(gDay);
			cell.createDiv({ cls: "hasbati-hijri-calendar-gregorian", text: gLabel });
		}

		if (shown.year !== current.year || shown.month !== current.month) {
			const back = root.createEl("button", { cls: "hasbati-hijri-calendar-today", text: t("thisMonth") });
			back.addEventListener("click", () => {
				shown = current;
				draw();
			});
		}
	};

	draw();
}
