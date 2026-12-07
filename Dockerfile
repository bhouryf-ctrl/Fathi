# Faty Habilleur — version web (un compte par tailleur)
FROM node:22-alpine
WORKDIR /srv
COPY web/package.json web/package-lock.json* web/
RUN cd web && npm install --omit=dev && npm cache clean --force
COPY web/ web/
COPY ruban-craie-android/app/src/main/assets/www/ ruban-craie-android/app/src/main/assets/www/
ENV NODE_ENV=production PORT=10000
EXPOSE 10000
USER node
CMD ["node", "web/server.js"]
