# 维护与素材下架

本项目是公开完整版：代码与素材同在仓库中，但两者目录和许可范围彼此独立。收到权利人的素材下架要求时，按下面步骤处理。

## 素材的隔离方式

- 插件运行使用的图片都位于 `assets/` 下：`assets/source/` 为维护者保留的原图，`assets/runtime/` 为插件实际分发的素材，插件图标与 favicon 也在该目录。README 的预览截图位于 `docs/screenshots/`，其中也包含同一批角色素材。
- `client.js` 与 `src/` 不内嵌任何图片；浏览器只通过 `/skin-assets/raiden-shogun/...` 的同源白名单路由读取运行素材。
- `assets/` 之外只有代码、文案、测试和图标引用。删除图片不会删除代码实现。

## 快速下架当前分支的图片

1. 先保留代码分支和工作副本；若正在接受正式的下架通知，不要只关闭 Issue，应直接处理素材。
2. 在仓库根目录删除全部图片（包括 README 预览截图）：

   ```bash
   git rm -r assets docs/screenshots
   ```

3. 提交并推送：

   ```bash
   git commit -m "Remove third-party artwork at rights holder request"
   git push
   ```

推送后，默认分支的最新版本不再提供这些图片，Host 的素材路由会对缺失文件返回 404，插件代码与其他文件仍保留在仓库中。此时菜单图标可能回退为 DSH 默认图标；若要让仓库继续开箱可用，请换成你有权使用的原创占位图标/素材，再更新 `package.json` 的 `icon`、`exports` 与 Host 白名单。

## 彻底清除历史中的图片

只在最新提交里删除文件，Git 历史和已有的 fork、缓存、归档中仍可能保留旧图片。若需要彻底移除，请使用 `git filter-repo` 等工具重写历史，或删除 GitHub 仓库后以干净历史重新创建，并联系 GitHub Support 清理缓存；已被 fork 的副本可能需要另行处理。重写历史后需要强制推送，并通知已有协作者重新克隆。

## 发布前检查

```bash
npm run check
```

检查包括生成物一致性、包清单与资源格式、Host 路由白名单、固定深色 Token、内存 DOM 运行时与卸载清理。`.github/workflows/check.yml` 会在推送与拉取请求时自动执行同一命令。

## 维护边界

- 不接受赞助、打赏、广告、付费安装或周边售卖，也不要在 Release 或 README 中放置收款链接。
- 不在 README 中声称已获得官方授权，不暗示与 DeepSeek、HoYoverse/miHoYo 或权利人有合作、赞助、认可关系。
- 收到正式权利通知时，先按通知要求移除对应素材，再根据实际情况保留代码或关闭仓库。
