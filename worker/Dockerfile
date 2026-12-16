FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --ignore-scripts --no-audit --no-fund
COPY worker.mjs ./
USER node
ENV NODE_ENV=production
CMD ["node","worker.mjs"]
