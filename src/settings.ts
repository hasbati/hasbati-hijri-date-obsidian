import { App, PluginSettingTab, Setting, SettingDefinitionItem } from "obsidian";
import type HasbatiHijriPlugin from "./main";
import type { ConvertFormat, ConvertMode, Digits, FormatId } from "./core/hijri";
import type { UiLanguage } from "./i18n";

export type WeekStart = 6 | 0 | 1;

export interface HijriSettings {
	language: UiLanguage;
	digits: Digits;
	defaultFormat: FormatId;
	dayOffset: number;
	showStatusBar: boolean;
	ramadanCountdown: boolean;
	triggers: string;
	propertyName: string;
	convertFormat: ConvertFormat;
	convertMode: ConvertMode;
	weekStart: WeekStart;
}

export const DEFAULT_SETTINGS: HijriSettings = {
	language: "auto",
	digits: "latin",
	defaultFormat: "hijriFull",
	dayOffset: 0,
	showStatusBar: true,
	ramadanCountdown: true,
	triggers: "@hijri, @هجري",
	propertyName: "hijri",
	convertFormat: "numericWithText",
	convertMode: "replace",
	weekStart: 6,
};

const LANGUAGE_OPTIONS = { auto: "Same as Obsidian", en: "English", ar: "العربية" };
const DIGIT_OPTIONS = { latin: "1 رمضان 1448", arabic: "١ رمضان ١٤٤٨" };
const FORMAT_OPTIONS = {
	hijriFull: "الاثنين، 1 رمضان 1448 هـ",
	hijriLong: "1 رمضان 1448 هـ",
	hijriNumeric: "1448-09-01",
	hijriSlash: "01/09/1448 هـ",
	hijriWithGregorian: "Hijri next to Gregorian",
	hijriEnglish: "Monday, 1 Ramadan 1448 AH",
};
const CONVERT_OPTIONS = {
	numericWithText: "1448-09-01 (الاثنين، 1 رمضان 1448 هـ)",
	numeric: "1448-09-01",
	text: "الاثنين، 1 رمضان 1448 هـ",
};
const WEEK_OPTIONS = { "6": "Saturday", "0": "Sunday", "1": "Monday" };

const TEXT = {
	language: ["Interface language", "Language of menus and messages. Dates are always written in Arabic, except for the English format."],
	digits: ["Digits", ""],
	defaultFormat: ["Default format", "Used by the insert command and shown first in every list."],
	dayOffset: ["Moon-sighting offset", "Shift today's Hijri date to match local sighting. Conversions are not affected."],
	triggers: ["Inline triggers", "Type one of these in a note to pick a date format. Separate them with commas."],
	propertyName: ["Property name", "Property that the add-to-properties command writes, in the format 1448-09-01."],
	convertFormat: ["Conversion output", ""],
	keepOriginal: ["Keep the original date", "Write the result after the original, as in 2027-02-08 = 1448-09-01."],
	showStatusBar: ["Show in status bar", "Desktop only."],
	ramadanCountdown: ["Ramadan countdown", "Show the days left until Ramadan in the status bar tooltip."],
	weekStart: ["First day of the week", "For calendar blocks."],
} as const;

export class HijriSettingTab extends PluginSettingTab {
	private readonly plugin: HasbatiHijriPlugin;

	constructor(app: App, plugin: HasbatiHijriPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{ name: TEXT.language[0], desc: TEXT.language[1], control: { type: "dropdown", key: "language", options: LANGUAGE_OPTIONS } },
			{ name: TEXT.digits[0], control: { type: "dropdown", key: "digits", options: DIGIT_OPTIONS } },
			{ name: TEXT.defaultFormat[0], desc: TEXT.defaultFormat[1], control: { type: "dropdown", key: "defaultFormat", options: FORMAT_OPTIONS } },
			{ name: TEXT.dayOffset[0], desc: TEXT.dayOffset[1], control: { type: "slider", key: "dayOffset", min: -2, max: 2, step: 1 } },
			{
				type: "group",
				heading: "Writing",
				items: [
					{ name: TEXT.triggers[0], desc: TEXT.triggers[1], control: { type: "text", key: "triggers" } },
					{ name: TEXT.propertyName[0], desc: TEXT.propertyName[1], control: { type: "text", key: "propertyName" } },
					{ name: TEXT.convertFormat[0], control: { type: "dropdown", key: "convertFormat", options: CONVERT_OPTIONS } },
					{ name: TEXT.keepOriginal[0], desc: TEXT.keepOriginal[1], control: { type: "toggle", key: "keepOriginal" } },
				],
			},
			{
				type: "group",
				heading: "Display",
				items: [
					{ name: TEXT.showStatusBar[0], desc: TEXT.showStatusBar[1], control: { type: "toggle", key: "showStatusBar" } },
					{ name: TEXT.ramadanCountdown[0], desc: TEXT.ramadanCountdown[1], control: { type: "toggle", key: "ramadanCountdown" } },
					{ name: TEXT.weekStart[0], desc: TEXT.weekStart[1], control: { type: "dropdown", key: "weekStart", options: WEEK_OPTIONS } },
				],
			},
		];
	}

	getControlValue(key: string): unknown {
		const s = this.plugin.settings;
		if (key === "keepOriginal") return s.convertMode === "append";
		if (key === "weekStart") return String(s.weekStart);
		return (s as unknown as Record<string, unknown>)[key];
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		const s = this.plugin.settings;
		if (key === "keepOriginal") s.convertMode = value === true ? "append" : "replace";
		else if (key === "weekStart") s.weekStart = Number(value) as WeekStart;
		else if (key === "propertyName") s.propertyName = String(value).trim() || DEFAULT_SETTINGS.propertyName;
		else (s as unknown as Record<string, unknown>)[key] = value;
		await this.plugin.saveSettings();
	}

	display(): void {
		const { containerEl } = this;
		const s = this.plugin.settings;
		const save = async (): Promise<void> => {
			await this.plugin.saveSettings();
		};
		containerEl.empty();

		new Setting(containerEl)
			.setName(TEXT.language[0])
			.setDesc(TEXT.language[1])
			.addDropdown((d) =>
				d
					.addOptions(LANGUAGE_OPTIONS)
					.setValue(s.language)
					.onChange(async (v) => {
						s.language = v as UiLanguage;
						await save();
					}),
			);

		new Setting(containerEl)
			.setName(TEXT.digits[0])
			.addDropdown((d) =>
				d
					.addOptions(DIGIT_OPTIONS)
					.setValue(s.digits)
					.onChange(async (v) => {
						s.digits = v as Digits;
						await save();
					}),
			);

		new Setting(containerEl)
			.setName(TEXT.defaultFormat[0])
			.setDesc(TEXT.defaultFormat[1])
			.addDropdown((d) =>
				d
					.addOptions(FORMAT_OPTIONS)
					.setValue(s.defaultFormat)
					.onChange(async (v) => {
						s.defaultFormat = v as FormatId;
						await save();
					}),
			);

		new Setting(containerEl)
			.setName(TEXT.dayOffset[0])
			.setDesc(TEXT.dayOffset[1])
			.addSlider((sl) =>
				sl
					.setLimits(-2, 2, 1)
					.setValue(s.dayOffset)
					.onChange(async (v) => {
						s.dayOffset = v;
						await save();
					}),
			);

		new Setting(containerEl).setName("Writing").setHeading();

		new Setting(containerEl)
			.setName(TEXT.triggers[0])
			.setDesc(TEXT.triggers[1])
			.addText((txt) =>
				txt.setValue(s.triggers).onChange(async (v) => {
					s.triggers = v;
					await save();
				}),
			);

		new Setting(containerEl)
			.setName(TEXT.propertyName[0])
			.setDesc(TEXT.propertyName[1])
			.addText((txt) =>
				txt.setValue(s.propertyName).onChange(async (v) => {
					s.propertyName = v.trim() || DEFAULT_SETTINGS.propertyName;
					await save();
				}),
			);

		new Setting(containerEl)
			.setName(TEXT.convertFormat[0])
			.addDropdown((d) =>
				d
					.addOptions(CONVERT_OPTIONS)
					.setValue(s.convertFormat)
					.onChange(async (v) => {
						s.convertFormat = v as ConvertFormat;
						await save();
					}),
			);

		new Setting(containerEl)
			.setName(TEXT.keepOriginal[0])
			.setDesc(TEXT.keepOriginal[1])
			.addToggle((tg) =>
				tg.setValue(s.convertMode === "append").onChange(async (v) => {
					s.convertMode = v ? "append" : "replace";
					await save();
				}),
			);

		new Setting(containerEl).setName("Display").setHeading();

		new Setting(containerEl)
			.setName(TEXT.showStatusBar[0])
			.setDesc(TEXT.showStatusBar[1])
			.addToggle((tg) =>
				tg.setValue(s.showStatusBar).onChange(async (v) => {
					s.showStatusBar = v;
					await save();
				}),
			);

		new Setting(containerEl)
			.setName(TEXT.ramadanCountdown[0])
			.setDesc(TEXT.ramadanCountdown[1])
			.addToggle((tg) =>
				tg.setValue(s.ramadanCountdown).onChange(async (v) => {
					s.ramadanCountdown = v;
					await save();
				}),
			);

		new Setting(containerEl)
			.setName(TEXT.weekStart[0])
			.setDesc(TEXT.weekStart[1])
			.addDropdown((d) =>
				d
					.addOptions(WEEK_OPTIONS)
					.setValue(String(s.weekStart))
					.onChange(async (v) => {
						s.weekStart = Number(v) as WeekStart;
						await save();
					}),
			);
	}
}
