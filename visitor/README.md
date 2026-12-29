# Optional visitor alerts
Configured for the Discord Worker at https://talha-visitor-notify.wispy-tree-7bc1.workers.dev/visit. The webhook is a Cloudflare secret, and the live test returned HTTP 204. The website integration is staged for review, not published. For future deployments or provider changes: Select a provider in **both** config/site.json (visitors.provider) and visitor/wrangler.toml (NOTIFY_PROVIDER). Credentials never belong in the static config.
1. Create a Cloudflare account (Workers Free). Run `npx --yes wrangler@4 login` locally.
2. Configure one provider:
   - discord (default): create a private Discord server/channel and webhook (Channel Settings → Integrations → Webhooks). Save its URL as the Worker secret DISCORD_WEBHOOK_URL.
   - resend: create a Resend account, verify your sending domain, set RESEND_API_KEY, EMAIL_FROM, EMAIL_TO as Worker secrets. Free plan has service quotas; check limits before enabling.
   - telegram (legacy): create a bot via BotFather and set BOT_TOKEN and CHAT_ID as secrets.
   Run `npx --yes wrangler@4 secret put SECRET_NAME --config visitor/wrangler.toml` for each secret. If initial deployment is required first, deploy the disabled endpoint, then add secrets.
3. Run `npm run visitor:deploy`. Set visitors.endpoint to the worker URL plus /visit, visitors.enabled to true, retain consentRequired and respectDnt. Rebuild and review before committing.
4. Enable notifications in the private destination (Discord or email app) and test an opted-in visit.
Default alerts contain path, approximate network city/region/country and UTC time, not IP. For masked IP use IP_MODE="masked" and includeIp=true; full IP requires explicit opt-in and IP_MODE="full". Prefer masked IP. IP geolocation may be wrong (VPN/proxy). Providers retain alerts; delete according to your retention policy. Visits are best-effort, once per browser session, subject to provider and Worker rate limits. No comprehensive analytics or durable visitor database. The endpoint can receive forged requests despite origin checks; no paid fallback. Visitors can change their consent in the footer. The site respects declined consent and privacy preferences.
