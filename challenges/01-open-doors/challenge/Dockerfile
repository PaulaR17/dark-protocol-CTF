# Open Doors - Reto 1 (H4cknet)
FROM nginx:alpine

# Serve a simple static site
COPY site/ /usr/share/nginx/html/

# (Optional) Hardening: disable directory listing (default is off), minimal headers
RUN printf '%s\n' \
'server {' \
'  listen 80;' \
'  server_name _;' \
'  root /usr/share/nginx/html;' \
'  index index.html;' \
'' \
'  location / {' \
'    try_files $uri $uri/ =404;' \
'  }' \
'}' > /etc/nginx/conf.d/default.conf

EXPOSE 80
