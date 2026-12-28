import { z } from 'zod'

const count = (title: string, fallback: number) =>
	z.number().int().min(1).max(1000).default(fallback).meta({ title })

/** Pluxum Accounts' settings. A saved change applies to the next request. */
export const ForumAccountsConfig = z.object({
	enabled: z
		.boolean()
		.default(true)
		.meta({
			title: '启用邮箱密码账号',
			description: '关闭前请确认外部登录和非本地管理员可用',
			'x-ui': { widget: 'switch', moduleSwitch: true },
		}),
	registration: z
		.enum(['open', 'closed'])
		.default('open')
		.meta({
			title: '注册',
			'x-ui': { control: 'select', enumLabels: { open: '开放', closed: '关闭' } },
		}),
	emailVerification: z
		.enum(['required', 'off'])
		.default('required')
		.meta({
			title: '邮箱验证',
			description: '发帖与互动前需验证邮箱；发信失败时不拦',
			'x-ui': { control: 'select', enumLabels: { required: '需要', off: '不需要' } },
		}),
	passwordMin: z.number().int().min(8).max(64).default(8).meta({ title: '密码最短长度' }),
	adminEmails: z
		.array(z.string().trim().min(1).max(254))
		.default([])
		.meta({
			title: '管理员邮箱',
			description: '邮箱验证后自动授予管理员角色（留空且无 OIDC 管理员时，首次注册引导成为管理员）',
			'x-ui': { itemLabel: '管理员邮箱', addLabel: '添加邮箱', sudo: true },
		}),
	resetMinutes: z
		.number()
		.int()
		.min(10)
		.max(24 * 60)
		.default(60)
		.meta({ title: '重设链接有效期（分钟）' }),
	limits: z
		.object({
			loginsPerEmail: count('登录尝试 / 同一 IP 对同一邮箱 / 15 分钟', 10),
			loginsPerAddress: count('登录尝试 / IP / 15 分钟', 60),
			signupsPerAddress: count('注册 / IP / 小时', 5),
			resetsPerEmail: count('重设邮件 / 邮箱 / 小时', 3),
			resetsPerAddress: count('重设邮件 / IP / 小时', 20),
		})
		.prefault({})
		.meta({ title: '登录与注册限频' }),
})

export type ForumAccountsConfig = z.infer<typeof ForumAccountsConfig>
