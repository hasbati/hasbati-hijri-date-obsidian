export const HIJRI_MIN_YEAR = 1300;
export const HIJRI_MAX_YEAR = 1600;
export const GREGORIAN_MIN_YEAR = 1700;
export const GREGORIAN_MAX_YEAR = 2400;

const DAY_MS = 86400000;
const HIJRI_EPOCH_MS = Date.UTC(622, 6, 19);

export type Digits = "latin" | "arabic";
export type FormatId =
	| "hijriFull"
	| "hijriLong"
	| "hijriNumeric"
	| "hijriSlash"
	| "hijriWithGregorian"
	| "hijriEnglish";

export const FORMAT_IDS: FormatId[] = [
	"hijriFull",
	"hijriLong",
	"hijriNumeric",
	"hijriSlash",
	"hijriWithGregorian",
	"hijriEnglish",
];

export interface HijriParts {
	year: number;
	month: number;
	day: number;
}

export type ParseResult =
	| { ok: true; calendar: "gregorian" | "hijri"; date: Date }
	| { ok: false; error: "invalidGregorian" | "invalidHijri" | "range" };

const DIGIT = "[0-9٠-٩۰-۹]";
export const DATE_IN_TEXT = new RegExp(`${DIGIT}{1,4}[-/.]${DIGIT}{1,2}[-/.]${DIGIT}{1,4}`, "g");

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function formatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
	const key = locale + JSON.stringify(options);
	let f = formatterCache.get(key);
	if (!f) {
		f = new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options });
		formatterCache.set(key, f);
	}
	return f;
}

function arabicLocale(calendar: string, digits: Digits): string {
	return `ar-SA-u-ca-${calendar}-nu-${digits === "arabic" ? "arab" : "latn"}`;
}

export function todayUTC(offsetDays = 0, now = new Date()): Date {
	return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) + offsetDays * DAY_MS);
}

export function addDays(date: Date, days: number): Date {
	return new Date(date.getTime() + days * DAY_MS);
}

export function daysBetween(from: Date, to: Date): number {
	return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

export function hijriParts(date: Date): HijriParts {
	const parts = formatter("en-US-u-ca-islamic-umalqura-nu-latn", {
		year: "numeric",
		month: "numeric",
		day: "numeric",
	}).formatToParts(date);
	const get = (type: string): number => parseInt(parts.find((p) => p.type === type)?.value ?? "0", 10);
	return { year: get("year"), month: get("month"), day: get("day") };
}

function ordinal(y: number, m: number, d: number): number {
	return Math.floor((y - 1) * 354.36667 + (m - 1) * 29.530589) + d - 1;
}

function compare(a: HijriParts, b: HijriParts): number {
	return a.year - b.year || a.month - b.month || a.day - b.day;
}

const toGregorianCache = new Map<string, Date | null>();

export function hijriToGregorian(year: number, month: number, day: number): Date | null {
	if (![year, month, day].every(Number.isInteger)) return null;
	if (year < HIJRI_MIN_YEAR || year > HIJRI_MAX_YEAR || month < 1 || month > 12 || day < 1 || day > 30) return null;

	const key = `${year}-${month}-${day}`;
	const cached = toGregorianCache.get(key);
	if (cached !== undefined) return cached;

	const target = { year, month, day };
	const targetOrdinal = ordinal(year, month, day);
	let current = new Date(HIJRI_EPOCH_MS + targetOrdinal * DAY_MS);
	const visited = new Set<number>();
	let result: Date | null = null;

	for (let i = 0; i < 40; i++) {
		const p = hijriParts(current);
		const cmp = compare(target, p);
		if (cmp === 0) {
			result = current;
			break;
		}
		if (visited.has(current.getTime())) break;
		visited.add(current.getTime());
		let step = targetOrdinal - ordinal(p.year, p.month, p.day);
		if (step === 0 || Math.sign(step) !== Math.sign(cmp)) step = Math.sign(cmp);
		current = addDays(current, step);
	}

	toGregorianCache.set(key, result);
	return result;
}

export function monthLength(year: number, month: number): number {
	return hijriToGregorian(year, month, 30) ? 30 : 29;
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

export function toArabicDigits(s: string): string {
	return s.replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩".charAt(Number(d)));
}

export function normalizeDigits(s: string): string {
	return s
		.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
		.replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0));
}

function withDigits(s: string, digits: Digits): string {
	return digits === "arabic" ? toArabicDigits(s) : s;
}

export function hijriText(date: Date, digits: Digits, withWeekday: boolean): string {
	const options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
	if (withWeekday) options.weekday = "long";
	return formatter(arabicLocale("islamic-umalqura", digits), options).format(date);
}

export function gregorianText(date: Date, digits: Digits, withWeekday: boolean): string {
	const options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
	if (withWeekday) options.weekday = "long";
	return `${formatter(arabicLocale("gregory", digits), options).format(date)} م`;
}

export function hijriMonthName(month: number): string {
	const date = hijriToGregorian(1448, month, 1) ?? new Date();
	return formatter("ar-SA-u-ca-islamic-umalqura", { month: "long" }).format(date);
}

export function gregorianMonthName(date: Date): string {
	return formatter("ar-SA-u-ca-gregory", { month: "long" }).format(date);
}

export function weekdayNames(digits: Digits): string[] {
	const sunday = Date.UTC(2026, 11, 6);
	return Array.from({ length: 7 }, (_, i) =>
		formatter(arabicLocale("gregory", digits), { weekday: "short" }).format(new Date(sunday + i * DAY_MS)),
	);
}

export function hijriNumeric(date: Date): string {
	const p = hijriParts(date);
	return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

export function gregorianNumeric(date: Date): string {
	return date.toISOString().slice(0, 10);
}

export function formatDate(id: FormatId, hijriDay: Date, gregorianDay: Date, digits: Digits): string {
	switch (id) {
		case "hijriLong":
			return hijriText(hijriDay, digits, false);
		case "hijriNumeric":
			return hijriNumeric(hijriDay);
		case "hijriSlash": {
			const p = hijriParts(hijriDay);
			return withDigits(`${pad2(p.day)}/${pad2(p.month)}/${p.year} هـ`, digits);
		}
		case "hijriWithGregorian":
			return `${hijriText(hijriDay, digits, true)}، الموافق ${gregorianText(gregorianDay, digits, false)}`;
		case "hijriEnglish":
			return formatter("en-GB-u-ca-islamic-umalqura-nu-latn", {
				weekday: "long",
				day: "numeric",
				month: "long",
				year: "numeric",
			}).format(hijriDay);
		case "hijriFull":
		default:
			return hijriText(hijriDay, digits, true);
	}
}

export function parseDate(raw: string): ParseResult | null {
	const s = normalizeDigits(raw.trim())
		.replace(/^[([]|[)\]]$/g, "")
		.replace(/\s*(هـ|ه|م|AH|A\.H\.|CE|AD)\.?$/i, "")
		.trim();

	let y: number;
	let m: number;
	let d: number;
	let match = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
	if (match) {
		y = Number(match[1]);
		m = Number(match[2]);
		d = Number(match[3]);
	} else if ((match = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/))) {
		d = Number(match[1]);
		m = Number(match[2]);
		y = Number(match[3]);
	} else {
		return null;
	}

	if (y >= GREGORIAN_MIN_YEAR && y <= GREGORIAN_MAX_YEAR) {
		const date = new Date(Date.UTC(y, m - 1, d));
		if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
			return { ok: false, error: "invalidGregorian" };
		}
		return { ok: true, calendar: "gregorian", date };
	}
	if (y >= HIJRI_MIN_YEAR && y <= HIJRI_MAX_YEAR) {
		const date = hijriToGregorian(y, m, d);
		return date ? { ok: true, calendar: "hijri", date } : { ok: false, error: "invalidHijri" };
	}
	return { ok: false, error: "range" };
}

export function findDateAt(line: string, column: number): { from: number; to: number } | null {
	DATE_IN_TEXT.lastIndex = 0;
	let match: RegExpExecArray | null;
	while ((match = DATE_IN_TEXT.exec(line)) !== null) {
		const from = match.index;
		const to = from + match[0].length;
		if (column >= from && column <= to) return { from, to };
		if (from > column) break;
	}
	return null;
}

export type ConvertFormat = "numericWithText" | "numeric" | "text";
export type ConvertMode = "replace" | "append";

export function convertedText(
	parsed: Extract<ParseResult, { ok: true }>,
	original: string,
	format: ConvertFormat,
	mode: ConvertMode,
	digits: Digits,
): string {
	const toHijri = parsed.calendar === "gregorian";
	const numeric = toHijri ? hijriNumeric(parsed.date) : gregorianNumeric(parsed.date);
	const text = toHijri ? hijriText(parsed.date, digits, true) : gregorianText(parsed.date, digits, true);
	const result = format === "numeric" ? numeric : format === "text" ? text : `${numeric} (${text})`;
	return mode === "append" ? `${original.trim()} = ${result}` : result;
}

export function daysUntilRamadan(today: Date, dayOffset: number): { days: number; year: number; dayOfRamadan?: number } | null {
	const p = hijriParts(addDays(today, dayOffset));
	if (p.month === 9) return { days: 0, year: p.year, dayOfRamadan: p.day };
	const year = p.month < 9 ? p.year : p.year + 1;
	const start = hijriToGregorian(year, 9, 1);
	if (!start) return null;
	return { days: daysBetween(today, addDays(start, -dayOffset)), year };
}

export function siteUrl(page: "converter" | "hijriToGregorian" | "gregorianToHijri" | "age" | "difference", content: string): string {
	const paths = {
		converter: "/date-converter/",
		hijriToGregorian: "/hijri-gregorian-converter/",
		gregorianToHijri: "/gregorian-hijri-converter/",
		age: "/age-calculator/",
		difference: "/difference-between-two-date/",
	};
	return `https://hasbati.com${paths[page]}?utm_source=obsidian&utm_medium=plugin&utm_campaign=hijri_date&utm_content=${encodeURIComponent(content)}`;
}
