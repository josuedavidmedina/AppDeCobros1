# 
# DOCKERFILE MULTI-ETAPA PARA PRODUCCIÓN
#

FROM node:20-alpine AS builder
WORKDIR /app

# Instalar dependencias
COPY package*.json ./
RUN npm ci

# Copiar archivos fuente
COPY . .

# Construir tanto el cliente React (Vite) como el servidor Express (Esbuild)
RUN npm run build

# --- etapa de ejecución liviana ---
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production

# Instalar solo dependencias requeridas para producción
COPY package*.json ./
RUN npm ci --only=production

# Copiar bundle compilado del servidor y cliente estático
COPY --from=builder /app/dist ./dist

EXPOSE 3000

# Arrancar el servidor CJS optimizado
CMD ["npm", "start"]
