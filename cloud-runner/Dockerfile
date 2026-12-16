FROM node:22-alpine
RUN apk add --no-cache npm
WORKDIR /app
COPY package.json server.mjs ./
RUN mkdir -p /data/workspaces && chown -R node:node /data
USER node
ENV NODE_ENV=production PORT=8787 WORKSPACE_ROOT=/data/workspaces NPM_CONFIG_CACHE=/tmp/npm-cache
EXPOSE 8787
CMD ["node","server.mjs"]
