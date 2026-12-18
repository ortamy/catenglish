FROM node:22-slim

WORKDIR /app

ARG VITE_APP_COMMIT=workspace
ARG VITE_APP_BRANCH=main

COPY package.json package-lock.json* bun.lock* ./
RUN npm ci

COPY . .

ENV NODE_ENV=production
ENV VITE_APP_COMMIT=${VITE_APP_COMMIT}
ENV VITE_APP_BRANCH=${VITE_APP_BRANCH}
ENV APP_COMMIT_SHA=${VITE_APP_COMMIT}
ENV APP_BRANCH=${VITE_APP_BRANCH}

RUN npm run build

EXPOSE 8080
ENV PORT=8080

CMD ["npm", "run", "start"]
