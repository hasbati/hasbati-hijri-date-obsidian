import { Editor, MarkdownView, Notice, Plugin, setTooltip } from "obsidian";
import { DEFAULT_SETTINGS, HijriSettings, HijriSettingTab } from "./settings";
import { setUiLanguage, t, pluralDays } from "./i18n";
import {
	addDays,
	daysUntilRamadan,
	formatDate,
	gregorianText,
	hijriNumeric,
	hijriText,
	siteUrl,
	todayUTC,
	toArabicDigits,
} from "./core/hijri";
import { FormatPickerModal } from "./ui/formats";
import { HijriInlineSuggest } from "./editor/inlineSuggest";
import { canConvert, convertDates } from "./editor/convert";
import { renderCalendar } from "./ui/calendar";

export default class HasbatiHijriPlugin extends Plugin {
	settings: HijriSettings = { ...DEFAULT_SETTINGS };
	private statusBarEl: HTMLElement | null = null;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.addSettingTab(new HijriSettingTab(this.app, this));
		this.registerEditorSuggest(new HijriInlineSuggest(this));
		this.registerMarkdownCodeBlockProcessor("hijri-calendar", (source, el) => {
			renderCalendar(source, el, this.settings);
		});

		this.addCommand({
			id: "insert-date",
			name: "Insert Hijri date",
			editorCallback: (editor: Editor) => this.pickAndInsert(editor),
		});

		this.addCommand({
			id: "insert-today",
			name: "Insert today's Hijri date in your preferred style",
			editorCallback: (editor: Editor) => {
				editor.replaceSelection(this.todayText());
			},
		});

		this.addCommand({
			id: "copy-today",
			name: "Copy today's Hijri date",
			callback: () => this.copyToday(),
		});

		this.addCommand({
			id: "convert-date",
			name: "Convert date between Gregorian and Hijri",
			editorCallback: (editor: Editor) => this.convert(editor),
		});

		this.addCommand({
			id: "add-property",
			name: "Add today's Hijri date to note properties",
			checkCallback: (checking: boolean) => {
				const file = this.app.workspace.getActiveViewOfType(MarkdownView)?.file;
				if (!file) return false;
				if (!checking) void this.addProperty();
				return true;
			},
		});

		this.addCommand({
			id: "open-converter",
			name: "Open the Hasbati date converter in the browser",
			callback: () => {
				window.open(siteUrl("converter", "command"));
			},
		});

		this.registerEvent(
			this.app.workspace.on("editor-menu", (menu, editor) => {
				menu.addItem((item) =>
					item
						.setTitle(t("menuInsert"))
						.setIcon("calendar-plus")
						.onClick(() => this.pickAndInsert(editor)),
				);
				if (canConvert(editor)) {
					menu.addItem((item) =>
						item
							.setTitle(t("menuConvert"))
							.setIcon("arrow-left-right")
							.onClick(() => this.convert(editor)),
					);
				}
			}),
		);

		this.setupStatusBar();
	}

	async loadSettings(): Promise<void> {
		const data = (await this.loadData()) as Partial<HijriSettings> | null;
		this.settings = { ...DEFAULT_SETTINGS, ...(data ?? {}) };
		setUiLanguage(this.settings.language);
	}

	async saveSettings(): Promise<void> {
		setUiLanguage(this.settings.language);
		await this.saveData(this.settings);
		this.refreshStatusBar();
	}

	private todayText(): string {
		return formatDate(this.settings.defaultFormat, todayUTC(this.settings.dayOffset), todayUTC(0), this.settings.digits);
	}

	private pickAndInsert(editor: Editor): void {
		new FormatPickerModal(this.app, this.settings, (option) => {
			editor.replaceSelection(option.text);
		}).open();
	}

	private async copyToday(): Promise<void> {
		const text = this.todayText();
		await navigator.clipboard.writeText(text);
		new Notice(t("copied", text));
	}

	private convert(editor: Editor): void {
		const outcome = convertDates(editor, this.settings);
		if (outcome.converted > 0) {
			if (outcome.error) new Notice(t("converted", outcome.converted));
		} else {
			new Notice(t(outcome.error ?? "noDate"));
		}
	}

	private async addProperty(): Promise<void> {
		const file = this.app.workspace.getActiveViewOfType(MarkdownView)?.file;
		if (!file) return;
		const name = this.settings.propertyName;
		const value = hijriNumeric(todayUTC(this.settings.dayOffset));
		await this.app.fileManager.processFrontMatter(file, (frontmatter: Record<string, unknown>) => {
			frontmatter[name] = value;
		});
		new Notice(t("propertyAdded", name, value));
	}

	private setupStatusBar(): void {
		this.statusBarEl = this.addStatusBarItem();
		this.statusBarEl.addClass("mod-clickable", "hasbati-hijri-status");
		this.registerDomEvent(this.statusBarEl, "click", () => {
			const editor = this.app.workspace.activeEditor?.editor;
			if (editor) this.pickAndInsert(editor);
			else void this.copyToday();
		});
		this.refreshStatusBar();
		this.registerInterval(window.setInterval(() => this.refreshStatusBar(), 60 * 1000));
	}

	private refreshStatusBar(): void {
		const el = this.statusBarEl;
		if (!el) return;
		el.toggleClass("hasbati-hijri-hidden", !this.settings.showStatusBar);
		const s = this.settings;
		const gregorian = todayUTC(0);
		const hijri = addDays(gregorian, s.dayOffset);
		el.setText(hijriText(hijri, s.digits, false));

		const lines = [hijriText(hijri, s.digits, true), `${t("gregorian")}: ${gregorianText(gregorian, s.digits, true)}`];
		if (s.dayOffset !== 0) lines.push(t("adjusted", s.dayOffset > 0 ? `+${s.dayOffset}` : s.dayOffset));
		if (s.ramadanCountdown) {
			const ramadan = daysUntilRamadan(gregorian, s.dayOffset);
			if (ramadan?.dayOfRamadan) {
				const day = s.digits === "arabic" ? toArabicDigits(String(ramadan.dayOfRamadan)) : ramadan.dayOfRamadan;
				lines.push(t("ramadanNow", day));
			} else if (ramadan && ramadan.days > 0) {
				lines.push(t("ramadanIn", pluralDays(ramadan.days), ramadan.year));
			}
		}
		setTooltip(el, lines.join("\n"), { placement: "top" });
	}
}
