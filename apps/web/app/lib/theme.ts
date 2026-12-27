// The forum's colour themes. The built-in ones' colours live in app.css under
// `[data-theme='<id>']`; modules add more, which `/meta` carries with their colours.

import type { ThemeDto, ThemeId as DomainThemeId, ThemeColours } from '@pluxum/domain'
import { formatPreferenceCookie, readCookie } from './cookies'

export const THEMES = [
	// `page`: the page colour (app.css `--c-page`), which browsers paint their own bars in.
	{ id: 'nord', label: 'Nord', dark: true, page: '#2e3440' },
	{ id: 'dusk', label: 'Dusk', dark: true, page: '#0d0f13' },
	{ id: 'frost', label: 'Frost', dark: false, page: '#e7ecf2' },
	{ id: 'sand', label: 'Sand', dark: false, page: '#efe7d9' },
] as const

export type ThemeId = (typeof THEMES)[number]['id']
// The themes here and the built-in ones the domain names must be the same.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never
export const DEFAULT_THEME: [true] extends [Same<ThemeId, DomainThemeId>] ? ThemeId : never = 'nord'

/** A theme a visitor can choose, built in or a module's. */
export type ThemeChoice = Readonly<{
	id: string
	label: string
	labelI18n?: ThemeDto['labelI18n']
	dark: boolean
	page: string
	/** A module theme's own stylesheet, loaded while it is chosen. */
	css?: string | null
}>

/** The built-in themes, then the running modules'. */
export function availableThemes(added: readonly ThemeDto[] = []): readonly ThemeChoice[] {
	if (added.length === 0) return THEMES
	return [
		...THEMES,
		...added.map(({ id, label, labelI18n, dark, colours, css }) => ({
			id,
			label,
			...(labelI18n === undefined ? {} : { labelI18n }),
			dark,
			page: colours.page,
			css,
		})),
	]
}

const COLOUR_VARIABLES: Readonly<Record<keyof ThemeColours, string>> = {
	page: '--c-page',
	sunken: '--c-sunken',
	panel: '--c-panel',
	control: '--c-control',
	line: '--c-line',
	textFaint: '--c-text-faint',
	textWeak: '--c-text-weak',
	text: '--c-text',
	textStrong: '--c-text-strong',
	accent: '--c-accent',
	danger: '--c-danger',
	dangerFg: '--c-danger-fg',
	warning: '--c-warning',
	success: '--c-success',
	shadow: '--c-shadow',
	scrim: '--c-scrim',
	logoDisc: '--c-logo-disc',
}

/**
 * The colour blocks of the module themes, as app.css has them for the built-in ones: on <html>,
 * and on any element with `data-theme` so a swatch can preview one. The server checked every
 * value (hex colours, plain IDs).
 */
export function themeSheet(added: readonly ThemeDto[]): string {
	return added
		.map(({ id, dark, colours }) => {
			const variables = Object.entries(COLOUR_VARIABLES)
				// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the keys of COLOUR_VARIABLES
				.map(([role, variable]) => `${variable}:${colours[role as keyof ThemeColours]}`)
				.join(';')
			const scheme = dark ? 'dark' : 'light'
			return `:root[data-theme=${id}],[data-theme=${id}]{${variables}}:root[data-theme=${id}]{color-scheme:${scheme}}`
		})
		.join('')
}

/** Cookie that remembers the visitor's theme, so server-rendered pages come out right first time. */
export const THEME_COOKIE = 'forum_theme'

function find(id: string, themes: readonly ThemeChoice[]): ThemeChoice | undefined {
	return themes.find((theme) => theme.id === id)
}

/** The page colour of a theme, for the browser's `theme-color`. */
export function themePageColor(id: string, themes: readonly ThemeChoice[] = THEMES): string {
	return find(id, themes)?.page ?? THEMES[0].page
}

export function isDarkTheme(id: string, themes: readonly ThemeChoice[] = THEMES): boolean {
	return find(id, themes)?.dark ?? true
}

/**
 * The theme named by the request's cookie, or `fallback` (the site's default theme). A theme whose
 * module is off is passed over; the cookie stays for when it is back.
 */
export function themeFromRequest(
	request: Pick<Request, 'headers'>,
	fallback: string = DEFAULT_THEME,
	themes: readonly ThemeChoice[] = THEMES,
): string {
	const value = readCookie(request.headers.get('cookie'), THEME_COOKIE)
	if (value !== null && value !== undefined && find(value, themes)) return value
	return find(fallback, themes) ? fallback : DEFAULT_THEME
}

export function themeCookie(id: string): string {
	return formatPreferenceCookie(THEME_COOKIE, id)
}
