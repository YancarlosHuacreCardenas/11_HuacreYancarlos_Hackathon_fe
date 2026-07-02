# ====== FASE DE CONSTRUCCIÓN ======
FROM node:22-alpine AS builder

WORKDIR /app

# Instalar dependencias primero (aprovecha caché de Docker)
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps

# Copiar el resto del código y compilar en modo producción
COPY . .
RUN npm run build -- --configuration production

# ====== FASE DE EJECUCIÓN ======
FROM nginx:alpine

# Instalar envsubst (incluido en gettext) para inyectar variables en nginx.conf
RUN apk add --no-cache gettext

# Copiar los estáticos generados por Angular
COPY --from=builder /app/dist/berrycontrol/browser /usr/share/nginx/html

# Copiar la plantilla de nginx (con ${BACKEND_URL})
COPY nginx.conf /etc/nginx/templates/default.conf.template

EXPOSE 80

# envsubst reemplaza ${BACKEND_URL} en la plantilla antes de arrancar nginx
CMD ["/bin/sh", "-c", "envsubst '${BACKEND_URL}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"]


# Reemplaza 'tu-usuario' y 'mi-app-angular' con tus valores reales
#docker build -t tu-usuario/mi-app-angular:latest .

#docker login
# Introduce tu nombre de usuario y contraseña de Docker Hub cuando se solicite.

# Sube la imagen previamente etiquetada
#docker push tu-usuario/mi-app-angular:latest


# ====== Maria ======
#docker build -t ninahuancaromani/angularfrontend:latest .
#docker push ninahuancaromani/angularfrontend:latest    

# ====== Lucia ======
#docker build -t luci4sanchez2007/angularfrontend:latest .
#docker push luci4sanchez2007/angularfrontend:latest   