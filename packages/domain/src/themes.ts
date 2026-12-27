import type { LocalizedStrings } from './locales.ts'

/** A theme ID: lowercase words, safe in a cookie, a URL and a CSS selector. */
export const THEME_ID_RE = /^[a-z][a-z0-9-]{0,39}$/

/**
 * The colour roles a theme fills, named after the `--c-*` variables of the web app's app.css.
 * Components only ever use roles, so filling them restyles the whole forum.
 */
export type ThemeColours = Readonly<{
	page: string
	sunken: string
	panel: string
	control: string
	line: string
	textFaint: string
	textWeak: string
	text: string
	textStrong: string
	accent: string
	danger: string
	dangerFg: string
	warning: string
	success: string
	shadow: string
	scrim: string
	logoDisc: string
}>

/** A theme a running module adds to the four built-in ones. */
export type ThemeDto = Readonly<{
	id: string
	label: string
	labelI18n?: LocalizedStrings
	dark: boolean
	colours: ThemeColours
	/** URL of the theme's own stylesheet, loaded only while the theme is chosen. */
	css: string | null
}>
