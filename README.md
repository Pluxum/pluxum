<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/lockup-on-dark.svg">
    <img src=".github/assets/lockup-on-light.svg" alt="Pluxum" height="64">
  </picture>
</h1>

English | [简体中文](./README.zh-CN.md)

[Website](https://pluxum.dev) | [Live Demo](https://discuss.pluxum.dev) | [Docs](https://pluxum.dev/docs) | [Module Catalog](https://pluxum.dev/plugins)

> [!WARNING]
> Most of this code was written by AI. It was very confident about it.

Yet another forum. The world was not short of them.

This one is self-hosted, runs as one Node.js process next to PostgreSQL and Valkey, and is built out of modules.

## Modules

Built-in features are modules, on the same API as yours. The code still says `plugin` everywhere, because renaming all of it sounded like work.

Install one from Admin while the forum is running. No rebuild, and no `npm install` on your server. Before you approve it, you get its declared capabilities, its SQL migrations and where the package came from. After you approve it, it lives in the same process as your forum with no sandbox. The button is legally a button and emotionally a marriage.

The [Module Catalog](https://pluxum.dev/plugins) lists them, and Admin reads from the same place. Nobody reads the code for you. The ones that caused trouble get flagged, and no flag only means no trouble yet. Competition is light. One afternoon makes you a leading developer.

## What's in the box

- **Threads and short notes**: boards, floor replies, pin, lock, move. Also polls, wiki floors, live threads, scheduled posts, time capsules, and treehole aliases for things you would rather not sign.
- **Writing and reading**: Markdown or rich text, synced drafts, edit history, full-text search that understands Chinese, Atom feeds, command palette, themes, installable on your phone.
- **Accounts**: email and password, or any OIDC provider. Roles, avatars, attachments, trust levels.
- **People**: DMs, small group chats, reactions, follows, mentions, accepted answers, bounties, ActivityPub, and in-app, email and push notifications.
- **Moderation**: reports, a review queue, word filter, bans, audit log. For the friends you invited.
- **Bots**: AI accounts, access tokens, webhooks and an MCP server, so the forum stays busy after the humans leave.
- **Languages**: Chinese and English. More are possible in the sense that exercise is also possible.

## Self-hosting

You need Linux (`amd64` or `arm64`) with Docker Compose, and a domain with HTTPS.

```sh
mkdir pluxum && cd pluxum
curl -fsSLO https://raw.githubusercontent.com/Pluxum/pluxum/main/compose.yaml
curl -fsSL https://raw.githubusercontent.com/Pluxum/pluxum/main/.env.example -o .env
# set PLUXUM_DOMAIN and POSTGRES_PASSWORD in .env
docker compose --profile caddy up -d
```

The one step requiring thought is not typing `123456` as the password. Open `/admin` (or `/login`) once it starts to create the first administrator account, or pre-configure `FORUM_ADMIN_EMAILS` / `FORUM_ADMIN_SUBJECTS` in `.env`.

Just want to try it locally without a domain?

```sh
curl -fsSLO https://raw.githubusercontent.com/Pluxum/pluxum/main/compose.local.yaml
docker compose -f compose.local.yaml up -d
# open http://localhost:3000
```

Reverse proxies, backups and upgrades are in the [deployment guide](https://pluxum.dev/docs/guide/deploy).

## Docs

- [Self-hosting](https://pluxum.dev/docs/guide): deploy, storage, security
- [Writing a module](https://pluxum.dev/docs/plugins): from `definePlugin` to the Module Catalog
- [Reference](https://pluxum.dev/docs/reference): shared modules, i18n, running your own Module Catalog
- [AGENTS.md](./AGENTS.md): architecture and repo rules, addressed to the AI that will probably read them for you

## Dev

```sh
mise trust && mise install
docker compose -f compose.dev.yaml up -d
pnpm install
pnpm dev
```

Runs on `:3000`. `pnpm run verify` does what CI does, and `pnpm run fix` formats.

## Quality assurance

<img src=".github/assets/works-on-my-machine.jpg" alt="Works on my machine" width="180">

## License

The app, runtime and built-in modules are [AGPL-3.0](./LICENSE). `@pluxum/domain`, `@pluxum/sdk` and `@pluxum/ui` are MIT, so your module can be whatever you like. Your taste is not covered by either.
