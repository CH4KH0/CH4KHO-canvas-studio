# CH4KHO-canvas 画布

当前版本：**v1.2.7**（2027-01-02） · [最新发布](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/latest) · [完整更新日志](CHANGELOG.md) · [自定义功能总览](CH4KHO-UPDATES.md)

面向 AI 图片、视频与音频创作的本地无限画布工作台。画布编排、多模型生成、参考素材编辑、对话助手、提示词库、资产生成与归档、在线素材浏览都在同一个界面里完成。

本项目是 [basketikun/infinite-canvas](https://github.com/basketikun/infinite-canvas) 的二次开发分支，在上游基础上增加了提示词素材库、画布编辑与快捷键、资产归档、在线素材、多模型渠道兼容与本地存储增强。上游原作者信息按 MIT 协议保留，前端页面标识一并保留。

## 与原作者的关系

- 原作者项目：[https://github.com/basketikun/infinite-canvas](https://github.com/basketikun/infinite-canvas)
- 原项目许可证：[MIT](LICENSE)
- 本仓库地址：[https://github.com/CH4KH0/CH4KHO-canvas-studio](https://github.com/CH4KH0/CH4KHO-canvas-studio)

感谢原作者开源。二次开发仅做增量修改，不改动上游的署名与页面标识。

## 最近更新

### v1.2.7 — 飞书角色提示词库与画布对齐快捷键

- **飞书角色提示词素材包**：提示词库新增「飞书·女性角色」「飞书·男性角色」「飞书·幻想生物」三个一级分类，按内容主题设置二级分类，共 1,405 条提示词与 1,405 张本地预览图；升级后自动合并，不改动用户自建内容。
- **对齐与分布快捷键**：多选节点右键菜单直接显示 `A/D/W/S/Q/E/X`；菜单打开时按裸键执行，未打开菜单时按 `Shift + 对应键` 执行。
- **提示词行快捷复制**：提示词列表每条悬停显示复制按钮，点击即可复制正文。
- **保存稳定性**：本地 JSON 写入按路径串行化，并自动重试 Windows 暂时文件占用导致的改名失败。

### 版本记录

| 版本 | 日期 | 更新摘要 |
| --- | --- | --- |
| [v1.2.7](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/tag/v1.2.7) | 2027-01-02 | 飞书角色提示词素材包、对齐快捷键、提示词行复制、本地保存稳定性修复 |
| [v1.2.6](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/tag/v1.2.6) | 2026-12-27 | 分片 MP4 参考视频自动无损重组，修复上游「参考素材无法读取」 |
| [v1.2.5](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/tag/v1.2.5) | 2026-12-24 | 异步视频任务持续查询至终态并自动恢复，不再约 5 分钟提前暂停 |
| [v1.2.4](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/tag/v1.2.4) | 2026-12-22 | 资产缩略图尺寸与封面、素材目录自动复制、生成音视频自动登记资产 |
| [v1.2.3](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/tag/v1.2.3) | 2026-12-22 | 图片参考与节点自身参考视频可同时选择并提交 |
| [v1.2.2](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/tag/v1.2.2) | 2026-12-22 | 生成任务队列、分组与框选整体缩放、图片悬停跟随预览 |
| [v1.2.1](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/tag/v1.2.1) | 2026-12-21 | 修复跨页面参考图丢失、多图参考视频请求兼容 |
| [v1.2.0](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/tag/v1.2.0) | 2026-12-20 | 修复提示词库等全局状态在本地服务模式下保存失败 |
| [v1.1.9](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/tag/v1.1.9) | 2026-12-19 | 节点模型与生成选项记住上次选择 |
| [v1.1.8](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/tag/v1.1.8) | 2026-12-19 | 内置「好玩提示词」素材包，15 个分组、140 条提示词与 68 张效果图 |
| [v1.1.7](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/tag/v1.1.7) | 2026-12-19 | 提示词分组嵌套排序、效果图与窗口缩放、主页提示词库入口 |
| [v1.1.6](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/tag/v1.1.6) | 2026-12-19 | 修复多标签同时打开画布导致白屏 |
| [v1.1.5](https://github.com/CH4KH0/CH4KHO-canvas-studio/releases/tag/v1.1.5) | 2026-12-19 | 标题窗口、提示词注入、多标签模式、侧栏刷新与静默重启 |

完整条目与修复说明见 [CHANGELOG.md](CHANGELOG.md)。

## 主要功能

1. **多模态创作与多模型渠道**：在同一画布中生成图片、视频与音频，管理多个模型渠道；支持参考图、参考视频与参考音频，Grok、Gemini / NanoBanana、gpt-image 等渠道包含针对性兼容修复。
2. **画布编排与编辑**：多标签工作区、节点分组、标题窗口、分组及框选整体缩放、生成任务队列、对齐与分布快捷键、生图结果实时收敛。
3. **提示词库**：分组排序与多层级嵌套、提示词增删改、效果图上传与放大预览、列表快捷复制、节点内「提示词注入」；内置「好玩提示词」与飞书角色素材包。
4. **我的资产**：图片、视频、音频统一入库；本地封面、缩略图尺寸切换、按比例播放预览、右键打开所在文件夹，并可自动复制到自定义素材目录。
5. **在线素材（Civitai）**：按底座模型分组浏览热门作品，读取或反查提示词，「复刻到画布」时将提示词与原图一起保存到本地。
6. **本地数据与更新**：画布、渠道凭据、缓存与生成文件保存在本机；同步脚本只从远端拉取源码、安装依赖并重建，不上传本地数据。

自定义功能均带 `[CH4KHO]` 注释标记，并按 `PATCHES.md` 独立记录落点，官方版本更新后可按清单快速重放；历史功能说明见 [CH4KHO-UPDATES.md](CH4KHO-UPDATES.md)。

## 本地部署

需要 Node.js 22 或更高版本。

### 方式一：本地 CLI 版（推荐）

功能完整，作品与渠道凭据保存在本机目录，支持 MCP 让外部 AI 助手操作画布。

下载源码后在项目根目录执行：

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

启动后打开终端显示的地址（默认 `http://localhost:17371`）。作品默认保存在 `~/.infinite-canvas/workspace`，可用 `--data-dir` 指定其他目录。

也可直接使用原作者发布的包启动（不含本分支新增功能）：

```bash
npx -y @basketikun/infinite-canvas@latest serve --open
```

### 方式二：纯 Web 版

数据保存在浏览器本地，适合静态托管或二次开发：

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm dev:web
```

构建产物在 `apps/web/dist`。

## 跟随项目地址更新

```bash
node scripts/sync-upstream.mjs
```

默认拉取 `origin/main`，随后执行依赖安装和 Web 构建。可指定远端与分支：

```bash
node scripts/sync-upstream.mjs --remote=origin --branch=main
```

只拉代码不重建：

```bash
node scripts/sync-upstream.mjs --no-install
```

脚本只执行 `git fetch` + `git merge --ff-only` + 本地安装/构建，不会推送或上传任何本地数据。若本地有未在版本控制中的改动，先处理冲突再合并。

## 数据与安全说明

- 项目数据（画布、资产、缓存、配置）保存在本机，不随同步脚本上传；同步脚本仅从远端拉取源码。
- 在线素材通过统一的 network 适配层访问：本地版经本地服务代理转发，纯 Web 版由浏览器直连。API Key 等渠道凭据不会随素材请求发送。
- 生成图片与复刻图片存入本地资产目录。界面中的删除操作只移除本项目资产记录与对应本地文件，不影响设备上的其他数据。
- 源码已检查：未发现把 API Key 外发到第三方、硬编码密钥或隐蔽后门。调用脚本由用户自行管理，导入第三方脚本时请自行审阅其内容。
- 本地版无登录保护，仅在本机使用，不要绑定到公网地址或开放给他人访问。

## 在线素材数据来源

- Civitai 公开接口：`https://civitai.com/api/v1/images`、`https://civitai.com/api/v1/model-versions/{id}`
- 仅读取公开可访问的作品与元信息，按网站返回的底座模型字段自动分组。
- 素材版权归原作者所有，复刻仅用于本地创作参考。

## 目录结构

```
apps/web/            纯 Web 入口
apps/cli/            本地 CLI 版入口
packages/workbench/  共用工作台页面、组件与服务
plugins/             工作台插件
scripts/sync-upstream.mjs  跟随项目地址更新脚本
```

在线素材相关代码：
- `packages/workbench/src/services/api/online-assets.ts`：Civitai 拉取、解析、缓存与提示词反查
- `packages/workbench/src/components/canvas/side-panel/online-assets.tsx`：画布侧栏「在线素材」标签

画布增强相关代码：
- `packages/workbench/src/lib/canvas/ch4kho-align.tsx`：右键对齐、分布与统一尺寸
- `packages/workbench/src/lib/canvas/ch4kho-generation-refresh.ts`：生图结果实时收敛
- `PATCHES.md`：全部自定义功能的落点与官方更新后的重放清单

## 许可证

MIT。原作者 [basketikun/infinite-canvas](https://github.com/basketikun/infinite-canvas) 的署名与页面标识按原协议保留。
