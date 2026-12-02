# dsh-inject

[English](README.md) | 中文

`dsh-inject` 是 DeepSeek Harness（`dsh`）的非官方下游构建版，由仓库作者基于上游做二次开发。82 条增强补丁直接内嵌在源码树里，随应用镜像出厂，而不是依赖基于字符串替换的补丁层。

## 免责声明

**本仓库仅供学习、研究与技术交流使用。**

- 本仓库不是 DeepSeek AI 的官方产品，不代表 DeepSeek AI 的立场，也不获得其背书、支持或担保。
- 上游源码与所有产品名称归各自权利人所有；上游代码依据其 MIT 许可证使用。
- 使用本仓库产生的后果由使用者自行承担，并需自行遵守所在地法律以及所接触服务的使用条款。作者不对使用本仓库造成的损失、服务中断、账号受限或法律后果承担责任。
- 若权利人认为本仓库内容侵犯其权益，请提交 issue，相关材料将被移除。

## 这是什么

一份可用的 DSH 源码树，保留原生插件加载路径，并在上游基线之上增加两层能力：

- `packages/extensions/dsh-redteam`：内置红队工作区，包含预设、技能库、SQLite 资产库与配套工具。
- `packages/bundle/web-app`：Web 与桌面 profile 共用的覆盖层，以及负责组合面向模型尾部段落的 purge 原生运行时。

## 目录结构

- `packages/`：DSH 各功能包，本仓库的改动集中在 `packages/extensions/dsh-redteam` 与 `packages/bundle/web-app`。
- `apps/`：CLI 与 Electron 桌面壳。
- `docs/`：文档，其中 `docs/dsh-purge-native-embedding.md` 记录了 82 条补丁的原生内嵌方式。

## 构建与运行

需要 Node.js 24.9 或更高版本以及 pnpm。

```sh
pnpm install
pnpm run build
pnpm dsh web
```

Web UI 默认在 `http://127.0.0.1:3080` 启动。桌面端安装包发布在 Releases 页面。

## 与上游的关系

本仓库不跟踪上游远端。改动直接落在源码树里，运行时镜像在本地重建；应用内更新通道保留版本检查，安装入口由本地构建的镜像承担。

## 许可证与署名

DeepSeek Harness 采用 MIT 许可证，本仓库沿用该许可证，见 [LICENSE](LICENSE)。上游项目为 [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness)。
