# Docker 部署配置总结

## 📝 已完成的配置

### 1. docker-compose.yml
**主要改进：**
- ✅ 添加了所有服务的健康检查（health checks）
- ✅ 配置了基于健康状态的服务依赖关系
- ✅ 后端启动时通过 Flyway 自动建表并写入演示数据
- ✅ 优化了服务启动顺序，确保依赖服务就绪后再启动

**健康检查配置：**
- PostgreSQL: `pg_isready` 检查
- Redis: `redis-cli ping` 检查  
- Backend: `/actuator/health` 端点检查
- Frontend: HTTP 请求检查
- Nginx: HTTP 请求检查

> 缓存说明：Redis 用于缓存分类/标签查询结果，写入数据时自动失效；若 Redis 不可用，后端会记录告警并降级直连数据库。

### 2. 后端 Dockerfile (back/Dockerfile)
- 多阶段构建（Maven 构建 + JRE 运行），依赖层缓存
- 安装 curl 供健康检查使用
- 暴露 8080 端口

### 3. 前端 Dockerfile (front/Dockerfile)
**配置正确，已修复：**
- 多阶段构建
- Standalone 模式输出
- 环境变量支持

### 4. 前端配置 (front/next.config.ts)
**已添加：**
- ✅ `output: 'standalone'` - 支持 Docker 部署
- ✅ 环境变量支持的 API 代理配置

### 5. 后端依赖 (back/pom.xml)
**已添加：**
- ✅ `spring-boot-starter-actuator` - 提供健康检查端点

### 6. Nginx 配置 (nginx/nginx.conf)
- 反向代理前端和后端，同源 `/api` 转发（CORS 头统一由后端按白名单输出，避免重复响应头）
- 安全响应头与 gzip 压缩

## 🚀 部署步骤

### 一键部署
```bash
# 在项目根目录执行（首次需准备 .env，设置 API_TOKEN 与数据库密码）
cp .env.example .env
# 编辑 .env 后启动
docker-compose up -d
```

### 验证部署
```bash
# 查看服务状态（所有服务应为 healthy）
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 访问应用
- 应用入口: http://localhost
- 后端 API: http://localhost/api
- 健康检查: http://localhost:8080/actuator/health

## 📂 文件结构

```
tagnav/
├── docker-compose.yml          # ✅ 已优化
├── DEPLOYMENT.md               # ✅ 新增部署指南
├── nginx/
│   └── nginx.conf              # ✅ 配置正确
├── back/
│   ├── Dockerfile              # ✅ 配置正确
│   └── pom.xml                 # ✅ 已添加 Actuator
└── front/
    ├── Dockerfile              # ✅ 配置正确
    └── next.config.ts          # ✅ 已添加 standalone
```

## ⚠️ 注意事项

### 生产环境部署前需要修改：

1. **数据库密码**
   - 修改 `docker-compose.yml` 中的 `POSTGRES_PASSWORD`
   - 建议使用 `.env` 文件管理敏感信息

2. **端口配置**
   - 如果 80 端口被占用，修改 Nginx 端口映射
   - 如果需要暴露其他服务端口，取消注释相应配置

3. **域名配置**
   - 修改 `nginx/nginx.conf` 中的 `server_name`
   - 配置 SSL 证书（生产环境必须）

4. **资源限制**
   - 根据服务器配置添加 CPU 和内存限制

## 🔧 常用命令

```bash
# 启动服务
docker-compose up -d

# 停止服务
docker-compose down

# 重新构建
docker-compose up -d --build

# 查看日志
docker-compose logs -f [service-name]

# 清理数据（谨慎使用）
docker-compose down -v
```

## 📖 详细文档

完整的部署指南请参考：[DEPLOYMENT.md](./DEPLOYMENT.md)
