# CH4KHO 自定义功能更新总览

本文件汇总 CH4KH0 在开源项目 [basketikun/infinite-canvas](https://github.com/basketikun/infinite-canvas) 基础上完成的全部自定义改动，按「新增 / 调整 / 修复」三类组织，说明每一项做了什么、解决什么问题。

逐条代码落点与官方升级后的重放方式见 [PATCHES.md](PATCHES.md)；按时间线排列的版本记录见 [CHANGELOG.md](CHANGELOG.md)。

## 新增

### 在线素材（Civitai）

画布左侧面板新增「在线素材」标签，直接读取 Civitai 公开接口，把素材发现与复刻放进同一个工作台。

- 打开侧栏即可浏览当前热门作品，并按底座模型（baseModel）自动分组。
- 点击图片查看提示词：优先读取作品公开元信息；未公开时按该作品使用的模型版本反查生成参数与提示词。
- 「复刻到画布」把提示词作为文本节点插入画布，并把原图下载到本地资产目录。
- 每 1 小时自动刷新一次，也可点侧栏刷新按钮手动更新；缓存失败时保留上一次成功的数据。

相关代码：`packages/workbench/src/services/api/online-assets.ts`、`packages/workbench/src/components/canvas/side-panel/online-assets.tsx`。

### 跟随项目地址更新脚本

新增 `scripts/sync-upstream.mjs`，一条命令完成「拉取远端源码 → 安装依赖 → 重建 Web 产物」。

- 只执行 `git fetch` + `git merge --ff-only`，对远端只读，不上传任何本地数据。
- 本地 workspace、API Key、生成图片不受影响；有未提交改动时先提示冲突。
- 支持 `--remote` / `--branch` 指定来源，`--no-install` 只拉代码不重建。

### 画布右键对齐与分布

多选节点后右键，以最后选中的节点为基准，提供左 / 右 / 顶 / 底对齐、横向 / 纵向分布与统一尺寸。逻辑集中在 `packages/workbench/src/lib/canvas/ch4kho-align.tsx`，官方文件只保留两行注册。

### gpt-image 输出格式

gpt-image 系列模型在图像设置中新增「输出格式」选项：PNG / JPEG / WebP / GIF。

- 选 GIF 时画布节点直接播放动态图，下载得到 `.gif` 文件。
- 选 PNG / JPEG / WebP 时，文件扩展名与实际内容一致。
- 其他模型不显示该选项，请求体与旧版完全一致。

### 自定义补丁清单

新增 `PATCHES.md`，逐项记录每个自定义功能的官方文件落点、重放步骤与注意事项。官方源码升级后可对照清单快速恢复自定义改动，避免被覆盖。

### 参考内容支持本地硬盘图片

画布提示词面板的「参考内容 +」不再只能从画布里挑参考节点：点击后弹出来源菜单，「从画布选择参考节点」和「从本地硬盘选择图片」两项文字直接写明来源，一次点击只走一条路径。选本地图片时可一次选一张或多张，只弹一次系统文件框，图片按选取顺序放入画布并自动作为上游参考节点连到当前节点，既出现在参考栏，也能在输入框用 `@` 提及。

## 调整

### 侧栏入口命名

Web 版与本地 CLI 版左侧导航的画布入口统一显示为「CH4KHO-canvas 画布」。

### 项目文档重写

README、CHANGELOG 与文档站内容按本分支实际情况重写，去掉原 fork 的通用套话，突出本地化数据目录、在线素材、对齐增强与自定义功能入口，并保留原作者署名与 MIT 协议信息。

## 修复

### 生图结果实时收敛

任务在后台已成功、节点却仍停在「生成中」时，画布根据最新文档把节点收敛为成功或失败，无需重新进入画布。

早期版本依赖「任务绑定是否存在」判断任务状态，本地模式任务完成后绑定会残留，导致已完成节点被永久跳过。现改为按「节点已有媒体结果且没有仍为 loading 的图片/文本槽位」判定，并在收敛时清掉残留绑定，批量生成不再停在「生成中」。

### 右键对齐菜单挂载失败

对齐菜单的贡献点 ID 补上宿主插件前缀 `builtin:`。此前缺少前缀会抛 `PLUGIN_INVALID`，导致整个画布挂载失败。

### Grok 生图 quality 参数

`grok-imagine-image-quality` 不接受 `quality: "auto"`。改为仅在 `low` / `medium` / `high` 时写入该字段，避免上游返回 400。

### Grok 生图结果读取

网关返回的图片直链域名 `imgen.x.ai` 在本机直连超时，任务快照显示上游 200、链接存在，但服务端下载卡住，画布提示「未能读取生成结果」。改为请求 `response_format: "b64_json"` 直接返回 base64，并兼容 `url` / `dataUrl` / `image_url` / `image.url` / `b64_json` / `data` / `base64` 多种返回字段，不再依赖直链下载。

### Grok 本地参考图

本地参考图地址形如 `asset://<collection>/<key>`，网关不识别该协议，返回 400。改为先把所有非 `http(s)://` 的地址转成 data URL 再发送。

### Gemini / NanoBanana 瞬态断连

带大图参考时请求体变大，中转网关偶发 HTTP/2 `GOAWAY` 断连。图片请求增加最多 2 次、间隔 800ms 的重试，仅对 5xx 或 `GOAWAY` / `ECONNRESET` / `socket hang up` 类错误生效，非瞬态错误照旧抛出。

### 画布粘贴外部内容

此前依赖 `navigator.clipboard.read()`，需要 `clipboard-read` 权限且页面必须处于焦点，权限被拒时抛 `NotAllowedError`，界面只显示「插件操作未完成」。改为监听原生 `paste` 事件，直接从 `DataTransfer` 取图片和文本，无需权限；输入框或可编辑区域内粘贴仍走浏览器原生行为，画布内复制节点再粘贴仍复制节点。

## 数据安全边界

- 项目数据、API Key、生成图片只保存在本机：workspace 目录、浏览器 localforage、本地模型配置。
- 同步脚本只拉取远端源码，不上传任何本地数据。
- 删除操作只作用于本地工作区内生成的图片，不涉及设备其他数据。
- 已检查源码：未发现把 API Key 外发到第三方、硬编码密钥或隐蔽后门。

## 版本与仓库

- 当前版本：v1.1.4
- 独立仓库：https://github.com/CH4KH0/CH4KHO-canvas-studio
- 原作者项目：https://github.com/basketikun/infinite-canvas
