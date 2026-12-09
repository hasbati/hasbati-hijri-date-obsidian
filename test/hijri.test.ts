import {
	addDays,
	convertedText,
	daysUntilRamadan,
	findDateAt,
	formatDate,
	hijriMonthName,
	hijriNumeric,
	hijriParts,
	hijriToGregorian,
	monthLength,
	parseDate,
	siteUrl,
	weekdayNames,
} from "../src/core/hijri.ts";

declare const process: { stdout: { write(text: string): void }; exitCode?: number };

function print(text: string): void {
	process.stdout.write(`${text}\n`);
}

const assert = {
	ok(value: unknown, message = "expected a truthy value"): asserts value {
		if (!value) throw new Error(message);
	},
	equal(actual: unknown, expected: unknown, message = ""): void {
		if (actual !== expected) throw new Error(`${message} expected ${String(expected)}, got ${String(actual)}`);
	},
	deepEqual(actual: unknown, expected: unknown): void {
		if (JSON.stringify(actual) !== JSON.stringify(expected)) {
			throw new Error(`expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
		}
	},
};

let passed = 0;
function test(name: string, fn: () => void): void {
	fn();
	passed++;
	print(`  ok  ${name}`);
}

const day = new Date(Date.UTC(2026, 11, 8));
const iso = (d: Date | null | undefined): string | undefined => d?.toISOString().slice(0, 10);

test("known date", () => {
	assert.equal(hijriNumeric(day), "1448-06-28");
	assert.equal(iso(hijriToGregorian(1448, 6, 28)), "2026-12-08");
});

test("every day from 1300 to 1600 AH round-trips", () => {
	const start = hijriToGregorian(1300, 1, 1);
	const end = hijriToGregorian(1600, 12, 29);
	assert.ok(start && end);
	let count = 0;
	for (let d = start; d <= end; d = addDays(d, 1)) {
		const p = hijriParts(d);
		assert.equal(hijriToGregorian(p.year, p.month, p.day)?.getTime(), d.getTime(), iso(d));
		count++;
	}
	print(`      ${count} days`);
});

test("month lengths are 29 or 30", () => {
	for (let y = 1300; y <= 1600; y++) {
		for (let m = 1; m <= 12; m++) assert.ok([29, 30].includes(monthLength(y, m)));
	}
});

test("formats", () => {
	assert.equal(formatDate("hijriFull", day, day, "latin"), "الثلاثاء، 28 جمادى الآخرة 1448 هـ");
	assert.equal(formatDate("hijriLong", day, day, "latin"), "28 جمادى الآخرة 1448 هـ");
	assert.equal(formatDate("hijriSlash", day, day, "arabic"), "٢٨/٠٦/١٤٤٨ هـ");
	assert.equal(formatDate("hijriWithGregorian", day, day, "latin"), "الثلاثاء، 28 جمادى الآخرة 1448 هـ، الموافق 8 ديسمبر 2026 م");
	assert.equal(formatDate("hijriEnglish", day, day, "latin"), "Tuesday, 28 Jumada II 1448 AH");
	assert.equal(hijriMonthName(9), "رمضان");
	assert.equal(weekdayNames("latin")[0], "الأحد");
});

test("parsing", () => {
	assert.equal(iso(parseDate("08/12/2026")?.ok ? (parseDate("08/12/2026") as { date: Date }).date : null), "2026-12-08");
	const h = parseDate("١٤٤٨-٠٦-٢٨ هـ");
	assert.ok(h?.ok && h.calendar === "hijri" && iso(h.date) === "2026-12-08");
	assert.deepEqual(parseDate("2026-02-30"), { ok: false, error: "invalidGregorian" });
	assert.deepEqual(parseDate("1448-13-01"), { ok: false, error: "invalidHijri" });
	assert.deepEqual(parseDate("1650-01-01"), { ok: false, error: "range" });
	assert.equal(parseDate("1.2.3"), null);
});

test("conversion text", () => {
	const g = parseDate("2026-12-08");
	assert.ok(g?.ok);
	assert.equal(convertedText(g, "2026-12-08", "numericWithText", "replace", "latin"), "1448-06-28 (الثلاثاء، 28 جمادى الآخرة 1448 هـ)");
	assert.equal(convertedText(g, "2026-12-08", "numeric", "append", "latin"), "2026-12-08 = 1448-06-28");
});

test("date at cursor", () => {
	assert.deepEqual(findDateAt("due 2026-12-08 today", 6), { from: 4, to: 14 });
	assert.equal(findDateAt("no date here", 3), null);
});

test("ramadan countdown", () => {
	assert.deepEqual(daysUntilRamadan(day, 0), { days: 62, year: 1448 });
	const inside = hijriToGregorian(1448, 9, 5);
	assert.ok(inside);
	assert.equal(daysUntilRamadan(inside, 0)?.dayOfRamadan, 5);
});

test("links", () => {
	assert.ok(siteUrl("gregorianToHijri", "menu").startsWith("https://hasbati.com/gregorian-hijri-converter/?utm_source=obsidian"));
});

print(`\n${passed} tests passed`);
