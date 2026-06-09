# 開発用イメージ。Podman / Docker Compose のどちらでも利用可。
FROM node:20-alpine

WORKDIR /app

COPY package.json ./
RUN npm install

COPY . .

EXPOSE 5173
CMD ["npm", "run", "dev"]
