<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/lockup-on-dark.svg">
    <img src=".github/assets/lockup-on-light.svg" alt="Pluxum" height="64">
  </picture>
</h1>

[English](./README.md) | 简体中文

[官网](https://pluxum.dev/zh) | [在线体验](https://discuss.pluxum.dev) | [文档](https://pluxum.dev/zh/docs) | [模块目录](https://pluxum.dev/zh/plugins)

> [!WARNING]
> 这里的大部分代码是 AI 写的。它写的时候非常自信。

又一个论坛。很显然世界并不缺论坛。

这个要自己部署，一个 Node.js 进程，旁边住着 PostgreSQL 和 Valkey，功能靠模块拼出来。

## 模块

内置功能就是模块，用的 API 和你写的那个一样。代码里到处还叫 `plugin`，因为全改一遍听起来像是在上班。

论坛开着就能在后台装模块，不用重新构建，服务器上也不跑 `npm install`。批准之前，能力声明、SQL 迁移、包的来路全摊给你看。批准之后它就和论坛住进同一个进程，没有沙箱。所以那个按钮说是按钮，实际上是结婚。

模块列在[模块目录](https://pluxum.dev/zh/plugins)，后台读的也是它。没人替你读代码，出过事的会挂上牌子，没挂牌子只说明还没出事。目前竞争很小，写一个下午就能当头部开发者。

## 装好就有的

- **主题和短笔记**：板块、楼层回复、置顶、锁定、移动。还有投票、百科楼、直播帖、定时发布、时间胶囊，以及用来说不想署名的话的树洞马甲。
- **写和看**：Markdown 或富文本、同步草稿、编辑历史、认识中文的全文搜索、Atom 订阅、命令面板、主题，手机上能当应用装。
- **账号**：邮箱密码，或者任意 OIDC 提供方。角色、头像、附件、信任等级。
- **社交**：私信、小群聊、表情回应、关注、提及、采纳答案、悬赏、ActivityPub，站内、邮件和推送通知。
- **治理**：举报、审核队列、敏感词、封禁、审计日志。用来招待你亲手邀请来的朋友。
- **机器人**：AI 账号、访问令牌、Webhook 和 MCP 服务器，真人走光了论坛也能很热闹。
- **语言**：中文和英文。加别的语言是可能的，就像锻炼身体也是可能的。

## 部署

需要一台装了 Docker Compose 的 Linux（支持 `amd64` 和 `arm64`），和一个能上 HTTPS 的域名。

```sh
mkdir pluxum && cd pluxum
curl -fsSLO https://raw.githubusercontent.com/Pluxum/pluxum/main/compose.yaml
curl -fsSL https://raw.githubusercontent.com/Pluxum/pluxum/main/.env.example -o .env
# 在 .env 里填 PLUXUM_DOMAIN 和 POSTGRES_PASSWORD
docker compose --profile caddy up -d
```

全程唯一需要动脑的地方是别把密码填成 `123456`。启动后访问 `/admin`（或 `/login`）按提示注册首个账号即可自动成为站点管理员，也可以在 `.env` 里提前指定 `FORUM_ADMIN_EMAILS` 或 `FORUM_ADMIN_SUBJECTS`。

如果只是想在本地 1 分钟试玩（不需要域名和 HTTPS）：

```sh
curl -fsSLO https://raw.githubusercontent.com/Pluxum/pluxum/main/compose.local.yaml
docker compose -f compose.local.yaml up -d
# 浏览器打开 http://localhost:3000
```

反向代理、备份和升级看[部署指南](https://pluxum.dev/zh/docs/guide/deploy)。

## 文档

- [自托管指南](https://pluxum.dev/zh/docs/guide)：部署、存储、安全
- [编写模块](https://pluxum.dev/zh/docs/plugins)：从 `definePlugin` 到上架模块目录
- [参考手册](https://pluxum.dev/zh/docs/reference)：共享模块、多语言、自建模块目录
- [AGENTS.md](./AGENTS.md)：架构和仓库规矩，写给大概率会替你读它的 AI

## 开发

```sh
mise trust && mise install
docker compose -f compose.dev.yaml up -d
pnpm install
pnpm dev
```

跑在 `:3000`。`pnpm run verify` 干的活和 CI 一样，`pnpm run fix` 负责格式化。

## 质量保证

<img src=".github/assets/works-on-my-machine.jpg" alt="在我机器上是好的" width="180">

## 许可证

主程序、运行时和内置模块是 [AGPL-3.0](./LICENSE)。`@pluxum/domain`、`@pluxum/sdk`、`@pluxum/ui` 是 MIT，你的模块爱用什么许可证用什么。品味不在两者的覆盖范围内。
