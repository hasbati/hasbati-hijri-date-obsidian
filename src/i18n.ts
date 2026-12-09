import { getLanguage } from "obsidian";

const en = {
	pickerPlaceholder: "Pick a format for today's Hijri date",
	copied: "On your clipboard: {0}",
	noEditor: "Open a note in edit mode first.",
	noDate: "No date found. Select a date such as 2026-12-08 or 1448-06-28.",
	invalidGregorian: "There is no such day in the Gregorian calendar.",
	invalidHijri: "The Umm al-Qura calendar has no such Hijri day.",
	range: "Supported years: Gregorian 1700 to 2400, Hijri 1300 to 1600.",
	converted: "Converted {0} date(s).",
	propertyAdded: "Added {0}: {1}",
	gregorian: "Gregorian",
	ramadanIn: "{0} until Ramadan {1}",
	ramadanNow: "Ramadan, day {0}",
	adjusted: "Adjusted by {0} day(s)",
	previousMonth: "Previous month",
	nextMonth: "Next month",
	thisMonth: "This month",
	badMonth: "Write the month as 1448-09, or leave the block empty for the current month.",
	menuConvert: "Switch this date to the other calendar",
	menuInsert: "Insert Hijri date",
	hijriFull: "Full, with weekday",
	hijriLong: "Day, month and year",
	hijriNumeric: "Numeric",
	hijriSlash: "Day/month/year",
	hijriWithGregorian: "Hijri next to Gregorian",
	hijriEnglish: "In English",
};

type Key = keyof typeof en;

const ar: Record<Key, string> = {
	pickerPlaceholder: "اختر صيغة تاريخ اليوم الهجري",
	copied: "نُسخ التاريخ: {0}",
	noEditor: "افتح ملاحظة في وضع التحرير أولًا.",
	noDate: "لا يوجد تاريخ. حدّد تاريخًا مثل 2026-12-08 أو 1448-06-28.",
	invalidGregorian: "لا يوجد يوم بهذا التاريخ في التقويم الميلادي.",
	invalidHijri: "تقويم أم القرى لا يحتوي على هذا اليوم الهجري.",
	range: "السنوات المدعومة: الميلادي من 1700 إلى 2400، والهجري من 1300 إلى 1600.",
	converted: "تم تحويل {0} تاريخ.",
	propertyAdded: "تمت إضافة {0}: {1}",
	gregorian: "الميلادي",
	ramadanIn: "رمضان {1} هـ بعد {0}",
	ramadanNow: "اليوم {0} من رمضان",
	adjusted: "معدّل بمقدار {0} يوم",
	previousMonth: "الشهر السابق",
	nextMonth: "الشهر التالي",
	thisMonth: "الشهر الحالي",
	badMonth: "اكتب الشهر هكذا 1448-09، أو اترك الكتلة فارغة لعرض الشهر الحالي.",
	menuConvert: "حوّل التاريخ بين الهجري والميلادي",
	menuInsert: "إدراج التاريخ الهجري",
	hijriFull: "كامل مع اسم اليوم",
	hijriLong: "اليوم والشهر والسنة",
	hijriNumeric: "أرقام",
	hijriSlash: "يوم/شهر/سنة",
	hijriWithGregorian: "مع التاريخ الميلادي",
	hijriEnglish: "بالإنجليزية",
};

export type UiLanguage = "auto" | "en" | "ar";

let current: UiLanguage = "auto";

export function setUiLanguage(language: UiLanguage): void {
	current = language;
}

export function isArabic(): boolean {
	if (current === "ar") return true;
	if (current === "en") return false;
	return getLanguage().toLowerCase().startsWith("ar");
}

export function t(key: Key, ...args: (string | number)[]): string {
	const template = (isArabic() ? ar : en)[key];
	return template.replace(/\{(\d+)\}/g, (_, i: string) => String(args[Number(i)] ?? ""));
}

export function pluralDays(n: number): string {
	if (!isArabic()) return n === 1 ? "1 day" : `${n} days`;
	if (n === 1) return "يوم واحد";
	if (n === 2) return "يومان";
	if (n >= 3 && n <= 10) return `${n} أيام`;
	return `${n} يومًا`;
}
