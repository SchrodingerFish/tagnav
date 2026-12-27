# TagNav - 书签导航系统

TagNav 是一个现代化的、响应式的书签导航管理系统，旨在帮助用户高效地组织和访问常用的网站链接。项目采用前后端分离架构，前端使用 Next.js 构建，后端基于 Spring Boot 开发。

<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
  <img src="screenshot/ScreenShot_home.png" alt="home" style="width: 100%;"/>
  <img src="screenshot/ScreenShot_add.png" alt="add" style="width: 100%;"/>
  <img src="screenshot/ScreenShot_add_category.png" alt="add_category" style="width: 100%;"/>
</div>

## ✨ 主要特性

- **用户与权限**：支持用户注册、登录、退出、个人资料修改（用户名、邮箱、手机号、密码），分为 `ADMIN` / `USER` 角色，首个注册用户自动成为管理员，管理员可管理所有用户角色。
- **书签管理**：按创建时间倒序展示，首屏最多 24 条，点击“加载更多”继续浏览。支持创建、编辑和删除书签。
- **分类组织**：支持自定义分类，对书签进行分组管理。
- **多引擎搜索**：内置聚合搜索功能，支持本地标签搜索以及 Google、Baidu、DuckDuckGo 等外部搜索引擎。
- **国际化支持**：支持中文、英文、日文、韩文多种语言切换。
- **响应式设计**：完美适配桌面端和移动端，提供流畅的用户体验。
- **暗色模式**：支持明亮/暗黑主题切换。
- **交互体验**：Apple 风格的 UI 设计，包含平滑的过渡动画和毛玻璃效果。

## 🛠️ 技术栈

### 前端 (Front)

- **框架**: [Next.js 16](https://nextjs.org/) (React Framework)
- **语言**: TypeScript
- **样式**: [Tailwind CSS](https://tailwindcss.com/)
- **图标**: [Lucide React](https://lucide.dev/)
- **国际化**: i18next / react-i18next
- **HTTP 客户端**: Axios

### 后端 (Back)

- **框架**: Spring Boot 3
- **语言**: Java 17+
- **数据库**: PostgreSQL
- **ORM**: MyBatis
- **缓存**: Redis (读多写少数据缓存，Redis 不可用时自动降级直连数据库)
- **数据库迁移**: Flyway
- **构建工具**: Maven

## 🚀 快速开始

### 前置要求

- Node.js 24（与 CI 和 Docker 一致）
- Java JDK 17+
- PostgreSQL 数据库

### 1. 数据库设置

在 PostgreSQL 中创建一个名为 `tagnav` 的空数据库即可。表结构与演示数据由 Flyway 在后端启动时自动迁移（脚本位于 `back/src/main/resources/db/migration/`）。

已有数据库升级到 V5 前，请先检查是否存在忽略大小写后重名的分类。

```sql
SELECT LOWER(name) AS normalized_name, ARRAY_AGG(id ORDER BY id) AS category_ids
FROM categories GROUP BY LOWER(name) HAVING COUNT(*) > 1;
```

如有结果，请按 ID 确认并重命名重复分类，再启动新版后端。V5 会为 `LOWER(name)` 建立唯一索引，遇到重名会停止迁移，不会自动合并或删除分类。

V6 为书签列表和分类列表分别增加复合索引。大表迁移期间创建索引会阻塞写入，建议安排低峰时段。参见 [10 万条书签的执行计划对比](back/scripts/README.md)。

首页使用 `GET /api/tags/page`，支持可选参数 `categoryId`、`keyword` 和 `cursor`。响应中的 `data.items` 最多包含 24 条书签。续页时保持筛选条件不变，将 `data.nextCursor` 作为参数传回，值为 `null` 时结束。旧版全量接口仍可使用。Redis 只缓存分页查询的第一页，分类和书签分别维护缓存版本。写事务提交后切换对应版本，删除分类时同时切换两个版本。并发的旧查询只会写入旧版本，旧键按原 TTL 过期。

缓存使用 Redis（可选）：后端默认连接 `localhost:6379`，若本地未启动 Redis，缓存查询会自动降级为直接查询数据库。

### 2. 后端启动

进入后端目录并运行 Spring Boot 应用：

```bash
cd back
# 参考 application-example.yml 创建 src/main/resources/application.yml
mvn spring-boot:run
```

后端服务默认运行在 `http://localhost:8080`。除注册与登录接口外，所有 `/api/**` 请求都需要携带登录后获得的 `Authorization: Bearer <session-token>` 请求头，否则返回 401。

前端首次访问会显示登录/注册页面：首个注册用户自动成为管理员（ADMIN），其余为普通用户（USER）。管理员可通过导航栏用户菜单进入“用户管理”，翻页查看账号、按完整用户名查找并调整其他用户角色。所有用户可在“个人资料”中修改用户名、邮箱、手机号与密码。

用户管理使用管理员接口 `GET /api/admin/users/page`，按 ID 升序每页返回最多 20 个用户。可选参数 `username` 按完整用户名匹配，忽略大小写。续页时保留查询条件，将 `data.nextCursor` 作为 `cursor` 传入，值为 `null` 时结束。旧版 `GET /api/admin/users` 保持兼容。

### 3. 前端启动

进入前端目录，安装依赖并启动开发服务器：

```bash
cd front
npm install
npm run dev
```

前端应用默认运行在 `http://localhost:3000`。

## 🧪 测试

```bash
# 后端单元测试
cd back
mvn test

# 前端单元测试（Vitest + Testing Library）
cd ../front
npm test
```

CI 在合并请求和主分支推送时运行后端测试及打包、前端 lint、类型检查、单元测试、生产构建和 Chromium 端到端测试。

### 本地端到端测试

从仓库根目录执行以下 Bash 命令。请使用一次性 PostgreSQL 测试库，设置环境变量 TAGNAV_TEST_DB_PASSWORD 为测试库 postgres 用户的密码。Playwright 会启动真实后端和 standalone 前端，分别使用本机端口 18088 和 3108。每次运行都会创建独立的 tagnav_e2e_ 时间戳 schema 并保留测试数据，测试后可销毁临时库。测试期间 Redis 不可用，后端会直接查询数据库。

~~~bash
export TAGNAV_TEST_JDBC_URL=jdbc:postgresql://127.0.0.1:5432/tagnav_test
(cd back && mvn -B clean package)
cd front
npm ci
npx playwright install --only-shell chromium
BACKEND_URL=http://127.0.0.1:18088 npm run build
npm run test:e2e
~~~

测试构建固定了本地 API 转发地址。部署前请按目标环境重新构建。

## 📂 项目结构

```
tagnav/
├── back/                 # 后端 Spring Boot 项目
│   ├── src/
│   └── pom.xml
├── front/                # 前端 Next.js 项目
│   ├── src/
│   ├── public/
│   ├── next.config.ts
│   └── package.json
└── README.md             # 项目文档
```

## 📝 许可证

[MIT](LICENSE)
