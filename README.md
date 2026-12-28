# 校园失物招领平台

> 两人协作 · 14 天开发 · 交互设计优先
>
> 开发周期：**2026-11-16 至 2026-11-29**  
> 当前阶段：开发前准备  
> 目标：交付一个可实际操作、主流程闭环、视觉统一且适合现场演示的校园失物招领 Web 平台。

## 1. 项目定位

面向校园师生，提供失物发布、拾物招领、信息搜索筛选、认领/线索申请、申请处理和物品归还状态跟踪。项目评价中交互设计占 90%，因此开发优先级为：**交互流程完整 > 页面信息组织清晰 > 视觉一致与精致 > 非必要功能数量**。

场景视频已由团队准备，不纳入开发任务；最终验收只检查视频播放、视频内容与系统实际功能是否一致。

## 2. 已统一的技术决策

| 层次 | 统一方案 |
|---|---|
| 前端 | Vue 3 + TypeScript + Vite |
| UI | Element Plus（基础控件）+ SCSS/CSS Design Tokens（视觉定制）+ lucide-vue-next（图标） |
| 路由/状态 | Vue Router 4 + Pinia |
| HTTP | Axios，统一 API 封装 |
| 后端 | Node.js 26 LTS + Express 5 + TypeScript |
| 数据库 | MySQL 8.4 LTS |
| ORM/校验 | Prisma ORM + Zod |
| 身份认证 | JWT Bearer Token + bcrypt |
| 文件 | Multer，本地文件目录存储 |
| API 文档 | `docs/05_API接口规范文档.md` + `api/openapi.yaml` |

不在开发中途更换技术栈。Node.js 26 在本项目准备时处于 LTS 线；MySQL 8.4 为 LTS 系列。参考： [Node.js Release](https://nodejs.org/en/about/previous-releases)、[MySQL 8.4 LTS 说明](https://dev.mysql.com/doc/refman/8.4/en/mysql-releases.html)。

## 3. 项目结构

```text
campus-lost-found/
├── README.md
├── .gitignore
├── .editorconfig
├── .github/
│   ├── pull_request_template.md
│   └── ISSUE_TEMPLATE/
├── docs/
│   ├── 00_开发前统一决策.md
│   ├── 01_项目需求规格说明书.md
│   ├── 02_系统架构与技术选型.md
│   ├── 03_交互设计与视觉规范.md
│   ├── 04_数据库设计文档.md
│   ├── 05_API接口规范文档.md
│   ├── 06_并行开发与Mock联调规范.md
│   ├── 07_GitHub协作与代码规范.md
│   ├── 08_测试与验收标准.md
│   ├── 09_两周开发排期与任务拆解.md
│   ├── 10_环境配置与部署说明.md
│   ├── 11_开发前检查清单.md
│   ├── 12_GitHub初始Issue清单.md
│   ├── 13_核心数据与业务规则评审记录.md
│   ├── 14_部署与交付说明.md
│   └── 演示截图/
├── scripts/            # 一键启动/关闭脚本
├── api/
│   └── openapi.yaml
├── frontend/
└── backend/
    ├── prisma/
    ├── src/
    └── test/
```

## 4. 核心页面

1. 首页：平台介绍、快捷入口、分类导航、平台统计看板、最新失物/招领。
2. 信息广场：寻物/招领切换、关键词搜索、分类/地点/状态筛选、排序、分页。
3. 信息详情：图片、描述、时间地点、发布者摘要、状态、认领/线索操作、收藏、评论交流。
4. 发布信息：寻物/招领类型切换、字段校验、图片上传预览。
5. 个人中心：我的发布、我提交的申请、我收到的申请、我的收藏、状态处理。
6. 登录/注册页。
7. 管理员信息管理页（P1）：全部信息列表、隐藏/恢复违规内容。

## 5. 开始开发

开发环境和启动命令以 `docs/10_环境配置与部署说明.md` 为准。前端不得自行臆造后端字段；后端不得自行改变接口响应。接口不完整时先按 API 文档补齐契约，再继续编码。

### 5.1 一键启动（推荐）

```powershell
# 启动 MySQL + 后端 + 前端，完成后自动打开浏览器
powershell -ExecutionPolicy Bypass -File scripts\start-all.ps1

# 关闭全部服务
powershell -ExecutionPolicy Bypass -File scripts\stop-all.ps1
```

浏览器访问 **http://localhost:5173**，演示账号 `student2026 / Passw0rd!`。

脚本会自动检查环境、按依赖顺序启动、等待每项服务真正就绪。详细说明见 [scripts/README.md](scripts/README.md)。

> 首次使用需先安装依赖：`cd backend && npm ci`、`cd frontend && npm ci`，并复制两侧 `.env.example` 为 `.env`。

### 5.2 手动启动（分步）

```bash
# 1. 数据库：本机 MySQL 8.4，先创建开发库与测试库（SQL 见 docs/10 §4.1）
#    连接信息以 backend/.env 的 DATABASE_URL 为准（默认 3307，可改成 3306）

# 2. 后端
cd backend
npm ci
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
npx prisma generate && npx prisma migrate dev && npx prisma db seed
npm run dev            # http://localhost:3000

# 3. 前端（另开终端）
cd frontend
npm ci
cp .env.example .env
npm run dev            # http://localhost:5173
```

- 健康检查：`http://localhost:3000/health`（返回 `code=0`、`data.status="UP"`）。
- 提交前检查：`npm run lint && npm run typecheck && npm test && npm run build`。
- 更多脚本与目录说明见 `backend/README.md`；部署说明见 `docs/14_部署与交付说明.md`。

### 5.3 助教运行检查指引

- **只看界面与交互（无需数据库，推荐）**：前端默认 Mock 模式（`.env` 里 `VITE_USE_MOCK=true`），只需
  `cd frontend && npm ci && npm run dev`，访问 http://localhost:5173。演示账号：
  `student2026 / Passw0rd!`、`azhe2026 / Passw0rd!`、管理员 `24125011003 / 830707ws`。
- **完整前后端**：本机安装 MySQL 8.4 → 按 `docs/10_环境配置与部署说明.md` §4.1 执行建库 SQL →
  复制 `backend/.env.example` 为 `.env`，把 `DATABASE_URL` 和 `TEST_DATABASE_URL` 中的
  `127.0.0.1:3307` 改成本机 MySQL 地址与端口（系统默认实例为 `3306`）→
  执行 `npx prisma generate && npx prisma migrate dev && npx prisma db seed` → `npm run dev`。
- 一键启动脚本 `scripts\start-all.ps1` 中的 MySQL 启动路径为本组开发机配置；
  在其它机器上先按"完整前后端"完成一次初始化，或直接用 Mock 模式。

## 6. 文档入口

| 文档 | 用途 |
|---|---|
| `00_开发前统一决策.md` | 所有项目规则的最高依据 |
| `01_项目需求规格说明书.md` | 产品范围、角色、用例、非目标 |
| `02_系统架构与技术选型.md` | 技术栈、目录、模块边界 |
| `03_交互设计与视觉规范.md` | 页面结构、交互流程、视觉规则 |
| `04_数据库设计文档.md` | 实体关系、字段、索引与约束 |
| `05_API接口规范文档.md` | 前后端接口契约（优先级最高） |
| `06_并行开发与Mock联调规范.md` | 两人并行开发方式 |
| `07_GitHub协作与代码规范.md` | 分支、提交、PR、代码约定 |
| `08_测试与验收标准.md` | 质量门槛、验收标准 |
| `09_两周开发排期与任务拆解.md` | 14 天日程和责任划分 |
| `10_环境配置与部署说明.md` | 环境变量、运行、部署 |
| `11_开发前检查清单.md` | 进入编码前逐项确认 |
| `12_GitHub初始Issue清单.md` | 可直接转换为 GitHub Issues 的工作拆分 |
| `13_核心数据与业务规则评审记录.md` | 11/17 成员 A 数据/规则评审结论、冲突修正与待确认决议 |
| `14_部署与交付说明.md` | 环境要求、本地/容器部署步骤、演示账号、验收对照 |

## 7. 规则冲突时的优先级

`00_开发前统一决策.md` > `05_API接口规范文档.md` > 领域专项文档 > README/Issue/聊天记录。任何变更必须通过双方确认并更新受影响文档。禁止仅在聊天中口头改字段或状态。
