import type { ForumError } from '@pluxum/domain'
import type { AuthGuardAction, AuthGuardContribution, AuthGuardRejection } from '@pluxum/sdk'
import { EXTENSION_TIMEOUT_MS, TIMED_OUT, withTimeout } from './extensions.ts'
import { CONTRIBUTION_ID } from './policies.ts'

/** Tells whose bot an account is, so that what holds the owner back holds the bot back too. */
export type AccountOwnerContribution = Readonly<{
	id: string
	/** The owner's user ID, or null for an account nobody runs. Asked for every request: keep it in memory. */
	ownerOf: (userId: string) => string | null
}>

/** Decides whether an account may open a session at all (a banned one may not). */
export type SignInGuardContribution = Readonly<{
	id: string
	refuse: (userId: string) => ForumError | null | Promise<ForumError | null>
}>

export type SignOutReason = 'everywhere' | 'password' | 'ban' | 'removal'

/** Cleans up what outlives sessions (push subscriptions, access tokens) once all of them ended. */
export type SignOutContribution = Readonly<{
	id: string
	signedOut: (event: Readonly<{ userId: string; reason: SignOutReason }>) => void | Promise<void>
}>

export type AuthExtFields = Readonly<Record<string, Readonly<Record<string, string>>>>

export type AuthCheckInput = Readonly<{
	action: AuthGuardAction
	email: string
	displayName?: string
	clientAddress: string | null
	initialAdmin?: boolean
	ext: AuthExtFields
}>

export type AuthLoginVerifyInput = Readonly<{
	userId: string
	email: string
	clientAddress: string | null
	ext: AuthExtFields
}>

export type AuthCheckOutcome = Readonly<{
	rejection: AuthGuardRejection | null
	passedGuardIds: readonly string[]
}>

class Contributions<T extends Readonly<{ id: string }>> {
	private readonly entries = new Map<string, T>()

	constructor(private readonly what: string) {}

	register(contribution: T): () => void {
		const { id } = contribution
		if (!CONTRIBUTION_ID.test(id)) throw new TypeError(`Invalid ${this.what} ID: ${id}`)
		if (this.entries.has(id)) throw new Error(`${this.what} "${id}" is already registered`)
		this.entries.set(id, contribution)
		return () => {
			if (this.entries.get(id) === contribution) this.entries.delete(id)
		}
	}

	list(): T[] {
		return [...this.entries.values()]
	}
}

type OnFailure = (error: unknown, contributionId: string) => void

async function answered<T>(work: () => T | Promise<T>): Promise<T> {
	const outcome = await withTimeout(Promise.resolve().then(work), EXTENSION_TIMEOUT_MS)
	if (outcome === TIMED_OUT) throw new Error(`No answer within ${EXTENSION_TIMEOUT_MS} ms`)
	return outcome
}

const EMPTY_FIELDS: Readonly<Record<string, string>> = Object.freeze({})

export class AccountHooks {
	readonly owners = new Contributions<AccountOwnerContribution>('account owner source')
	readonly signIn = new Contributions<SignInGuardContribution>('sign-in guard')
	readonly signOut = new Contributions<SignOutContribution>('sign-out handler')
	readonly authGuards = new Contributions<AuthGuardContribution>('auth guard')

	ownerOf(userId: string): string | null {
		for (const { ownerOf } of this.owners.list()) {
			const owner = ownerOf(userId)
			if (owner !== null) return owner
		}
		return null
	}

	/** The first refusal, or null. A guard that fails is skipped: it must not lock everyone out. */
	async refusal(userId: string, onFailure: OnFailure): Promise<ForumError | null> {
		const verdicts = await Promise.all(
			this.signIn.list().map(async (guard) => {
				try {
					return await answered(() => guard.refuse(userId))
				} catch (error) {
					onFailure(error, guard.id)
					return null
				}
			}),
		)
		return verdicts.find((verdict) => verdict !== null) ?? null
	}

	async signedOut(userId: string, reason: SignOutReason, onFailure: OnFailure): Promise<void> {
		await Promise.all(
			this.signOut.list().map(async (handler) => {
				try {
					await answered(() => handler.signedOut({ userId, reason }))
				} catch (error) {
					onFailure(error, handler.id)
				}
			}),
		)
	}

	/** Runs `check` hooks sequentially before registration or password login. */
	async checkAuth(input: AuthCheckInput, onFailure: OnFailure): Promise<AuthCheckOutcome> {
		const passedGuardIds: string[] = []
		for (const guard of this.authGuards.list()) {
			if (!guard.check) continue
			const fields = input.ext[guard.id] ?? EMPTY_FIELDS
			try {
				// oxlint-disable-next-line no-await-in-loop -- guards run sequentially so later ones don't consume quotas/invites if an earlier guard rejects.
				const verdict = await answered(() =>
					guard.check?.({
						action: input.action,
						email: input.email,
						displayName: input.displayName,
						clientAddress: input.clientAddress,
						initialAdmin: input.initialAdmin,
						fields,
					}),
				)
				if (verdict !== undefined) {
					return { rejection: verdict, passedGuardIds }
				}
				passedGuardIds.push(guard.id)
			} catch (error) {
				onFailure(error, guard.id)
			}
		}
		return { rejection: null, passedGuardIds }
	}

	/** Runs `verifyLogin` hooks after password verification succeeds (e.g. TOTP 2FA). */
	async verifyLogin(
		input: AuthLoginVerifyInput,
		onFailure: OnFailure,
	): Promise<AuthGuardRejection | null> {
		for (const guard of this.authGuards.list()) {
			if (!guard.verifyLogin) continue
			const fields = input.ext[guard.id] ?? EMPTY_FIELDS
			try {
				// oxlint-disable-next-line no-await-in-loop -- sequential verification stops on first refusal.
				const verdict = await answered(() =>
					guard.verifyLogin?.({
						userId: input.userId,
						email: input.email,
						clientAddress: input.clientAddress,
						fields,
					}),
				)
				if (verdict !== undefined) return verdict
			} catch (error) {
				onFailure(error, guard.id)
			}
		}
		return null
	}

	/** Runs `afterRegister` hooks once a new local account has been committed. */
	async afterRegister(
		input: AuthCheckInput & Readonly<{ userId: string }>,
		onFailure: OnFailure,
	): Promise<void> {
		await Promise.all(
			this.authGuards.list().map(async (guard) => {
				if (!guard.afterRegister) return
				const fields = input.ext[guard.id] ?? EMPTY_FIELDS
				try {
					await answered(() =>
						guard.afterRegister?.({
							action: input.action,
							email: input.email,
							displayName: input.displayName,
							clientAddress: input.clientAddress,
							initialAdmin: input.initialAdmin,
							fields,
							userId: input.userId,
						}),
					)
				} catch (error) {
					onFailure(error, guard.id)
				}
			}),
		)
	}

	/** Runs `rollbackRegister` on guards that already passed `check` before registration failed. */
	async rollbackRegister(
		input: AuthCheckInput,
		guardIds: readonly string[],
		onFailure: OnFailure,
	): Promise<void> {
		if (guardIds.length === 0) return
		const allowed = new Set(guardIds)
		await Promise.all(
			this.authGuards
				.list()
				.filter((guard) => allowed.has(guard.id) && guard.rollbackRegister !== undefined)
				.map(async (guard) => {
					const fields = input.ext[guard.id] ?? EMPTY_FIELDS
					try {
						await answered(() =>
							guard.rollbackRegister?.({
								action: input.action,
								email: input.email,
								displayName: input.displayName,
								clientAddress: input.clientAddress,
								initialAdmin: input.initialAdmin,
								fields,
							}),
						)
					} catch (error) {
						onFailure(error, guard.id)
					}
				}),
		)
	}
}
