FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
# 리버스 프록시(nginx 등) 뒤에서 실행할 때 요청 제한 IP 구분을 위해 설정:
# ENV TRUST_PROXY=1
COPY server.js ./
COPY api ./api
COPY index.html sw.js manifest.webmanifest ./
COPY css ./css
COPY js ./js
COPY icons ./icons
EXPOSE 3000
CMD ["node", "server.js"]
