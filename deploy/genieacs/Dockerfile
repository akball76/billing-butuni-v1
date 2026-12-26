FROM node:22-bookworm-slim
WORKDIR /opt/acs
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force
ENV PATH="/opt/acs/node_modules/.bin:${PATH}" NODE_ENV=production
USER node
