import { describe, expect, it } from 'vitest';
import { Setting } from 'obsidian';
import { App } from 'obsidian-test-mocks/obsidian';
import {
	PRO_BRAT_CTA_TEXT,
	PRO_SPONSOR_CHECKOUT_URL,
	PRO_VALUE_ACTIVATE_NOTE,
	PRO_VALUE_COMPARE_CTA_TEXT,
	PRO_VALUE_CTA_TEXT,
	PRO_VALUE_HEADLINE,
} from '../src/license/github-obsidian';
import BasesTaskRowsPlugin from '../src/main';
import { BasesTaskRowsSettingTab } from '../src/settings';
import manifest from '../manifest.json';

function fakePro(active: boolean) {
	return {
		isPro: () => active,
		hasToken: () => active,
		isChecking: () => false,
		getState: () => ({ status: active ? 'pro' : 'signed-out', lastAttemptAt: 0 }),
		onChange: () => () => undefined,
	};
}

describe('ProValueCard CRO upgrade', () => {
	it('renders primary $29 lifetime CTA, 3 Pro features, compare link, BRAT link, and activation note when free and hides when Pro', () => {
		const app = App.createConfigured__({ files: { 'Plan.md': '- [ ] Pay rent' } });
		const plugin = new BasesTaskRowsPlugin(app as never, manifest as never);
		const tab = new BasesTaskRowsSettingTab(app as never, plugin);
		const row = tab.getSettingDefinitions().find((item) => 'name' in item && item.name === 'Pro catalog value');
		expect(row).toBeDefined();
		if (!row || !('render' in row) || !row.render || !('visible' in row) || !row.visible) {
			throw new Error('Missing Pro value card row');
		}
		expect(row.visible()).toBe(true);

		const setting = new Setting(document.createElement('div'));
		row.render(setting, {} as never);
		expect(setting.settingEl.textContent).toContain(PRO_VALUE_HEADLINE);

		const primary = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-cta-primary');
		expect(primary?.getAttribute('href')).toBe(PRO_SPONSOR_CHECKOUT_URL);
		expect(primary?.getAttribute('href')).toContain('tier_id=690565');
		expect(primary?.textContent).toBe(PRO_VALUE_CTA_TEXT);

		const compare = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-cta');
		expect(compare?.getAttribute('href')).toBe('https://notemods.com/pro/go?p=bases-task-rows&s=settings');
		expect(compare?.textContent).toBe(PRO_VALUE_COMPARE_CTA_TEXT);

		const brat = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-brat');
		expect(brat?.textContent).toBe(PRO_BRAT_CTA_TEXT);

		const features = setting.settingEl.querySelectorAll('ul.pf-pro-value-card-features li');
		expect(features.length).toBe(3);

		const activate = setting.settingEl.querySelector<HTMLParagraphElement>('p.pf-pro-value-card-activate');
		expect(activate?.textContent).toBe(PRO_VALUE_ACTIVATE_NOTE);

		plugin.pro = fakePro(true) as never;
		expect(row.visible()).toBe(false);
	});
});
