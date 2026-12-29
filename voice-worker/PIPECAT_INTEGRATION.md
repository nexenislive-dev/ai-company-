# Pipecat session integration

Pipecat is represented as a session-service integration contract, not a fake live voice call.
Deploy a separate Pipecat service with authenticated WebRTC/audio transport and set
PIPECAT_SESSION_URL and PIPECAT_SESSION_TOKEN in the Edge Function environment.
The service must mint short-lived, user-scoped session credentials. Do not expose the
long-lived service token to the mobile/web client. No audio transport or TURN server
is bundled by this repository change.
