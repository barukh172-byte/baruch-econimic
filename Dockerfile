# Stage 1: Build the React frontend
FROM node:20-alpine as frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./

RUN npm run build

# Stage 2: Build the Retriever service
FROM node:20-alpine as retriever-builder
WORKDIR /app/retriever
COPY retriever/package*.json ./
RUN npm install
COPY retriever/ ./
RUN npm run build

# Stage 3: Build the Backend service
FROM node:20-alpine as backend-builder
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm install
COPY backend/ ./
RUN npm run build

# Stage 4: Final Production Image
FROM node:20-alpine
WORKDIR /app

# Install concurrently globally to manage multiple processes
RUN npm install -g concurrently

# Copy built services
COPY --from=retriever-builder /app/retriever/dist ./retriever/dist
COPY --from=retriever-builder /app/retriever/package*.json ./retriever/
COPY --from=backend-builder /app/backend/dist ./backend/dist
COPY --from=backend-builder /app/backend/package*.json ./backend/

# Copy the built frontend static files to backend/dist/public
COPY --from=frontend-builder /app/frontend/dist ./backend/dist/public

# Install production dependencies for both
RUN cd retriever && npm install --omit=dev
RUN cd backend && npm install --omit=dev

# Expose backend port
EXPOSE 8080
ENV PORT=8080
ENV RETRIEVER_URL=http://localhost:8081

# Start both services
CMD ["concurrently", "--names", "RETR,BACK", "--prefix-colors", "green,blue", "node retriever/dist/index.js", "node backend/dist/index.js"]
