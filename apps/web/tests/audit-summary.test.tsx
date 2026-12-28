import { setupI18n } from '@lingui/core'
import { describe, expect, it } from 'vitest'

import { auditModuleName, formatAuditSummary } from '../app/lib/admin-catalog'
import type { AdminAuditEntry } from '../app/lib/admin-p4'

const i18n = setupI18n({ locale: 'zh-CN', messages: { 'zh-CN': {} } })

const entry = (action: string, detail: Record<string, unknown>): AdminAuditEntry => ({
	id: '1',
	actorId: null,
	action,
	targetType: 'plugin',
	targetId: 'guestbook',
	detail,
	createdAt: '2026-12-27T00:00:00.000Z',
})

describe('module audit entries', () => {
	it('summarize an install without checksums or unasked confirmations', () => {
		const install = entry('plugin.install', {
			version: '0.1.2',
			previousVersion: null,
			source: 'npm:@pluxum/plugin-guestbook',
			integrity: 'sha512-abc',
			reviewId: 'rev_1',
			reviewDigest: 'abc',
			overrideCooldown: true,
			acknowledgeDestructiveSql: false,
			acknowledgeOriginChange: false,
		})

		expect(auditModuleName(install, i18n)).toBe('guestbook')
		expect(formatAuditSummary(install, i18n, 'UTC')).toHaveLength(2)
		expect(formatAuditSummary(install, i18n, 'UTC')[0]).toBe('v0.1.2')
	})

	it('show both versions of an upgrade', () => {
		const upgrade = entry('plugin.upgrade', { version: '0.2.0', previousVersion: '0.1.2' })

		expect(formatAuditSummary(upgrade, i18n, 'UTC')).toEqual(['v0.1.2 → v0.2.0'])
	})
})
