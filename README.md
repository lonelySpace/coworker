# Coworker

AI 智能平台前端工程，对接后端 [agentscope-aether](../agentscope-aether)。

- 前端代码：[`web/`](./web/)
- 选型与设计：[`.cursor/plans/`](./.cursor/plans/)

## 本地开发

```bash
cd web
npm install
npm run dev
```

浏览器打开 `http://127.0.0.1:5173/`。需先启动 Aether（默认 `http://127.0.0.1:8090`）。

## Docker 部署

前端以 Nginx 托管静态资源，并将 `/api`（含 SSE 流式）反代到 Aether。

### 前置

1. 安装 Docker / Docker Compose
2. 宿主机或可达网络上已启动 Aether（默认端口 `8090`）

### 一键启动

```bash
# 可选：复制并修改环境变量
cp .env.example .env

docker compose up -d --build
```

- 前端：`http://127.0.0.1:8080`
- 健康检查：`http://127.0.0.1:8080/healthz`

### 常用配置

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `COWORKER_PORT` | `8080` | 宿主机映射端口 |
| `AETHER_UPSTREAM` | `host.docker.internal:8090` | Nginx 反代目标（`host:port`） |

示例：Aether 跑在另一台机器：

```bash
AETHER_UPSTREAM=192.168.1.10:8090 docker compose up -d --build
```

### 仅构建镜像

```bash
docker build -t coworker-web:latest ./web
docker run --rm -p 8080:80 \
  -e AETHER_UPSTREAM=host.docker.internal:8090 \
  --add-host=host.docker.internal:host-gateway \
  coworker-web:latest
```

### 说明

- 生产构建默认 `VITE_AETHER_ORIGIN` 为空，浏览器请求同域 `/api/*`，由容器内 Nginx 转发。
- 流式接口已关闭 `proxy_buffering`，并拉长读写超时，避免 SSE 被缓冲。
- Aether 本体不在本仓库镜像内，请独立部署。
