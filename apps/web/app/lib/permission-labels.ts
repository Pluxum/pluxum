import type { I18n, MessageDescriptor } from '@lingui/core'
import { msg } from '@lingui/core/macro'
import {
	pickLocalizedString,
	type AdminPermissionNodeDto,
	type AdminRolesDto,
} from '@pluxum/domain'

type PermissionGroupLike = Pick<AdminRolesDto['groups'][number], 'id' | 'label' | 'labelI18n'>
type PermissionNodeLike = Pick<
	AdminPermissionNodeDto,
	'node' | 'label' | 'labelI18n' | 'description' | 'descriptionI18n'
>

const GROUP_LABELS: Readonly<Record<string, MessageDescriptor>> = {
	'forum-core': msg`论坛核心`,
	'forum-bounty': msg`积分悬赏`,
	'forum-attachments': msg`附件`,
	'forum-collections': msg`收藏夹`,
	'forum-moderation': msg`审核`,
	'forum-rates': msg`写入限频`,
	'forum-trust': msg`信任等级`,
	'forum-messages': msg`私信`,
	'forum-follows': msg`关注`,
	'forum-schedule': msg`定时发布`,
	'forum-anonymous': msg`匿名树洞`,
	'forum-wiki': msg`Wiki 楼`,
	'forum-polls': msg`投票`,
	'forum-activitypub': msg`联邦社交`,
	'forum-agents': msg`Bot 与开发者`,
}

const NODE_LABELS: Readonly<
	Record<string, Readonly<{ label: MessageDescriptor; description?: MessageDescriptor }>>
> = {
	'category.view': { label: msg`查看版块` },
	'category.manage': { label: msg`管理版块` },
	'thread.create': { label: msg`发布主题` },
	'thread.edit.own': { label: msg`编辑自己的主题`, description: msg`主题锁定后不可` },
	'thread.edit.any': { label: msg`编辑任何主题` },
	'thread.delete.own': { label: msg`删除自己的主题`, description: msg`主题锁定后不可` },
	'thread.delete.any': { label: msg`删除任何主题` },
	'thread.moderate': {
		label: msg`管理主题`,
		description: msg`置顶、锁定、移动主题，并可在锁定的主题中回复`,
	},
	'post.create': { label: msg({ message: '回复', context: 'verb' }) },
	'post.edit.own': { label: msg`编辑自己的回复`, description: msg`主题锁定后不可` },
	'post.edit.any': { label: msg`编辑任何回复` },
	'post.delete.own': { label: msg`删除自己的回复`, description: msg`主题锁定后不可` },
	'post.delete.any': { label: msg`删除任何回复` },
	'post.react': { label: msg`回应帖子` },
	'user.edit.own': { label: msg`编辑自己的资料` },
	'user.edit.any': { label: msg`编辑任何人的资料` },
	'roles.manage': {
		label: msg`管理角色与权限`,
		description: msg`仅限权重低于自己的角色和账号，管理员不受限`,
	},
	'admin.access': {
		label: msg`进入管理后台`,
		description: msg`打开 /admin，查看用户列表并修改品牌图片`,
	},
	'bounty.manage': {
		label: msg`管理悬赏与积分`,
		description: msg`代发起人颁发悬赏，查看他人的积分明细`,
	},
	'attachments.upload': { label: msg`上传帖子附件` },
	'collections.create': { label: msg`创建收藏夹` },
	'moderation.reports': {
		label: msg`处理举报`,
	},
	'moderation.ban': {
		label: msg`封禁账号`,
		description: msg`仅限权重低于自己的账号`,
	},
	'rates.exempt': { label: msg`不受写入限频`, description: msg`仅在限频设置里开启「豁免」时生效` },
	'trust.manage': { label: msg`管理信任等级` },
	'trust.links': {
		label: msg`发送外部链接`,
		description: msg`TL1 起自动解锁`,
	},
	'messages.send': { label: msg`发送私信` },
	'messages.manage': { label: msg`管理群聊` },
	'messages.contact-anyone': {
		label: msg`私信任何人`,
		description: msg`不受对方「谁能私信我」设置的限制`,
	},
	'follows.create': { label: msg`关注用户和版块` },
	'schedule.manage': { label: msg`管理定时发布`, description: msg`取消他人排队中的定时内容` },
	'anonymous.reveal': {
		label: msg`查看匿名真身`,
	},
	'wiki.edit': { label: msg`编辑 Wiki 楼`, description: msg`在未锁定的 Wiki 主题中协作编辑主楼` },
	'wiki.manage': {
		label: msg`管理 Wiki 楼`,
		description: msg`将他人的主题主楼设为或取消 Wiki 协作模式`,
	},
	'polls.create': { label: msg`发起投票`, description: msg`在自己发布的主题或动态上附加投票` },
	'polls.vote': { label: msg`参与投票` },
	'activitypub.follow': { label: msg`跨站关注` },
	'agents.manage': { label: msg`管理 Bot 与令牌`, description: msg`创建或停用自己的 AI Bot 账号` },
}

export function permissionGroupLabel(i18n: I18n, group: PermissionGroupLike): string {
	const override = pickLocalizedString(group.labelI18n, i18n.locale, group.label)
	if (override !== undefined && override !== group.label) return override
	const descriptor = GROUP_LABELS[group.id]
	return descriptor ? i18n._(descriptor) : group.label
}

export function permissionNodeLabel(i18n: I18n, node: PermissionNodeLike): string {
	const override = pickLocalizedString(node.labelI18n, i18n.locale, node.label)
	if (override !== undefined && override !== node.label) return override
	const descriptor = NODE_LABELS[node.node]?.label
	return descriptor ? i18n._(descriptor) : node.label
}

export function permissionNodeDescription(i18n: I18n, node: PermissionNodeLike): string {
	const base = node.description ?? ''
	const override = pickLocalizedString(node.descriptionI18n, i18n.locale, base)
	if (override !== undefined && override !== base) return override
	const descriptor = NODE_LABELS[node.node]?.description
	return descriptor ? i18n._(descriptor) : base
}
