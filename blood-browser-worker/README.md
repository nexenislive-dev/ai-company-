# Blood Browser Worker

Uses the upstream `ghcr.io/context-dot-dev/blood-browser` service image.

## Deploy

Deploy this image as a private internal service. Set `BLOOD_BROWSER_TOKEN` to a long random secret and keep port 9222 off the public internet. The browser service enforces bearer authentication and blocks private destinations when a token is configured.

Set these secrets on the AI Company specialist worker:

- `BLOOD_BROWSER_URL=https://<private-service-host>`
- `BLOOD_BROWSER_TOKEN=<same-long-random-secret>`

The specialist worker calls `POST /v1/html` with `Authorization: Bearer <token>` and a public HTTPS URL. Keep the service isolated; Blood Browser is pre-alpha and its TLS implementation is unaudited. Do not use it for sensitive authenticated sessions or private-network access.

Official upstream documentation: https://bloodbrowser.context.dev/docs/service and https://bloodbrowser.context.dev/docs/security
