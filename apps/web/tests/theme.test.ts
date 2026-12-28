import type { ThemeDto } from '@pluxum/domain'
import { describe, expect, it } from 'vitest'
import { availableThemes, themeFromRequest, themeSheet } from '../app/lib/theme'

const EMBER: ThemeDto = {
	id: 'ember',
	label: 'Ember',
	dark: true,
	css: null,
	colours: {
		page: '#1a1412',
		sunken: '#130f0d',
		panel: '#241c19',
		control: '#2f2521',
		line: '#4a3a33',
		textFaint: '#9a887e',
		textWeak: '#c9b8ae',
		text: '#e3d6cd',
		textStrong: '#fbf3ee',
		accent: '#ff9457',
		danger: '#b94c57',
		dangerFg: '#ffffff',
		warning: '#ebcb8b',
		success: '#a3be8c',
		shadow: '#00000059',
		scrim: '#14171e99',
		logoDisc: '#2f2521',
	},
}

const request = (cookie?: string) => ({ headers: new Headers(cookie ? { cookie } : {}) })

describe('module themes', () => {
	it('are chosen like built-in ones while their module runs', () => {
		const themes = availableThemes([EMBER])
		expect(themeFromRequest(request('forum_theme=ember'), 'nord', themes)).toBe('ember')
		expect(themeFromRequest(request(), 'ember', themes)).toBe('ember')
		// With the module off, both the cookie and the site default are passed over.
		expect(themeFromRequest(request('forum_theme=ember'), 'sand')).toBe('sand')
		expect(themeFromRequest(request(), 'ember')).toBe('nord')
	})

	it('write every colour role for the page and for swatches', () => {
		const sheet = themeSheet([EMBER])
		expect(sheet).toContain(':root[data-theme=ember],[data-theme=ember]{')
		expect(sheet).toContain('--c-text-strong:#fbf3ee')
		expect(sheet).toContain('color-scheme:dark')
	})
})
