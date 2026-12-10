# 园所意见箱故障报告实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans。逐项先写失败测试，再实现和验证；本次在当前会话执行。

**目标：** 用户遇到故障时可自动或手动向园所意见箱发送脱敏报告，以排查编号关联服务端日志。

**架构：** 固定字段协议连接诊断入口与独立写入 API；报告事件与原有建议分表存储，意见箱管理员视图聚合查询。浏览器端启用开关、记录白名单动作、有限重试，不依赖邮箱。

**技术栈：** Next.js App Router、React、TypeScript、PostgreSQL/Prisma、Vitest。

**设计：** `docs/superpowers/specs/2026-12-10-site-error-reports-design.md`。

## 全局约束

- 默认关闭；匿名手动报告需预览。不得采集任意文本、标识、用户资料、文件和凭据；复用服务端排查编号。
- 报告接口独立限流，管理员鉴权早于查询。普通匿名建议保持原状。报告保留 30 天。
- 不把登录修复、微信小程序、运行密钥或私人日志纳入本次改动；按用户后续授权发布到 ECS。

### 1. 报告协议、持久化和管理员列表

- [x] 在 `src/lib/site-error-report.test.ts`、`app/api/site-error-reports/route.test.ts`、`app/admin/feedback/page.test.tsx` 验证拒绝敏感字段、跨站拒绝、同 ID 幂等和先鉴权再查报告。如 `expect(parseErrorReport({...report, password: "secret"})).toBeNull()`。
- [x] 运行 `npm test -- --run site-error-report app/admin/feedback/page.test.tsx`，确认缺失协议和路由导致失败。
- [x] 新建 `src/lib/site-error-report.ts` 固定字段协议，实现 `parseErrorReport(input): ErrorReport | null`；`prisma/schema.prisma` 与 `prisma/patches/20261210-site-error-reports.sql` 提供 `SiteErrorReport`；`app/api/site-error-reports/route.ts` 仅在 `createMany({skipDuplicates:true})` 成功后确认接收。
- [x] `src/lib/site-error-report-store.ts` 使用 `COUNT(*) OVER (PARTITION BY feature, stage, issue)` 和 `ROW_NUMBER()` 保留最新代表条目，查询排除 30 天前的数据；意见箱 `view=errors` 分页展示；增加定期清理脚本及部署说明。运行相同测试，验证 PostgreSQL 聚合与过期删除。

### 2. 浏览器采集、设置和恢复上传

- [x] `src/lib/site-error-report-client.test.ts` 模拟存储、时间、网络，验证默认关闭、手动预览、离线恢复使用同一 ID、关闭清除、运行异常不携带原始文本；如 `expect(fetch).not.toHaveBeenCalled()`。
- [x] 运行 `npm test -- --run site-error-report-client`，确认未实现时失败。实现 `noteErrorAction(feature, step)`、`captureSiteError(input)`，`src/components/SiteErrorReporting.tsx` 管理全局异常监听，`SiteErrorReportSettings.tsx` 在现有意见箱内提供控制和手动提交，失败重试有上限和过期时间；更新隐私说明。
- [x] 重跑浏览器模块测试；运行桌面 Chromium 验证自动发送开关、手动预览和管理员入口；浏览器提交用模拟回执验证，数据库补丁、写入 API 与管理员查询另行验证。

### 3. 主要功能接入和发布准备

- [x] 为密码登录、AI 流式异常与上传失败编写相关报告测试，如 `expect(response.headers.get("x-guoke-error-id")).toMatch(uuid)`；先运行现有测试文件看新增断言失败。
- [x] `src/lib/site-error-trace.ts` 使用白名单诊断投影；在 `AuthPanel.tsx`、账号 API、`SciencePet.tsx`、AI API/流处理、科学上传和播放客户端接入。保持原功能的错误提示，在必要处附排查编号，预期业务校验和主动取消不自动上报。
- [x] 验证新增与受影响测试、TypeScript、目标 ESLint、科普资源契约、隔离环境的生产构建及管理员授权；额外的科小贝契约中有 19 项基线已经失败，失败项没有增加。

### 4. 正式环境发布与验收

- [x] 应用 SQL 补丁并启用每日清理，核对 Nginx 头部配置，发布到 ECS。
- [x] 正式站浏览器模拟登录失败，验证手动/自动送达、排查编号、真实入库、去重、管理页匿名拦截和移动端展示。管理员鉴权后查询由定向测试验证，本次未使用正式管理员账号；模拟故障不触发生产登录后端日志。
