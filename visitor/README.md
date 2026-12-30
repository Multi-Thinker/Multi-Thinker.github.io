# Visitor alerts and delivery queue
Configured for the Discord Worker at https://talha-visitor-notify.wispy-tree-7bc1.workers.dev/visit. The webhook is a Cloudflare secret, and the live test returned HTTP 204.  For future deployments or provider changes: Select a provider in **both** config/site.json (visitors.provider) and visitor/wrangler.toml (NOTIFY_PROVIDER). Credentials never belong in the static config.
1. Create a Cloudflare account (Workers Free). Run `npx --yes wrangler@4 login` locally.
2. Configure one provider:
   - discord (default): create a private Discord server/channel and webhook (Channel Settings → Integrations → Webhooks). Save its URL as the Worker secret DISCORD_WEBHOOK_URL.
   - resend: create a Resend account, verify your sending domain, set RESEND_API_KEY, EMAIL_FROM, EMAIL_TO as Worker secrets. Free plan has service quotas; check limits before enabling.
   - telegram (legacy): create a bot via BotFather and set BOT_TOKEN and CHAT_ID as secrets.
   Run `npx --yes wrangler@4 secret put SECRET_NAME --config visitor/wrangler.toml` for each secret. If initial deployment is required first, deploy the disabled endpoint, then add secrets.
3. Run `npm run visitor:deploy`. Set visitors.endpoint to the worker URL plus /visit, visitors.enabled to true, retain defaultEnabled (country only), respectDnt, and the retry delays. Rebuild and review before committing.
4. Enable notifications in the private destination (Discord or email app) and test an opted-in visit.
Default alerts contain page path, approximate country and UTC time, not IP or city. Explicit opt-out and DNT/GPC are honored. GA4 remains opt-in. The Worker uses a transient hashed network address for abuse prevention, not an analytics identifier.

Cloudflare Queues: `talha-visitor-events` (producer + consumer, 5s batch deadline, up to 10 events per batch) and `talha-visitor-dead-letter`. The consumer acknowledges only after the provider returns success, retries transient failures, and batches without dropping individual events. Free-plan retention is 24h; 10,000 operations/day across the account. Create both queues before deploying with Wrangler. Rate limits: 15/min per network and 60/min globally per location. Alerts are at-least-once; duplicates are possible on ambiguous network failures. Network blocking, visitor opt-out, quota exhaustion, and outages beyond retention can still prevent delivery.
