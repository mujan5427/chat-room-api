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
- AsyncAPI HTML is generated from [`asyncapi.yaml`](./asyncapi.yaml) during `npm run build` and served at `/asyncapi`.
- Socket.IO client: `io(baseUrl, { transports: ['websocket'], reconnection: true })`; emit `ping` with optional JSON and listen for `pong`.
- Join the server-selected room with `room:join` and `{ nickname, identity }`, where identity is `host` or `member`. Send `{ content }` with `message:send`; all room members, including the sender, receive `message:new`.
- Set `CHAT_ROOM_ID` on the server to choose the fixed room. Clients do not send room IDs. This first version broadcasts messages in memory and does not store or query chat history.
- Start a repeating preset-message job with `POST /message-jobs` and `{ nickname, identity, intervalMs, maxCount }`; stop it with `POST /message-jobs/{jobId}/stop`. The request does not choose a room or supply message content.
- Stop every currently running preset-message job with `POST /message-jobs/stop-all`; this does not prevent starting another job afterward.

`CLIENT_ORIGINS` is a comma-separated exact-origin allowlist. Configure the production client origin(s) in Render. Wildcard origins are rejected. CORS is enforced for browser requests; requests without an Origin (such as health probes) are allowed.

## Render deployment

1. Push this standalone repository to GitHub with `master` as the default branch.
2. In Render, create a Web Service from the repository and use the included `render.yaml` blueprint (Free plan).
3. Set `CLIENT_ORIGINS` in the Render dashboard to the exact client origin(s). Do not store secrets in this repository.
4. Render provides `RENDER_GIT_COMMIT`; `/health` exposes its short SHA as `version`.
5. The public `https://<service>.onrender.com` URL serves REST and Socket.IO. Use that HTTPS URL from clients; Socket.IO negotiates WSS. Confirm the browser reports `transport.name === 'websocket'`.

The free Render instance may sleep while idle and take time to wake. Socket.IO clients should keep reconnection enabled.

## API documentation

OpenAPI documents the REST API at `/docs`; AsyncAPI documents Socket.IO connection, `ping`/`pong`, `room:join`, `message:send`, callback acknowledgements, and `message:new` at `/asyncapi/`.
