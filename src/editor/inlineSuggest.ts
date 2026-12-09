import { Editor, EditorPosition, EditorSuggest, EditorSuggestContext, EditorSuggestTriggerInfo } from "obsidian";
import type HasbatiHijriPlugin from "../main";
import { FormatOption, filterOptions, renderOption, todayOptions } from "../ui/formats";

export class HijriInlineSuggest extends EditorSuggest<FormatOption> {
	private readonly plugin: HasbatiHijriPlugin;

	constructor(plugin: HasbatiHijriPlugin) {
		super(plugin.app);
		this.plugin = plugin;
	}

	private triggers(): string[] {
		return this.plugin.settings.triggers
			.split(",")
			.map((s) => s.trim())
			.filter((s) => s.length > 0);
	}

	onTrigger(cursor: EditorPosition, editor: Editor): EditorSuggestTriggerInfo | null {
		const before = editor.getLine(cursor.line).slice(0, cursor.ch);
		for (const trigger of this.triggers()) {
			const index = before.lastIndexOf(trigger);
			if (index < 0) continue;
			const precededBySpace = index === 0 || /\s/.test(before.charAt(index - 1));
			const query = before.slice(index + trigger.length);
			if (precededBySpace && !/\s/.test(query)) {
				return { start: { line: cursor.line, ch: index }, end: cursor, query };
			}
		}
		return null;
	}

	getSuggestions(context: EditorSuggestContext): FormatOption[] {
		return filterOptions(todayOptions(this.plugin.settings), context.query);
	}

	renderSuggestion(option: FormatOption, el: HTMLElement): void {
		renderOption(option, el);
	}

	selectSuggestion(option: FormatOption): void {
		const context = this.context;
		if (!context) return;
		context.editor.replaceRange(option.text, context.start, context.end);
	}
}
