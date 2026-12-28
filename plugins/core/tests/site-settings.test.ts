import { siteLocales } from '@pluxum/domain'
import { createTestRuntime } from '@pluxum/runtime/testing'
import { describe, expect, it } from 'vitest'
import { registerCore } from './core'

const COLOURS = {
	page: '#101010',
	sunken: '#0a0a0a',
	panel: '#202020',
	control: '#2a2a2a',
	line: '#404040',
	textFaint: '#888888',
	textWeak: '#bbbbbb',
	text: '#dddddd',
	textStrong: '#ffffff',
	accent: '#ff8800',
}

async function startCore() {
	const harness = await createTestRuntime()
	const running = registerCore(harness)
	await harness.runtime.startAll()
	return { harness, core: running(), [Symbol.asyncDispose]: () => harness.close() }
}

describe('site languages', () => {
	it('publishes the open languages and keeps the default among them', async () => {
		await using env = await startCore()
		const { harness, core } = env
		expect(core.site()).toMatchObject({
			defaultLocale: 'zh-CN',
			locales: ['zh-CN', 'en', 'pt-PT'],
		})

		await harness.runtime.updateConfig('core', {
			site: { defaultLocale: 'pt-PT', languages: { 'zh-CN': false, 'pt-PT': false } },
		})
		const open = { defaultLocale: 'pt-PT', locales: ['en', 'pt-PT'] }
		expect(core.site()).toMatchObject(open)
		expect(core.site()).not.toHaveProperty('languages')
		expect(siteLocales()).toEqual(open)
	})
})

describe('module themes', () => {
	it('lists a theme with its stylesheet only while the contributor runs', async () => {
		await using env = await startCore()
		const { core } = env
		const stop = core.registerThemes({
			id: 'test-themes',
			themes: [
				{ id: 'ember', label: 'Ember', dark: true, colours: COLOURS, css: 'body { margin: 0 }' },
				{ id: 'plain', label: 'Plain', dark: false, colours: COLOURS },
			],
		})

		const [ember, plain] = core.themes()
		expect(ember).toMatchObject({
			id: 'ember',
			css: expect.stringMatching(/^\/api\/forum\/themes\/ember\/style\.css\?v=[0-9a-f]{16}$/),
			// Left-out roles come from the built-in theme of the same brightness.
			colours: { accent: '#ff8800', danger: '#b94c57', logoDisc: '#2a2a2a' },
		})
		expect(plain).toMatchObject({ css: null, colours: { logoDisc: '#ffffff' } })
		expect(core.themeCss('ember')).toBe('body { margin: 0 }')
		expect(core.themeCss('plain')).toBeNull()

		stop()
		expect(core.themes()).toEqual([])
		expect(core.themeCss('ember')).toBeNull()
	})

	it('refuses a taken ID and anything but a hex colour', async () => {
		await using env = await startCore()
		const { core } = env
		const register = (id: string, colours: Partial<typeof COLOURS> = {}) =>
			core.registerThemes({
				id: 'test-themes',
				themes: [{ id, label: 'X', dark: true, colours: { ...COLOURS, ...colours } }],
			})

		expect(() => register('nord')).toThrow(/already exists/)
		expect(() => register('Ember')).toThrow(/invalid theme ID/)
		expect(() => register('ember', { accent: 'red;}body{display:none' })).toThrow(/#rrggbb/)
		expect(core.themes()).toEqual([])
	})
})
