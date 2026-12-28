import { useLingui } from '@lingui/react/macro'
import { pickLocalizedString } from '@pluxum/domain'
import { NativeSelect } from '@pluxum/ui'

import { useThemes } from '../shell/theme-picker'

/** The default theme, picked among the built-in ones and the running modules'. */
export function ThemeField({
	fieldId,
	label,
	value,
	disabled,
	error,
	onChange,
}: Readonly<{
	fieldId: string
	label: string
	value: unknown
	disabled: boolean
	error: string | undefined
	onChange: (next: string) => void
}>) {
	const { t, i18n } = useLingui()
	const themes = useThemes()
	const current = typeof value === 'string' ? value : ''
	return (
		<div className="flex flex-col gap-1">
			<label htmlFor={fieldId} className="label">
				{label}
			</label>
			<NativeSelect
				id={fieldId}
				disabled={disabled}
				aria-invalid={error !== undefined}
				value={current}
				onChange={(event) => onChange(event.currentTarget.value)}
			>
				{themes.map((theme) => {
					const name = pickLocalizedString(theme.labelI18n, i18n.locale, theme.label) ?? theme.label
					const mode = theme.dark ? t`暗色` : t`亮色`
					return (
						<option key={theme.id} value={theme.id}>
							{t`${name}（${mode}）`}
						</option>
					)
				})}
				{/* A theme whose module is off stays chosen until another is picked. */}
				{current !== '' && !themes.some((theme) => theme.id === current) && (
					<option value={current}>{current}</option>
				)}
			</NativeSelect>
			{error && <p className="field-error text-danger">{error}</p>}
		</div>
	)
}
