# ---- build ----
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# 生产默认同域 /api，由 Nginx 反代；如需直连可在 build-arg 覆盖
ARG VITE_AETHER_ORIGIN=
ENV VITE_AETHER_ORIGIN=$VITE_AETHER_ORIGIN

RUN npm run build

# ---- runtime ----
FROM nginx:1.27-alpine

# 官方镜像会把 /etc/nginx/templates/*.template
# 用 envsubst 渲染到 /etc/nginx/conf.d/
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

# host:port，不含协议。默认指向宿主机 Aether
ENV AETHER_UPSTREAM=host.docker.internal:8090

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz || exit 1
