---
description: "How to put Nextcloud behind Corvus: shared Docker network, proxy host with Force HTTPS, trusted_proxies and overwriteprotocol in Nextcloud, large uploads, HSTS, and scanner exclusions for sync clients."
keywords: [nextcloud, reverse proxy, corvus, trusted_proxies, overwriteprotocol, overwrite.cli.url, trusted_domains, client_max_body_size, HSTS, WebDAV]
---

# Nextcloud behind Corvus

Nextcloud needs to know that it sits behind a reverse proxy so it generates `https://` links, logs real client IP addresses instead of the proxy's address, and accepts large file uploads.

## 1. Network and proxy host

Put Nextcloud and Corvus on the same Docker network so Corvus can reach Nextcloud by container name. See [Forward targets](../proxy/proxy-hosts.md#forward-target) for how container names and shared networks work.

In Corvus, create a proxy host for your Nextcloud domain:

- **Scheme:** `http`
- **Host / IP:** the Nextcloud container name (for example `nextcloud`)
- **Port:** `80`
- **Certificate:** issue or select a Let's Encrypt certificate
- **Force HTTPS:** on

Corvus forwards `Host`, `X-Real-IP`, `X-Forwarded-For`, and `X-Forwarded-Proto` automatically. See [Headers sent to the backend](../proxy/proxy-hosts.md#headers-sent-to-the-backend) for the full list.

## 2. Nextcloud proxy settings

Without proxy settings, Nextcloud sees requests coming from the Corvus container's IP over HTTP, which causes `http://` redirect loops, "untrusted proxy" warnings, and wrong client IPs in the Nextcloud log.

Configure `trusted_proxies`, `overwriteprotocol`, `overwrite.cli.url`, and `trusted_domains` in `config/config.php`:

```php
'trusted_domains' => [
    0 => 'cloud.example.com',
],
'trusted_proxies' => [
    '172.18.0.0/16', // your shared Docker network range
],
'overwriteprotocol' => 'https',
'overwrite.cli.url' => 'https://cloud.example.com',
```

If you run the official `nextcloud` Docker image, you can pass the same settings as environment variables instead:

```yaml
environment:
  NEXTCLOUD_TRUSTED_DOMAINS: cloud.example.com
  TRUSTED_PROXIES: 172.18.0.0/16
  OVERWRITEPROTOCOL: https
  OVERWRITECLIURL: https://cloud.example.com
```

Replace `172.18.0.0/16` with the subnet of your shared Docker network (`docker network inspect <network>`). See Nextcloud's [Reverse proxy documentation](https://docs.nextcloud.com/server/latest/admin_manual/configuration_server/reverse_proxy_configuration.html) for all proxy options.

## 3. Large uploads and timeouts

Corvus sets **Maximum upload size** to `100 MB` by default. If users upload larger files through the web UI or desktop/mobile clients, raise **Maximum upload size** on the proxy host, or set it to `0` for no limit.

**Upstream timeout** is `1 hour` by default when **WebSocket support** is on (the default for new proxy hosts). If **WebSocket support** is off—which can happen on hosts imported from Nginx Proxy Manager—the default **Upstream timeout** is `60 s`, which can cut off slow uploads or large WebDAV transfers. See [Upload size and timeouts](../proxy/proxy-hosts.md#upload-size-and-timeouts).

## 4. HSTS and admin overview checks

When **Force HTTPS** is on, Corvus sends:

```text
Strict-Transport-Security: max-age=31536000
```

That is 1 year, which exceeds the `15552000` seconds (180 days) Nextcloud's admin overview checks for, so the HSTS security check passes without extra headers.

## 5. Protection and sync clients

Nextcloud desktop, mobile, and CalDAV/CardDAV clients can produce bursts of `401` and `404` responses (for example, while retrying expired tokens or probing sync endpoints).

- **Scanner bans:** if **Also ban suspected scanners** is on, add your Nextcloud host (or a path prefix such as `cloud.example.com/remote.php/`) under **Hosts and paths left out of scanner detection**. See [Bans & rate limits](../security/bans.md#ban-settings).
- **Challenge and login page:** do not enable a browser challenge or the Corvus [Login page](../security/login-page.md#protecting-apis-and-webhooks) in front of the whole Nextcloud host—desktop and mobile sync clients cannot solve a browser challenge or sign in through the Corvus login form.
