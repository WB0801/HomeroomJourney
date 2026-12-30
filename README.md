# 班导师之旅 · HomeroomJourney

静态、免登录的个人班导师资料导航。采用黑色文字、白底和红黄点缀，适配手机、平板和电脑。

## 使用方式

1. 打开部署后的 GitHub Pages 网站。
2. 选择「管理设置 → 导入 JSON / HTML」。使用你私下保存的初始 JSON（原始导航 HTML 也可导入在线链接）。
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
