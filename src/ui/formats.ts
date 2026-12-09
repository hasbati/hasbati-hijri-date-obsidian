import { App, SuggestModal } from "obsidian";
import { FORMAT_IDS, FormatId, formatDate, todayUTC } from "../core/hijri";
import type { HijriSettings } from "../settings";
import { t } from "../i18n";

export interface FormatOption {
	id: FormatId;
	text: string;
	label: string;
}

export function todayOptions(settings: HijriSettings): FormatOption[] {
	const hijriDay = todayUTC(settings.dayOffset);
	const gregorianDay = todayUTC(0);
	const ordered = [settings.defaultFormat, ...FORMAT_IDS.filter((id) => id !== settings.defaultFormat)];
	return ordered.map((id) => ({
		id,
		text: formatDate(id, hijriDay, gregorianDay, settings.digits),
		label: t(id),
	}));
}

export function filterOptions(options: FormatOption[], query: string): FormatOption[] {
	const q = query.trim().toLowerCase();
	if (!q) return options;
	return options.filter((o) => o.text.toLowerCase().includes(q) || o.label.toLowerCase().includes(q) || o.id.toLowerCase().includes(q));
}

export function renderOption(option: FormatOption, el: HTMLElement): void {
	el.addClass("hasbati-hijri-option");
	el.createDiv({ cls: "hasbati-hijri-option-text", text: option.text });
	el.createDiv({ cls: "hasbati-hijri-option-label", text: option.label });
}

export class FormatPickerModal extends SuggestModal<FormatOption> {
	private readonly options: FormatOption[];
	private readonly onPick: (option: FormatOption) => void;

	constructor(app: App, settings: HijriSettings, onPick: (option: FormatOption) => void) {
		super(app);
		this.options = todayOptions(settings);
		this.onPick = onPick;
		this.setPlaceholder(t("pickerPlaceholder"));
	}

	getSuggestions(query: string): FormatOption[] {
		return filterOptions(this.options, query);
	}

	renderSuggestion(option: FormatOption, el: HTMLElement): void {
		renderOption(option, el);
	}

	onChooseSuggestion(option: FormatOption): void {
		this.onPick(option);
	}
}
