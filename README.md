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

- **框架**: [Next.js 15](https://nextjs.org/) (React Framework)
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
- **构建工具**: Maven

## 🚀 快速开始

### 前置要求

- Node.js 18+
- Java JDK 17+
- PostgreSQL 数据库

### 1. 数据库设置

在 PostgreSQL 中创建一个新的数据库，并执行根目录下的 `init.sql` 和 `data.sql` (如果有) 脚本以初始化表结构和默认数据。

### 2. 后端启动

进入后端目录并运行 Spring Boot 应用：

```bash
cd back
# 配置 src/main/resources/application.yml 中的数据库连接信息
mvn spring-boot:run
```

后端服务默认运行在 `http://localhost:8080`。

### 3. 前端启动

进入前端目录，安装依赖并启动开发服务器：

```bash
cd front
npm install
npm run dev
```

前端应用默认运行在 `http://localhost:3000`。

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
├── init.sql              # 数据库初始化脚本
├── data.sql              # 演示数据脚本
└── README.md             # 项目文档
```

## 📝 许可证

[MIT](LICENSE)
