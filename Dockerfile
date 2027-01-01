FROM node:22-alpine

WORKDIR /app

COPY package.json LICENSE README.md METHODOLOGY.md ./
COPY src ./src
COPY data ./data

CMD ["node", "src/mcp-server.mjs"]
