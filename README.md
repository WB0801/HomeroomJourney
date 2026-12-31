# 班导师之旅 · HomeroomJourney

静态、免登录的个人班导师资料导航。采用黑色文字、白底和红黄点缀，适配手机、平板和电脑。

## 使用方式

1. 打开部署后的 GitHub Pages 网站。
2. 选择「管理设置 → 从 JSON / HTML 恢复」。使用你私下保存的初始 JSON（原始导航 HTML 也可导入在线链接）。
3. 可在资料导航中增删、编辑、收藏链接，亦可设置分类、班级资料、日程和待办。
4. 定期「导出 JSON」，换设备时导入备份。

**注意：本仓库公开，仅含应用代码。不要提交任何学校内部链接、学生资料、私人备份或敏感文件。** 资料在当前浏览器 localStorage 中保存，没有联网同步，不是带访问控制的私人网站。学校链接仍须原有学校帐号授权；网址不等同于权限控制。与同账号旗下其它 GitHub Pages 项目共享 origin，勿在不可信或共享的浏览器中使用。清理浏览器资料会清除本地资料；请保留备份。

## 开发与发布

- 无框架、无第三方 CDN、无构建依赖。
- `index.html`：应用结构；`style.css`：响应式 UI；`app.js`：交互、备份与数据验证。
- 本地开发：`python -m http.server 8000` 后打开 `http://localhost:8000`。
- 静态检查：`node --check app.js`。
- GitHub Pages：Settings → Pages → Deploy from a branch → main → /(root)。
- 网站以 hash 导航，支持仓库子路径。无 Service Worker，避免部署更新时出现旧版本缓存。
- 未来修改数据结构需保留 schema 版本、向下兼容与已有备份。

## R03 首页测试分支（未发布）

- 旧路由与资料结构不变：`#home/#library/#tasks/#settings`、`homeroom-journey:v1`、schema 1。
- `home-model.mjs` 仅为展示推导日期；`home-view.js` 与 `home.css` 管理桌面和移动日笺。只有能可靠解释的钟点才用于当天的「下一项」；节次保留原文，不推算钟点。日程不会自动完成。待办没有截止日。
- 首页模型测试：`node --test tests/home.test.mjs`。离线体验包：`python3 tools/build-preview.py ../r03-preview`。独立 HTML 只含合成资料并使用独立测试 key；网站源码保持原 key。在新端口或独立浏览器资料夹验证，不要连接真实班务资料。
- 未获另外批准，不合并或部署此分支。若未来正式更新需要撤回，只回退页面代码，不清除浏览器存档。

## R03 第三阶段｜全站交互测试分支（未发布）

- 资料页为可检索的列表：收藏、分类、类型与关键词可组合；新增、编辑、删除及打开链接沿用原处理。无匹配与空库分别提示。
- 日程与无日期待办分开。日程按日期归组；过去的未完成日程和已完成日程分别保留，不自动改写状态。“第二节”等标签按原文显示。更多菜单保留完成/恢复、编辑、删除。待办可勾选，并可撤销。
- 管理设置先显示班级资料和备份恢复，资料分类独立，低频隐私说明折叠。恢复将替换资料，必须确认。测试时只使用合成数据。
- 三页的展示投影、视图、样式分别在 `workspace-model.mjs`、`workspace-view.js`、`workspace.css`。分页、展开、筛选与页签是临时界面状态，不增加 schema 字段。
- 单元检查：`node --test tests/*.test.mjs`。构建离线测试版：`python3 tools/build-preview.py ../r03-preview`；单文件键 `homeroom-journey:preview:r03-phase3` 与阶段二测试及原站均不同。源代码使用原有生产键，不得放到正式站测试。
