# dsh-inject

English | [中文](#中文说明)

`dsh-inject` is an unofficial downstream build of DeepSeek Harness (`dsh`), maintained by ByATore. The approach comes from the **dsh-purge** plugin: its original idea and its 82-patch list are the starting point, and this repository only adds on top of them, embedding those capabilities natively in the DSH source tree so they ship with the application image instead of a string-replacement patch layer.

## Disclaimer

**This repository is for learning, research, and technical exchange only.**

- It is not an official DeepSeek AI product and carries no endorsement, support, or warranty from DeepSeek AI.
- Upstream source code and all product names remain the property of their respective owners. DeepSeek Harness is used under its MIT license, and the dsh-purge approach is credited to its author below.
- You are responsible for how you use this build and for complying with the law and the terms of any service you touch. The maintainer accepts no liability for loss, service interruption, account restriction, or legal consequence arising from its use.
- If you are a rights holder and believe content here infringes your rights, open an issue and the material will be removed.

## What this is

A working DSH source tree that keeps the native plugin loading path and adds two capability layers on top of the upstream baseline:

- `packages/extensions/dsh-redteam`: built-in red-team workspace with a preset, a skill library, a SQLite asset store, and the matching tools.
- `packages/bundle/web-app`: shared overlay for the Web and Desktop profiles, plus the native purge runtime that composes the model-facing tail sections.

## Repository layout

- `packages/`: DSH packages; this fork concentrates its changes in `packages/extensions/dsh-redteam` and `packages/bundle/web-app`.
- `apps/`: the CLI and the Electron desktop shell.
- `docs/`: documentation, including `docs/dsh-purge-native-embedding.md`, which records how the 82 patches were embedded natively.

## Build and run

<a id="run"></a>

Node.js 24.9 or newer and pnpm are required.

<a id="run-from-source"></a>

```sh
pnpm install
pnpm run build
pnpm dsh web
```

The Web UI starts at `http://127.0.0.1:3080`. Desktop installers are published on the Releases page.

## Credits and provenance

Three parties stand behind this repository, and the split of work is worth stating plainly:

- **DeepSeek AI** authored DeepSeek Harness (`dsh`), the upstream project this repository builds on. All upstream code is theirs, used under its MIT license.
- **The dsh-purge author** (`ZXEB/dsh-purge`) proposed the original approach and the 82-patch list. This fork follows that idea; it does not vendor or fork dsh-purge code, and re-implements the approach inside the DSH source tree.
- **ByATore** maintains this repository and is responsible for everything added on top of that idea: the native in-tree embedding, the `dsh-redteam` workspace, and the desktop build.

Credit for the idea belongs to dsh-purge; credit for the upstream framework belongs to DeepSeek AI; the enhancements and this packaging are this repository's own.

## License and attribution

DeepSeek Harness is MIT licensed and this fork keeps that license; see [LICENSE](LICENSE). The upstream project is [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness).

---

# 中文说明

`dsh-inject` 是 DeepSeek Harness（`dsh`）的非官方下游构建版，由 ByATore 维护。实现思路来自 **dsh-purge** 插件：原作者提出的思路与 82 条补丁清单是起点，本仓库只在其基础上做增强，把这些能力原生内嵌进 DSH 源码树，随应用镜像出厂，而不是依赖基于字符串替换的补丁层。

## 免责声明

**本仓库仅供学习、研究与技术交流使用。**

- 本仓库不是 DeepSeek AI 的官方产品，不代表 DeepSeek AI 的立场，也不获得其背书、支持或担保。
- 上游源码与所有产品名称归各自权利人所有。DeepSeek Harness 依据其 MIT 许可证使用，dsh-purge 的思路在下文致谢中署名。
- 使用本仓库产生的后果由使用者自行承担，并需自行遵守所在地法律以及所接触服务的使用条款。维护者不对使用本仓库造成的损失、服务中断、账号受限或法律后果承担责任。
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

## 致谢与来源

本仓库背后有三方，分工需要说清楚：

- **DeepSeek AI**：DeepSeek Harness（`dsh`）的作者，本仓库的上游项目。上游代码全部归其所有，依据 MIT 许可证使用。
- **dsh-purge 作者**（`ZXEB/dsh-purge`）：提出了原始思路与 82 条补丁清单。本仓库沿用这一思路，但不 vendor、不分叉 dsh-purge 的代码，而是在 DSH 源码树内重新实现。
- **ByATore**：本仓库维护者，负责在上述思路之上新增的部分：原生内嵌改造、`dsh-redteam` 工作区，以及桌面端构建。

思路归 dsh-purge，上游框架归 DeepSeek AI，增强与这套打包是本仓库自己的部分。

## 许可证与署名

DeepSeek Harness 采用 MIT 许可证，本仓库沿用该许可证，见 [LICENSE](LICENSE)。上游项目为 [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness)。
