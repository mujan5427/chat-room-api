# chat-room-api

NestJS service exposing a REST health endpoint and a Socket.IO heartbeat on the same Render Web Service.

## Local development

```sh
npm install
cp .env.example .env
npm run start:dev
```

- `GET http://localhost:3000/health` returns `{ "status": "ok", "version": "local" }`.
- Swagger UI: `http://localhost:3000/docs` (OpenAPI JSON: `/docs-json`).
- AsyncAPI HTML: generate with `npm run docs:asyncapi`; serve `public/asyncapi` at `/asyncapi` in the deployment web server/CDN. The source of truth is [`asyncapi.yaml`](./asyncapi.yaml).
- Socket.IO client: `io(baseUrl, { transports: ['websocket'], reconnection: true })`; emit `ping` with optional JSON and listen for `pong`.

`CLIENT_ORIGINS` is a comma-separated exact-origin allowlist. Configure the production client origin(s) in Render. Wildcard origins are rejected. CORS is enforced for browser requests; requests without an Origin (such as health probes) are allowed.

## Render deployment

1. Push this standalone repository to GitHub with `master` as the default branch.
2. In Render, create a Web Service from the repository and use the included `render.yaml` blueprint (Free plan).
3. Set `CLIENT_ORIGINS` in the Render dashboard to the exact client origin(s). Do not store secrets in this repository.
4. Render provides `RENDER_GIT_COMMIT`; `/health` exposes its short SHA as `version`.
5. The public `https://<service>.onrender.com` URL serves REST and Socket.IO. Use that HTTPS URL from clients; Socket.IO negotiates WSS. Confirm the browser reports `transport.name === 'websocket'`.

The free Render instance may sleep while idle and take time to wake. Socket.IO clients should keep reconnection enabled.

## API documentation

OpenAPI documents the REST API at `/docs`; AsyncAPI documents the `ping`/`pong` WebSocket events in `asyncapi.yaml` and can be rendered to HTML with the included generation script.
