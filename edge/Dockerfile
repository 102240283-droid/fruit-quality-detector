# Container image for the edge module (Assignment 17)
# Build from the repository root:
#   docker build -f edge/Dockerfile -t fruit-edge .
# Run on the edge device (laptop):
#   docker run -d --name fruit-edge -p 8080:8080 -e TM_MODEL_URL=<model link> fruit-edge

FROM node:20-alpine

WORKDIR /app

# the same function code as the cloud + the device page + the small HTTP server
COPY api ./api
COPY src ./src
COPY edge/server.js ./server.js

ENV PORT=8080
ENV RUNS_ON="edge (Docker container)"
EXPOSE 8080

CMD ["node", "server.js"]
