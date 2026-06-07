# Pulse — Deployment Notes

The live site is hosted on the user's own server (BaoTa panel + Nginx) — not Vercel. Cloudflare provides DNS only (grey cloud).

## Public URL

- https://pulse.wuxie233.com

## Server

| Field | Value |
|---|---|
| Public IP | `103.217.190.8` |
| Nginx (binary) | `/www/server/nginx/sbin/nginx` |
| Nginx vhost dir | `/www/server/panel/vhost/nginx/` |
| Pulse vhost file | `/www/server/panel/vhost/nginx/pulse.wuxie233.com.conf` |
| Webroot | `/www/wwwroot/pulse.wuxie233.com/` |
| Static placeholder | `/www/wwwroot/pulse.wuxie233.com/index.html` |
| Next.js port (planned) | `127.0.0.1:3010` |

## DNS

- Cloudflare zone: `wuxie233.com`
- Record: `pulse.wuxie233.com  A  103.217.190.8`
- Mode: **DNS only (grey cloud)**, never orange-cloud unless user requests
- TTL: 300

## SSL

- Issued by Let's Encrypt
- Certificate: `/etc/letsencrypt/live/pulse.wuxie233.com/fullchain.pem`
- Key: `/etc/letsencrypt/live/pulse.wuxie233.com/privkey.pem`
- Expiry: 2026-08-26 (auto-renew via certbot scheduled task)

## Deployment flow

### Stage 1 — current (static placeholder)
- nginx serves `/www/wwwroot/pulse.wuxie233.com/index.html` directly
- 80 → 301 → 443

### Stage 2 — once Next.js is up
1. Run Next.js on `127.0.0.1:3010` (PM2 or systemd, decide on Milestone 1)
2. In `pulse.wuxie233.com.conf`, replace the `location /` body inside the 443 server with the Stage 2 proxy_pass block (already commented in the file)
3. `/www/server/nginx/sbin/nginx -t`
4. `/www/server/nginx/sbin/nginx -s reload`

## Useful commands

```sh
# Validate nginx
/www/server/nginx/sbin/nginx -t

# Reload nginx
/www/server/nginx/sbin/nginx -s reload

# Renew cert (manual; auto-renew also runs)
certbot renew

# Force renew single cert
certbot renew --cert-name pulse.wuxie233.com --force-renewal
```

## Rollback

If the site needs to be taken down:

1. Comment / remove `pulse.wuxie233.com.conf`, run `nginx -t` + reload
2. (Optional) Delete the Cloudflare DNS record for `pulse`
3. (Optional) Delete the Let's Encrypt cert: `certbot delete --cert-name pulse.wuxie233.com`
4. (Optional) Remove `/www/wwwroot/pulse.wuxie233.com/`

Do not restart OpenCode for these changes — nginx reload is enough.

## Secrets handling

- Cloudflare credentials live in `~/.config/opencode/secrets/cloudflare.md` and are passed as env vars at call time only
- Never echo tokens, API keys, or private keys to chat or logs
- App env vars (Anthropic key, agent wallet) will live in PM2 ecosystem file or systemd service unit, never in the repo
