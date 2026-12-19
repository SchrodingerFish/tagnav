# TagNav Docker 部署指南

本文档提供使用 Docker Compose 部署 TagNav 完整技术栈的详细说明。

## 📋 部署架构

完整的 Docker 部署包含以下服务：

- **Nginx**: 反向代理服务器，统一入口 (端口 80)
- **Frontend**: Next.js 前端应用 (内部端口 3000)
- **Backend**: Spring Boot 后端 API (内部端口 8080)
- **PostgreSQL**: 关系型数据库 (端口 5432)
- **Redis**: 缓存服务 (端口 6379)

## 🚀 快速部署

### 前置要求

- Docker Engine 20.10+
- Docker Compose 2.0+
- 至少 2GB 可用内存

### 一键启动

在项目根目录执行：

```bash
docker-compose up -d
```

### 查看服务状态

```bash
docker-compose ps
```

所有服务应显示为 `healthy` 状态。

### 访问应用

打开浏览器访问：`http://localhost`

## 📝 详细说明

### 服务启动顺序

Docker Compose 会按照以下顺序启动服务，确保依赖关系正确：

1. **PostgreSQL** 和 **Redis** 首先启动
2. 等待数据库和缓存服务健康检查通过
3. **Backend** 启动并连接数据库
4. 等待后端健康检查通过
5. **Frontend** 启动
6. 等待前端健康检查通过
7. **Nginx** 最后启动，作为统一入口

### 数据库初始化

PostgreSQL 容器启动后由后端通过 Flyway 自动完成数据库迁移：

- `V1__init_schema.sql`: 创建表结构、索引与默认分类
- `V2__seed_data.sql`: 插入演示分类与标签数据

迁移脚本位于 `back/src/main/resources/db/migration/`，无需手动挂载执行。

### 健康检查

所有服务都配置了健康检查：

- **PostgreSQL**: 使用 `pg_isready` 检查
- **Redis**: 使用 `redis-cli ping` 检查
- **Backend**: 通过 `/actuator/health` 端点检查
- **Frontend**: 通过 HTTP 请求检查
- **Nginx**: 通过 HTTP 请求检查

### 环境变量

#### Backend 环境变量

```yaml
SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/tagnav
SPRING_DATASOURCE_USERNAME: postgres
SPRING_DATASOURCE_PASSWORD: ${POSTGRES_PASSWORD:-postgres}
SPRING_DATA_REDIS_HOST: redis
SPRING_DATA_REDIS_PORT: 6379
APP_AUTH_TOKEN: ${API_TOKEN} # 必填，所有 /api/** 请求需携带 Authorization: Bearer <token>
```

#### Frontend 环境变量

```yaml
BACKEND_URL: http://backend:8080 # 服务端渲染直接访问后端
```

**注意**: 在 Docker 网络中，服务之间使用服务名称（如 `postgres`, `backend`）进行通信。

## 🔧 常用命令

### 启动服务

```bash
# 首次部署：复制 .env.example 为 .env，并设置强随机的 API_TOKEN 与数据库密码
cp .env.example .env
# 后台启动
docker-compose up -d

# 前台启动（查看日志）
docker-compose up
```

### 停止服务

```bash
docker-compose down
```

### 重启服务

```bash
docker-compose restart
```

### 查看日志

```bash
# 查看所有服务日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f backend
docker-compose logs -f frontend
```

### 重新构建镜像

```bash
# 重新构建所有服务
docker-compose build

# 重新构建特定服务
docker-compose build backend
docker-compose build frontend

# 重新构建并启动
docker-compose up -d --build
```

### 清理数据

```bash
# 停止并删除容器、网络（保留数据卷）
docker-compose down

# 停止并删除容器、网络、数据卷
docker-compose down -v
```

## 🛠️ 故障排查

### 服务无法启动

1. 检查服务状态：
   ```bash
   docker-compose ps
   ```

2. 查看服务日志：
   ```bash
   docker-compose logs [service-name]
   ```

3. 检查健康状态：
   ```bash
   docker inspect tagnav-backend | grep -A 10 Health
   ```

### 数据库连接失败

- 确认 PostgreSQL 容器已启动并处于健康状态
- 检查后端日志中的数据库连接错误
- 验证数据库凭据是否正确

### 前端无法访问后端 API

- 确认 Nginx 配置正确
- 检查 Nginx 日志：`docker-compose logs nginx`
- 验证后端服务是否正常运行

### 端口冲突

如果本地端口已被占用，修改 `docker-compose.yml` 中的端口映射：

```yaml
ports:
  - "8080:80"  # 将 Nginx 映射到 8080 端口
```

## 🔒 生产环境建议

### 安全配置

1. **修改默认密码**：
   - 更改 PostgreSQL 密码
   - 使用环境变量文件 `.env` 管理敏感信息

2. **启用 HTTPS**：
   - 配置 SSL 证书
   - 更新 Nginx 配置支持 HTTPS

3. **限制端口暴露**：
   - 移除不必要的端口映射
   - 仅暴露 Nginx 端口

### 性能优化

1. **资源限制**：
   ```yaml
   deploy:
     resources:
       limits:
         cpus: '1'
         memory: 1G
   ```

2. **持久化数据**：
   - 定期备份 PostgreSQL 数据卷
   - 配置 Redis 持久化策略

3. **日志管理**：
   ```yaml
   logging:
     driver: "json-file"
     options:
       max-size: "10m"
       max-file: "3"
   ```

## 📊 监控

### 健康检查端点

- Backend: `http://localhost:8080/actuator/health`
- Frontend: `http://localhost:3000`
- Nginx: `http://localhost`

### 查看资源使用

```bash
docker stats
```

## 🔄 更新部署

当代码更新后：

```bash
# 拉取最新代码
git pull

# 重新构建并启动
docker-compose up -d --build

# 查看更新日志
docker-compose logs -f
```

## 📞 支持

如遇到问题，请查看：
- 服务日志：`docker-compose logs`
- GitHub Issues
- 项目文档：`README.md`
