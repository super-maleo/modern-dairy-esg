## Context

现有 SPA 已按路由懒加载页面组件；单文件构建由 vite-plugin-singlefile 内联全部资源。

## Decisions

- **构建开关**：`npm run build:site` 输出 `dist-site/`（多文件、`base` 可通过 `SITE_BASE` 配置，默认 `/`）；`npm run build` 仍输出单文件 `dist/index.html`。路由历史模式由构建变量 `VITE_SITE` 决定。
- **回退**：Nginx `try_files $uri $uri/ /index.html`；纯静态托管另生成 `404.html`（与 `index.html` 相同）。
- **登录态**：`sessionStorage` 保存会话（关闭浏览器即退出），角色与跨角色流转数据仍存 `localStorage`，便于在同一浏览器切换账号演示流程。
- **验收**：Puppeteer 脚本覆盖四角色全部路由、全部按钮点击、两条流程（月度填报、碳活动填报）与溯源证据包。

## Risks

- 不同角色在不同电脑上演示时，跨角色流转只在同一浏览器内可见（无后端）。述标按同一台电脑切换账号进行。
