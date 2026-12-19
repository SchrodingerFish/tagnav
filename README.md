# TagNav - 书签导航系统

TagNav 是一个现代化的、响应式的书签导航管理系统，旨在帮助用户高效地组织和访问常用的网站链接。项目采用前后端分离架构，前端使用 Next.js 构建，后端基于 Spring Boot 开发。

<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
  <img src="screenshot/ScreenShot_home.png" alt="home" style="width: 100%;"/>
  <img src="screenshot/ScreenShot_add.png" alt="add" style="width: 100%;"/>
  <img src="screenshot/ScreenShot_add_category.png" alt="add_category" style="width: 100%;"/>
</div>

## ✨ 主要特性

- **书签管理**：轻松创建、编辑和删除书签（Tag）。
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

- Node.js 20.9+
- Java JDK 17+
- PostgreSQL 数据库

### 1. 数据库设置

在 PostgreSQL 中创建一个名为 `tagnav` 的空数据库即可。表结构与演示数据由 Flyway 在后端启动时自动迁移（脚本位于 `back/src/main/resources/db/migration/`）。

缓存使用 Redis（可选）：后端默认连接 `localhost:6379`，若本地未启动 Redis，缓存查询会自动降级为直接查询数据库。

### 2. 后端启动

进入后端目录并运行 Spring Boot 应用：

```bash
cd back
# 参考 application-example.yml 创建 src/main/resources/application.yml
# 必须配置认证令牌 app.auth.token（或通过环境变量 APP_AUTH_TOKEN 注入）
APP_AUTH_TOKEN=change-me-in-production mvn spring-boot:run
```

后端服务默认运行在 `http://localhost:8080`。所有 `/api/**` 请求必须携带 `Authorization: Bearer <token>` 请求头，否则返回 401。

前端首次访问会弹出令牌输入框，输入与 `APP_AUTH_TOKEN` 相同的令牌后即可使用；令牌保存在浏览器本地（同时写入 Cookie 供 SSR 首屏请求使用），也可随时通过导航栏的钥匙图标修改。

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
cd front
npm test
```

CI 会在每次 push / PR 时自动运行后端测试、前端 lint、类型检查、单元测试与生产构建。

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
