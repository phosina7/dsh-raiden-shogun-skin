# 紫电御前 · 雷电将军皮肤

一个面向 DeepSeek Harness Web GUI `0.4.0-rc.1` 的**单主题、固定深色**皮肤插件，采用整套场景化皮肤的思路：加载即生效，不是主题管理器，没有预设切换、DIY 调色或浅色版本。

> **非官方同人声明（请先阅读）**
>
> - 本项目是非官方同人项目，与 DeepSeek、HoYoverse/miHoYo 及雷电将军相关权利人**没有任何关联，未获其授权、赞助或认可**，也不代表官方。
> - 项目使用的雷电将军立绘、Q 版立绘、背景与雷元素徽记来自官方作品，仅用于**无偿、非商业**的同人界面展示。相关角色、名称、图像和标识的著作权、商标权等归原权利人所有，本项目不主张拥有这些素材。
> - **代码采用 MIT 许可；`assets/` 与 `docs/screenshots/` 下的图片不适用 MIT**，不得视为可随代码一并复用、再分发或商用。
> - 本项目不接受赞助、打赏、广告、付费安装或周边售卖，也没有任何收款渠道。
> - 如权利人认为本项目的素材使用不当，请通过仓库 [Issues](https://github.com/phosina7/dsh-raiden-shogun-skin/issues) 联系，维护者会尽快移除相关素材。具体下架步骤见 [MAINTAINING.md](MAINTAINING.md)。

> **Unofficial fan project.** Not affiliated with, sponsored by, or endorsed by DeepSeek, HoYoverse/miHoYo, or the rights holders of Raiden Shogun. The artwork and preview screenshots under `assets/` and `docs/screenshots/` originate from official works, remain the property of their respective rights holders, and are **not** licensed under the MIT License. They are used only for this free, non-commercial fan interface. No sponsorship, donations, paid installation, advertising, or merchandise sales are accepted. Rights holders may open an issue to request prompt removal.

## 预览

![紫电御前 · 新会话首页](docs/screenshots/home.webp)

![紫电御前 · 活动会话界面](docs/screenshots/chat.webp)

> 预览图拍摄于已安装其他插件的 DSH 环境。侧栏的「插件市场」、输入区的扩展按钮等来自其他插件，不属于本皮肤；无关的窗口悬浮标题与右下角挂件已在上传前遮盖。

## 效果

- 深紫室内雷樱场景铺满对话区，固定深色：即使 DSH 原生偏好是浅色，也会投影深色基础 Token 与该皮肤，不出现浅色控件。
- 雷电将军全身立绘常驻对话区右侧，新会话时完整展示；进入会话后缩小并退到内容后方。
- 侧栏使用紫漆黑底、金色角框，Q 版雷电将军放在侧栏底部；收起侧栏时隐藏。
- 雷元素徽记替换侧栏品牌图标、空会话标题图标和页面 favicon。
- 紫电与金雷色板覆盖 DSH 原生控件；助手回复、用户气泡和输入框使用深色半透明底板，保证背景图上仍可读。
- 卸载/停用插件会恢复原生界面、品牌图标、favicon 与资源路由。

## 兼容性

当前仅在 **DSH Desktop `0.4.0-rc.1`** 验证；插件声明 `engines.dsh: ^0.4.0-rc.1`。其他 DSH 版本可能因页面结构或公开接口变化而需要适配。

## 安装

仓库根目录就是插件包根目录，包含 `package.json`、`index.js`、`client.js` 等文件。

1. 克隆本仓库，或下载并解压 ZIP：

   ```powershell
   git clone https://github.com/phosina7/dsh-raiden-shogun-skin.git
   ```

2. 在 DSH 的插件管理器中添加该本地目录并启用。交给 Agent 时，使用 `plugin_manager` 的 `install_bundle`，目标填解压后的插件根目录绝对路径。
3. 首次安装后如界面尚未热更新，刷新页面一次即可。

本仓库尚未验证“直接粘贴仓库 URL 安装”的入口；请以克隆/解压后的本地目录安装为准。

## 素材下架

插件运行使用的图片全部集中在 `assets/` 下，README 预览图位于 `docs/screenshots/` 下，`client.js` 与 `src/` 不内嵌图片。收到权利人通知时，维护者可以删除这两个图片目录并推送，使当前分支不再包含图片，同时保留代码文件。Git 历史中的旧副本需要重写历史或删除仓库才能彻底清除，详细步骤见 [MAINTAINING.md](MAINTAINING.md)。

## 开发与检查

```bash
npm run check
```

等价于：

```bash
node build.mjs --check
node tools/verify.mjs
node tools/verify-runtime.mjs
```

修改 `src/` 后先运行 `node build.mjs` 重新生成 `client.js`。`tools/verify.mjs` 检查清单、资源格式、Host 路由白名单与固定深色 Token；`tools/verify-runtime.mjs` 在内存 DOM 中检查插槽注册、场景与 Q 版插入、阶段同步及卸载清理。`.github/workflows/check.yml` 会在推送和 PR 时自动运行同一套检查。

源码位于 `src/`：`theme-engine.js` 生成固定深色语义 Token，`skin.js` 注册官方插槽并维护场景/侧栏 DOM，`skin.css` 存放所有固定深色样式。`assets/source/` 保留原图；`assets/runtime/` 是分发给浏览器的版本：Q 版立绘裁掉透明空白边距，雷元素徽记缩小到 256×256，场景背景与全身立绘保留原样。

## 素材与许可

角色、名称与图片权利归其原权利人所有，详见 [NOTICE](NOTICE)。本插件不包含 `maid-atelier` 的任何美术资源。

**代码**使用 MIT 许可，详见 [LICENSE](LICENSE)。主题 Token 生成逻辑取自 SolvasHQ/dsh-theme 1.5.0；皮肤分层与选择器思路参考了 Small-tailqwq/dsh-deep-whale 的 maid-atelier。第三方声明与许可证全文见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
