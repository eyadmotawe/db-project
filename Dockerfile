FROM node:22-alpine AS build
    WORKDIR /app
    COPY package.json package-lock.json ./
    COPY client/package.json ./client/
    COPY server/package.json ./server/
    RUN npm ci
    COPY client ./client
    RUN npm --workspace=client run build

    FROM nginxinc/nginx-unprivileged:alpine
    USER root
    COPY --from=build /app/client/dist /usr/share/nginx/html
    RUN printf 'server {\n\
        listen 8080;\n\
        root /usr/share/nginx/html;\n\
        index index.html;\n\
        location / {\n\
            try_files $uri $uri/ /index.html;\n\
        }\n\
    }\n' > /etc/nginx/conf.d/default.conf
    USER 101
    EXPOSE 8080
