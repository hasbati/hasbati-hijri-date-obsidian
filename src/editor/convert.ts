import type { Editor, EditorChange, EditorPosition } from "obsidian";
import { convertedText, findDateAt, parseDate } from "../core/hijri";
import type { HijriSettings } from "../settings";

export interface ConvertOutcome {
	converted: number;
	error: "noDate" | "invalidGregorian" | "invalidHijri" | "range" | null;
}

function before(a: EditorPosition, b: EditorPosition): boolean {
	return a.line < b.line || (a.line === b.line && a.ch < b.ch);
}

export function dateRangeAt(editor: Editor, cursor: EditorPosition): { from: EditorPosition; to: EditorPosition } | null {
	const found = findDateAt(editor.getLine(cursor.line), cursor.ch);
	if (!found) return null;
	return { from: { line: cursor.line, ch: found.from }, to: { line: cursor.line, ch: found.to } };
}

export function canConvert(editor: Editor): boolean {
	const selected = editor.getSelection();
	if (selected) return parseDate(selected)?.ok === true;
	const range = dateRangeAt(editor, editor.getCursor());
	return range !== null && parseDate(editor.getRange(range.from, range.to))?.ok === true;
}

export function convertDates(editor: Editor, settings: HijriSettings): ConvertOutcome {
	const changes: EditorChange[] = [];
	const seen = new Set<string>();
	let error: ConvertOutcome["error"] = null;

	for (const selection of editor.listSelections()) {
		let from = selection.anchor;
		let to = selection.head;
		if (before(to, from)) [from, to] = [to, from];

		if (from.line === to.line && from.ch === to.ch) {
			const range = dateRangeAt(editor, from);
			if (!range) {
				error = "noDate";
				continue;
			}
			from = range.from;
			to = range.to;
		}

		const key = `${from.line}:${from.ch}-${to.line}:${to.ch}`;
		if (seen.has(key)) continue;
		seen.add(key);

		const original = editor.getRange(from, to);
		const parsed = parseDate(original);
		if (!parsed) {
			error = "noDate";
			continue;
		}
		if (!parsed.ok) {
			error = parsed.error;
			continue;
		}
		changes.push({ from, to, text: convertedText(parsed, original, settings.convertFormat, settings.convertMode, settings.digits) });
	}

	if (changes.length > 0) editor.transaction({ changes });
	return { converted: changes.length, error };
}
