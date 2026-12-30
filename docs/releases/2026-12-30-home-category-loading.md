# 2026-12-30 首页科学分类入口发布验收

[正式首页](https://guokeey.cn/) 的科学诗、科学故事、科学实验入口与移动端底部导航共用分类链接。取消让按钮短暂透明且无法点击的共享动画，移除手机端跳转前的 380 毫秒等待。首页停止读取并传输未使用的园所资料，保留登录状态和原有分类顺序。未修改数据库和生产配置。

## 构建与切换

- [代码提交 c50da10](https://github.com/MaomaoBuhuiJAVA/guoke-kexiaobei-platform/commit/c50da10722bd29286d7525642fb12c44abbc89a3) 与本地文件树和提交号一致。[GitHub Actions 构建 52651307994](https://github.com/MaomaoBuhuiJAVA/guoke-kexiaobei-platform/actions/runs/52651307994) 在 Ubuntu 24.04 和 Node.js 22 上完成测试、类型检查、生产构建和打包校验。
- 归档 18200425685 共 343433838 字节。下载后的 SHA-256 与 GitHub 提供的 960c29bfaa0d1d32be34b99b4d421e96bbe86982637975a27389c442bc2a3405 一致。候选和切换后的正式目录分别通过 verify-standalone-package.mjs 的 551 项文件校验。
- 服务器当前版本为 c50da10722bd29286d7525642fb12c44abbc89a3，进程运行目录为本版 .next/standalone。guoke-web、Nginx、PostgreSQL 正常，Nginx 配置检查与数据库就绪检查通过，候选服务已停止。

## 验收结果

- 候选端口、正式服务和公网 HTTPS 均验证首页、资源库、科学乐园和三个分类页面，检查 4 份 CSS、18 份 JS、42 项图片响应。服务端另查匿名会话接口。首页 HTML 在两次匿名抽样中由 82043 字节减至 49633 字节，字节数不代表端到端加载时间。
- 在 390、820 和 1440 像素宽的 Chromium 窗口中检查样式、轮播和跳转。候选版与公网各完成 9 次分类点击，地址参数和资源库选中类型全部正确。公网在三个宽度共采样 2316 帧，入口出现后未发现透明、隐藏或禁用指针事件。禁用 JavaScript 后仍可直接进入科学实验。
- 本地导航渲染测试、类型检查和 ESLint 通过。另跑的 51 项独立 Node 测试中 50 项通过，原版和本版均未通过平板首图高度断言。本次保留原有平板布局。此断言不在 GitHub Actions 测试集内。

## 回滚

已保留上一版 d93f6e0488d3613d0da3cc566940a7aef3991674。需要回滚时，先确认当前指向本次发布，再从本次部署目录执行 bash activate.sh rollback，复核版本、各项服务和页面资源及交互。
