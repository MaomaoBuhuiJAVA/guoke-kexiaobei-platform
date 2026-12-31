# 2026 年 12 月 31 日网站渲染异常修复

## 复现与修复

- [资源库图片排序](https://github.com/MaomaoBuhuiJAVA/guoke-kexiaobei-platform/commit/3da752153b0e767afc0bccdea8d5083004adeb91)。旧版内置浏览器缺少数组的 `toSorted` 方法，资源库渲染卡片时会抛出 TypeError。科学诗和科学故事即使没有实验图也会走到该路径。改用 `sort` 对筛选得到的新数组排序，保留原数据和展示顺序。
- [注册提示](https://github.com/MaomaoBuhuiJAVA/guoke-kexiaobei-platform/commit/4c9cafc913525a9407aa84bbd7da548a6bf76cfb)。浏览器拒绝访问 Cookie 时，读取提示状态可能抛出 SecurityError，导致首页、登录页或资源库进入错误页。分别保护两种存储方式的读写，无法持久化时在当前页面记住提示已显示。重新加载后可能再次提示。
- 旧版中分别模拟缺少排序方法、禁止读取本地存储及 Cookie，复现两类页面渲染异常。历史报告没有原始异常栈，不能由分类反推出所有事件的具体成因。保留原有故障报告、隐私设置及保留期限。未修改数据库、业务数据或服务配置。

## 验证

Windows 本地 Vitest 通过 1,159 项，按配置跳过 20 项。另设定本地资料目录后，科学专项通过 49 项。改动文件 ESLint 和项目 TypeScript 检查通过。回归测试覆盖空列表、图片排序、原始数组不变、存储被禁用及单独使用两种存储方式。

[GitHub Actions 52911756102](https://github.com/MaomaoBuhuiJAVA/guoke-kexiaobei-platform/actions/runs/52911756102) 对应最终代码提交 `4c9cafc913525a9407aa84bbd7da548a6bf76cfb`。构建环境为 Ubuntu 24.04 和 Node.js 22。

## 发布结果

北京时间 2026 年 12 月 31 日 14 时 03 分切换正式站。归档编号 18307264902，共 376937901 字节。ECS 下载后校验 SHA-256 为 `ec621d6f9f5c5bf74d8f530067cb8df8232381d38bf3b9b7f79dcbf378ae8547`，与 GitHub 一致。候选目录及正式目录均通过 668 个 standalone 文件校验。服务进程工作目录为该版的 `.next/standalone`，Nginx 配置和 PostgreSQL 就绪检查通过。临时服务已停止。

- 候选端口、正式服务和公网 HTTPS 均检查 7 个页面及引用的 5 份 CSS、19 份 JS 和 79 项图片资源。
- 候选版和公网分别使用 Chromium 模拟 390 像素宽的手机并禁用数组的 `toSorted` 方法，另测 1366 像素宽的桌面浏览器。三个分类各渲染 12 张首批卡片，验证样式、年龄筛选、详情接口、详情弹窗、登录页密码显示切换和返回资源库。未使用钉钉真机。浏览器测试拦截了故障报告与浏览计数写入。
- 在浏览器中模拟本地存储和 Cookie 访问抛出 SecurityError。首页、资源库、登录页均可关闭注册提示并继续使用，没有出现错误页。
- 首次公网并行检查时，浏览器等待完整 load 事件超时。公网资源检查通过，随后分开执行交互检查，等待 DOM 和相应控件就绪，均通过。小班筛选后有一张原有的故事静态封面返回 404，复查可自动显示视频首帧。此项未改动。

## 回滚

保留上一版本 `a75eb9c26b9d65bda76cf60903fc1acd4337f419`。确认正式站仍在运行本次发布后，可在本次部署目录执行 `bash activate.sh rollback` 恢复上一版本，再检查服务、公开页面和交互。
