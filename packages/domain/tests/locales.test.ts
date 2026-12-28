import { afterEach, describe, expect, it } from 'vitest'
import {
	CORE_LOCALES,
	DEFAULT_LOCALE,
	isLocalizedMap,
	isLocalizedStrings,
	LOCALE_IDS,
	LOCALES,
	localeFallbackChain,
	localeFromHeaders,
	localeMeta,
	negotiateLocale,
	pickLocalizedFields,
	pickLocalizedString,
	pruneLocalizedMap,
	pruneLocalizedStrings,
	sanitizeLocalizedStrings,
	siteLocale,
	siteLocales,
	setSiteLocales,
} from '../src/locales.ts'

describe('locales registry and negotiation', () => {
	it('exposes consistent derived exports', () => {
		expect(LOCALE_IDS).toEqual(LOCALES.map((locale) => locale.id))
		expect(CORE_LOCALES).toContain('zh-CN')
		expect(CORE_LOCALES).toContain('en')
		expect(localeMeta('en').intlTag).toBe('en-US')
		expect(localeMeta('en').dateStyle).toBe('mdy')
		expect(localeMeta('unknown').id).toBe(DEFAULT_LOCALE)
	})

	it('honors q weights and exact/script/region matches in negotiateLocale', () => {
		expect(negotiateLocale('fr;q=0.9, en-GB;q=0.8, zh-CN;q=0.7')).toBe('en')
		expect(negotiateLocale('zh-CN;q=0.5, en;q=0.9')).toBe('en')
		expect(negotiateLocale('en;q=0, zh;q=0.8')).toBe('zh-CN')
		expect(negotiateLocale('fr-FR, de-DE;q=0.8')).toBeNull()
		expect(negotiateLocale('en-US,en;q=0.9')).toBe('en')
		expect(negotiateLocale('zh-SG')).toBe('zh-CN')
	})

	it('distinguishes zh-TW from zh-CN when both are supported', () => {
		const supported = ['zh-CN', 'zh-TW', 'en'] as const
		expect(negotiateLocale('zh-Hant,zh;q=0.8', supported)).toBe('zh-TW')
		expect(negotiateLocale('zh-HK;q=0.9,en;q=0.8', supported)).toBe('zh-TW')
		expect(negotiateLocale('zh-Hans,en;q=0.8', supported)).toBe('zh-CN')
		expect(negotiateLocale('zh-TW,zh-CN;q=0.5', supported)).toBe('zh-TW')
	})

	it('resolves cookie before Accept-Language in localeFromHeaders', () => {
		const fromCookie = new Headers({
			cookie: 'foo=1; forum_locale=en; bar=2',
			'accept-language': 'zh-CN,zh;q=0.9',
		})
		expect(localeFromHeaders(fromCookie)).toBe('en')

		const fromHeader = new Headers({
			cookie: 'forum_locale=invalid',
			'accept-language': 'en-GB,zh;q=0.5',
		})
		expect(localeFromHeaders(fromHeader)).toBe('en')

		expect(localeFromHeaders(new Headers())).toBe(DEFAULT_LOCALE)
	})

	it('builds deduplicated fallback chains', () => {
		expect(localeFallbackChain('zh-CN')).toEqual(['zh-CN', 'zh'])
		expect(localeFallbackChain('en')).toEqual(['en', 'zh-CN'])
		expect(localeFallbackChain('pt-PT')).toEqual(['pt-PT', 'pt', 'en', 'zh-CN'])
		expect(localeFallbackChain('ja-JP')).toEqual(['ja-JP', 'ja', 'en', 'zh-CN'])
	})
})

const headers = (values: Record<string, string>) => new Headers(values)

describe('site languages', () => {
	afterEach(() => setSiteLocales())

	it('offers only the open languages, and the default to everyone else', () => {
		setSiteLocales({ defaultLocale: 'pt-PT', locales: ['en'] })
		// The default stays open even when its switch is off.
		expect(siteLocales()).toEqual({ defaultLocale: 'pt-PT', locales: ['en', 'pt-PT'] })
		expect(localeFromHeaders(headers({ cookie: 'forum_locale=zh-CN' }))).toBe('pt-PT')
		expect(localeFromHeaders(headers({ 'accept-language': 'zh-CN' }))).toBe('pt-PT')
		expect(localeFromHeaders(headers({ 'accept-language': 'en-GB' }))).toBe('en')
		expect(localeFromHeaders(headers({ 'accept-language': 'pt-BR' }))).toBe('pt-PT')
		expect(siteLocale('zh-CN')).toBe('pt-PT')
		expect(siteLocale('en')).toBe('en')
	})

	it('reads an administrator text as written in the default language', () => {
		setSiteLocales({ defaultLocale: 'en' })
		const base = { name: 'General' }
		const i18n = { 'zh-CN': { name: '综合' } }
		expect(pickLocalizedFields(base, i18n, 'en')).toBe(base)
		expect(pickLocalizedFields(base, i18n, 'zh-CN')).toEqual({ name: '综合' })
		// A Portuguese reader gets the English base, not the Chinese translation.
		expect(pickLocalizedFields(base, i18n, 'pt-PT')).toBe(base)
		expect(pickLocalizedFields(base, { 'pt-PT': { name: 'Geral' } }, 'pt-PT')).toEqual({
			name: 'Geral',
		})
	})

	it('does not give an English reader Chinese in place of a Portuguese base', () => {
		setSiteLocales({ defaultLocale: 'pt-PT' })
		const base = { name: 'Geral' }
		expect(pickLocalizedFields(base, { 'zh-CN': { name: '综合' } }, 'en')).toBe(base)
	})
})

describe('content i18n primitives', () => {
	it('picks localized strings without leaking secondary overrides into default locale', () => {
		const labels = { en: 'General', ja: '総合' }
		expect(pickLocalizedString(labels, 'zh-CN', '综合')).toBe('综合')
		expect(pickLocalizedString(labels, 'en', '综合')).toBe('General')
		expect(pickLocalizedString(labels, 'ja', '综合')).toBe('総合')
		expect(pickLocalizedString(labels, 'fr', '综合')).toBe('General')
		expect(pickLocalizedString({ 'zh-CN': '主站', en: 'Main' }, 'zh-CN', '默认')).toBe('主站')
		expect(pickLocalizedString(labels, 'fr')).toBe('General')
	})

	it('projects localized fields while keeping default-locale base intact', () => {
		const base = { name: '综合讨论', description: '聊聊日常' }
		const i18n = {
			en: { name: 'General', description: 'Daily chat' },
			ja: { name: '雑談' },
		}
		expect(pickLocalizedFields(base, i18n, 'zh-CN')).toBe(base)
		expect(pickLocalizedFields(base, i18n, 'en')).toEqual({
			name: 'General',
			description: 'Daily chat',
		})
		// Missing Japanese description falls back to English, then base.
		expect(pickLocalizedFields(base, i18n, 'ja')).toEqual({
			name: '雑談',
			description: 'Daily chat',
		})
		expect(pickLocalizedFields(base, { en: { name: 'General' } }, 'ja')).toEqual({
			name: 'General',
			description: '聊聊日常',
		})
	})

	it('validates and prunes localized maps and strings', () => {
		expect(isLocalizedStrings({ en: 'Hello', 'zh-TW': '你好' })).toBe(true)
		expect(isLocalizedStrings({ bad_key: 'x' })).toBe(false)
		expect(isLocalizedMap({ en: { name: 'General' } })).toBe(true)
		expect(isLocalizedMap({ en: 'not-an-object' })).toBe(false)

		expect(sanitizeLocalizedStrings({ en: '  Hello  world  ', ja: '   ' }, 20)).toEqual({
			en: 'Hello world',
		})
		expect(sanitizeLocalizedStrings({ en: 'a'.repeat(21) }, 20)).toBeNull()
		expect(sanitizeLocalizedStrings({ invalid_key: 'ok' }, 20)).toBeNull()
		expect(sanitizeLocalizedStrings({ en: 'bad\u0000text' }, 20)).toBeNull()

		expect(pruneLocalizedStrings({ en: '   ' })).toBeUndefined()
		expect(pruneLocalizedStrings({ en: 'Hi ', ja: '' })).toEqual({ en: 'Hi' })
		expect(pruneLocalizedMap({ en: { name: ' ', description: '' } })).toBeUndefined()
		expect(pruneLocalizedMap({ en: { name: ' Notes ', description: '  ' } })).toEqual({
			en: { name: 'Notes' },
		})
	})
})
