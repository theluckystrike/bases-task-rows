import { describe, expect, it } from 'vitest';
import { arrangeProgress, wholePercent } from '../src/progress';
import { addDays, arrangeRows, collectTasks, type ArrangeOptions, type TaskRow } from '../src/rows';
import { nextOccurrenceLine, nextRecurrenceDate, parseTaskLine } from '../src/task';
import { applyLineEdits } from '../src/write';

function row(path: string, line: number, raw: string): TaskRow {
	return { id: `${path}#${line}`, path, note: path.replace(/\.md$/, ''), line, raw, heading: '', info: parseTaskLine(raw)! };
}

const opts = (o: Partial<ArrangeOptions> = {}): ArrangeOptions => ({
	status: 'all',
	query: '',
	sort: 'file',
	descending: false,
	group: 'none',
	limit: Infinity,
	today: '2026-10-10',
	...o,
});

describe('defensive edge cases', () => {
	it('rejects zero or non-positive recurrence counts instead of returning the base date', () => {
		expect(nextRecurrenceDate('every 0 days', '2026-10-10')).toBeNull();
		expect(nextRecurrenceDate('every 0 weeks', '2026-10-10')).toBeNull();
		expect(nextRecurrenceDate('every 0 months', '2026-10-10')).toBeNull();
		expect(nextRecurrenceDate('every 0', '2026-10-10')).toBeNull();
	});

	it('falls back to base date when today is an invalid calendar date in when-done recurrence', () => {
		const next = nextOccurrenceLine('- [ ] Stretch 🔁 every 2 days when done 📅 2026-10-10', '2026-02-30', 'emoji');
		expect(next).toBe('- [ ] Stretch 🔁 every 2 days when done 📅 2026-10-12');
	});

	it('does not throw in addDays on invalid dates or non-finite day offsets', () => {
		expect(addDays('not-a-date', 7)).toBe('not-a-date');
		expect(addDays('2026-02-30', 1)).toBe('2026-02-30');
		expect(addDays('2026-10-10', Number.NaN)).toBe('2026-10-10');
		expect(addDays('2026-10-10', Number.POSITIVE_INFINITY)).toBe('2026-10-10');
	});

	it('deduplicates repeated cache line entries and skips invalid line numbers in collectTasks', () => {
		const rows = collectTasks(
			'Plan.md',
			'Plan',
			'- [ ] First\n- [ ] Second',
			[
				{ line: -1, task: ' ' },
				{ line: 0.5, task: ' ' },
				{ line: 0, task: ' ' },
				{ line: 0, task: ' ' },
				{ line: 1, task: ' ' },
			],
			[],
		);
		expect(rows.map((r) => r.id)).toEqual(['Plan.md#0', 'Plan.md#1']);
	});

	it('handles NaN and negative limits safely in arrangeRows and arrangeProgress', () => {
		const rows = [row('a.md', 0, '- [ ] One')];
		expect(arrangeRows(rows, opts({ limit: Number.NaN })).shown).toBe(0);
		expect(arrangeRows(rows, opts({ limit: -5 })).shown).toBe(0);
		const prog = [
			{
				path: 'a.md',
				note: 'a',
				progress: { open: 1, done: 0, cancelled: 0, total: 1, percent: 0, nextDue: null, overdue: 0 },
			},
		];
		expect(arrangeProgress(prog, { sort: 'note', descending: false, showEmpty: true, limit: Number.NaN }).rows).toEqual([]);
	});

	it('clamps out-of-range counts and guards NaN in wholePercent', () => {
		expect(wholePercent(Number.NaN, 5)).toBeNull();
		expect(wholePercent(2, Number.NaN)).toBeNull();
		expect(wholePercent(Number.POSITIVE_INFINITY, 5)).toBeNull();
		expect(wholePercent(-2, 5)).toBe(0);
		expect(wholePercent(10, 5)).toBe(100);
	});

	it('rejects edits with embedded carriage returns in applyLineEdits', () => {
		const res = applyLineEdits('- [ ] Task\r\n- [ ] Other\r\n', [
			{ line: 0, expected: '- [ ] Task\r', next: '- [x] Task\rInjected\r' },
		]);
		expect(res.applied).toEqual([]);
		expect(res.conflicts).toEqual([0]);
		expect(res.content).toBe('- [ ] Task\r\n- [ ] Other\r\n');
	});
});
