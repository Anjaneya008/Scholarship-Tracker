FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

# Install only production dependencies (cached unless package files change)
COPY package*.json ./
RUN npm ci --omit=dev

# Copy source code
COPY src ./src

# Run as the non-root user that ships with the node image
USER node

EXPOSE 5000
CMD ["node", "src/server.js"]