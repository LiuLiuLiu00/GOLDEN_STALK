# 小红书本机发布助手

让部署在 Vercel 的网站点击「发布到小红书」时，在**打开网站的那台电脑**上启动 Chrome 并自动完成小红书图文发布。

## 启动（macOS）

1. 确保这台电脑已安装 Google Chrome 和 Node.js 18+。
2. 在项目目录双击 `publish-agent.command`（或在终端运行 `npm run publish-agent`）。
3. 看到 “Golden Stalk 本机发布助手已启动: http://127.0.0.1:17890” 即成功，保持窗口开启。
4. 回到网站审核页点「通过审核」，会自动弹出 Chrome：
   - 第一次需要在小红书登录页用 App 扫码登录（登录态保存在 `logs/xhs-demo-profile`，之后不用再扫）。
   - 之后自动上传图片、填写标题正文和话题、点击发布。

## 说明

- 助手只监听本机 `127.0.0.1:17890`，不在公网暴露。
- 只允许 `https://golden-stalk*.vercel.app` 和 localhost 页面调用；其他来源会被拒绝。
- 可通过环境变量调整：`GS_AGENT_PORT`（默认 17890）、`GS_CHROME_PATH`（Chrome 路径）、`GS_PROFILE_DIR`（登录资料目录）、`GS_ALLOWED_ORIGINS`（额外允许的 Origin，逗号分隔）。
- 需要停止助手：在运行窗口按 Ctrl+C，或关闭窗口。
