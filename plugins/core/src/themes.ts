import { createHash } from 'node:crypto'
import {
	pruneLocalizedStrings,
	sanitizeLocalizedStrings,
	THEME_ID_RE,
	THEME_IDS,
	type ThemeColours,
	type ThemeDto,
} from '@pluxum/domain'
import type { ThemeContribution, ThemeInput } from '@pluxum/sdk'
import { checkContributorText } from './footer.ts'
import { CONTRIBUTION_ID } from './policies.ts'

export const THEME_LABEL_MAX = 30
export const THEMES_MAX = 20
/** Longest stylesheet of one theme, in characters. */
export const THEME_CSS_MAX = 200_000

const REQUIRED = [
	'page',
	'sunken',
	'panel',
	'control',
	'line',
	'textFaint',
	'textWeak',
	'text',
	'textStrong',
	'accent',
] as const

/** Status colours and veils a theme may leave to the built-in dark (Nord) or light (Frost) ones. */
const DARK_DEFAULTS = {
	danger: '#b94c57',
	dangerFg: '#ffffff',
	warning: '#ebcb8b',
	success: '#a3be8c',
	shadow: '#00000059',
	scrim: '#14171e99',
}
const LIGHT_DEFAULTS = {
	danger: '#b8342f',
	dangerFg: '#ffffff',
	warning: '#805f11',
	success: '#2a783a',
	shadow: '#0f172a24',
	scrim: '#0f172a52',
}
const TRANSLUCENT: ReadonlySet<string> = new Set(['shadow', 'scrim'])

// Hex only: the values go into CSS unescaped and into mail, whose clients know little else.
const SOLID = /^#[0-9a-f]{6}$/i
const WITH_ALPHA = /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i

function coloursOf(theme: string, input: ThemeInput): ThemeColours {
	const given: Readonly<Record<string, unknown>> = input.colours ?? {}
	const fallbacks = input.dark ? DARK_DEFAULTS : LIGHT_DEFAULTS
	const colour = (role: string, fallback?: string): string => {
		const value = given[role] ?? fallback
		const pattern = TRANSLUCENT.has(role) ? WITH_ALPHA : SOLID
		if (typeof value !== 'string' || !pattern.test(value)) {
			const shape = TRANSLUCENT.has(role) ? '#rrggbb or #rrggbbaa' : '#rrggbb'
			throw new TypeError(
				`Theme "${theme}" needs ${shape} for "${role}", got ${JSON.stringify(value)}`,
			)
		}
		return value
	}
	const required = Object.fromEntries(REQUIRED.map((role) => [role, colour(role)]))
	const optional = Object.fromEntries(
		Object.entries(fallbacks).map(([role, fallback]) => [role, colour(role, fallback)]),
	)
	// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- every role was just filled
	const colours = { ...required, ...optional } as Omit<ThemeColours, 'logoDisc'>
	// The mark's circle: a quiet control tone on dark themes, the strong text tone on light ones.
	return {
		...colours,
		logoDisc: colour('logoDisc', input.dark ? colours.control : colours.textStrong),
	}
}

type Stored = Readonly<{ theme: ThemeDto; css: string | null }>

/** Themes of running plugins. Stopping a contributor withdraws its themes. */
export class ThemeRegistry {
	private readonly entries = new Map<string, readonly Stored[]>()

	register(contribution: ThemeContribution): () => void {
		const { id, themes } = contribution
		if (typeof id !== 'string' || !CONTRIBUTION_ID.test(id)) {
			throw new TypeError(`Invalid theme contributor ID: ${id}`)
		}
		if (!Array.isArray(themes) || themes.length === 0 || themes.length > THEMES_MAX) {
			throw new TypeError(`Theme contributor "${id}" must give 1 to ${THEMES_MAX} themes`)
		}
		if (this.entries.has(id)) throw new Error(`Themes of "${id}" are already registered`)
		const taken = new Set<string>([...THEME_IDS, ...this.list().map((theme) => theme.id)])
		const stored = themes.map((input: ThemeInput): Stored => {
			if (typeof input.id !== 'string' || !THEME_ID_RE.test(input.id)) {
				throw new TypeError(`Theme contributor "${id}" has an invalid theme ID: ${input.id}`)
			}
			if (taken.has(input.id)) throw new Error(`Theme "${input.id}" already exists`)
			taken.add(input.id)
			if (typeof input.dark !== 'boolean') {
				throw new TypeError(`Theme "${input.id}" must say whether it is dark`)
			}
			const css = input.css?.trim() ?? ''
			if (css.length > THEME_CSS_MAX) {
				throw new TypeError(`Theme "${input.id}" has more than ${THEME_CSS_MAX} characters of CSS`)
			}
			const labelI18n =
				input.labelI18n === undefined
					? undefined
					: pruneLocalizedStrings(
							sanitizeLocalizedStrings(input.labelI18n, THEME_LABEL_MAX) ?? undefined,
						)
			const version = createHash('sha256').update(css).digest('hex').slice(0, 16)
			return {
				css: css === '' ? null : css,
				theme: {
					id: input.id,
					label: checkContributorText('Theme', id, 'label', input.label, THEME_LABEL_MAX),
					...(labelI18n === undefined ? {} : { labelI18n }),
					dark: input.dark,
					colours: coloursOf(input.id, input),
					css: css === '' ? null : `/api/forum/themes/${input.id}/style.css?v=${version}`,
				},
			}
		})
		this.entries.set(id, stored)
		return () => {
			if (this.entries.get(id) === stored) this.entries.delete(id)
		}
	}

	/** Every contributed theme, in registration order. */
	list(): ThemeDto[] {
		return [...this.entries.values()].flatMap((themes) => themes.map(({ theme }) => theme))
	}

	/** A contributed theme's stylesheet, or null when it has none or there is no such theme. */
	css(themeId: string): string | null {
		for (const themes of this.entries.values()) {
			const found = themes.find(({ theme }) => theme.id === themeId)
			if (found !== undefined) return found.css
		}
		return null
	}
}
