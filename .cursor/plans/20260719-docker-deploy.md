# Docker 部署支持

## 目标
Coworker 前端支持 Docker / Compose 部署：多阶段构建静态资源，Nginx 托管 SPA，并将 `/api`（含 SSE）反代到 Aether。

## 成功标准
1. `docker compose up --build` 可启动前端（默认 8080）
2. 生产构建 `VITE_AETHER_ORIGIN` 为空，浏览器走同域 `/api`
3. Nginx 反代 REST + 流式（关闭 buffering、长超时）
4. `AETHER_UPSTREAM` 可配置，默认连宿主机 `8090`

## 非目标
- 不把 Aether 打进本仓库镜像（独立部署）
- 不做 K8s / CI 发布流水线

## 设计
| 文件 | 作用 |
| --- | --- |
| `web/Dockerfile` | node 构建 + nginx 运行 |
| `web/nginx/default.conf.template` | SPA + `/api` 反代 |
| `web/.dockerignore` | 缩小上下文 |
| `docker-compose.yml` | 一键启动 |
| `README.md` | 使用说明 |

## 评审
通过。进入实现。

## 交付记录
- 已添加 `web/Dockerfile`、`nginx/default.conf.template`、`docker-compose.yml`、`.env.example`
- `docker compose build` 通过；`/healthz` 可用
