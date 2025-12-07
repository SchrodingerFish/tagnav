# Docker 部署配置总结

## 📝 已完成的配置

### 1. docker-compose.yml
**主要改进：**
- ✅ 添加了所有服务的健康检查（health checks）
- ✅ 配置了基于健康状态的服务依赖关系
- ✅ PostgreSQL 自动初始化数据库（挂载 init.sql 和 data.sql）
- ✅ 优化了服务启动顺序，确保依赖服务就绪后再启动

**健康检查配置：**
- PostgreSQL: `pg_isready` 检查
- Redis: `redis-cli ping` 检查  
- Backend: `/actuator/health` 端点检查
- Frontend: HTTP 请求检查
- Nginx: HTTP 请求检查

### 2. 后端 Dockerfile (back/Dockerfile)
**配置正确，无需修改：**
- 多阶段构建（Maven 构建 + JRE 运行）
- 优化镜像大小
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
**配置正确，无需修改：**
- 反向代理前端和后端
- CORS 配置
- 正确的 upstream 配置

## 🚀 部署步骤

### 一键部署
```bash
# 在项目根目录执行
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
├── init.sql                    # ✅ 自动挂载
├── data.sql                    # ✅ 自动挂载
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
