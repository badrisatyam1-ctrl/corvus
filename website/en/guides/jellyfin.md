---
description: "How to put Jellyfin behind Corvus: setting Known proxies so remote bitrate limits work, keeping TV and phone apps working, and avoiding false bans on poster grids."
keywords: [Jellyfin, Known proxies, reverse proxy, WebSocket, TV app, phone app, 404, rate limit]
---

# Jellyfin behind Corvus

Jellyfin is one of the most popular self-hosted media servers. Putting it behind
Corvus takes one proxy host, but three things catch people out: **Known proxies**
in Jellyfin's networking settings, keeping the TV and phone apps working, and
preventing poster-grid `404` bursts from tripping optional bans.

## 1. Add the proxy host

Create a proxy host for your Jellyfin domain. Give Jellyfin its own subdomain
(such as `jellyfin.example.com`) rather than a subpath. What you put in
**Forward target** depends on how Jellyfin runs:

| Setup | Scheme | Host / IP | Port |
|---|---|---|---|
| Jellyfin in a container on a Docker network it shares with Corvus | `http` | the container name, for example `jellyfin` | `8096` |
| Jellyfin with `network_mode: host` | `http` | `127.0.0.1` | `8096` |
| Jellyfin on another machine | `http` | its LAN IP | `8096` |

For the container setup, Corvus must share a Docker network with Jellyfin: add
that network to the `corvus` service, as in
[Connect Corvus to your other containers](../getting-started/first-host.md#before-you-start).
Use the container name as **Host / IP** and port `8096` (the port Jellyfin
listens on **inside** its container, not a published one).

Issue or upload a certificate and turn on **Force HTTPS**: Jellyfin's login
and API tokens should never travel over plain HTTP. See
[Certificates](../proxy/certificates.md) if the host has no certificate yet.

## 2. Set Known proxies in Jellyfin

Jellyfin only trusts `X-Forwarded-For` and the other forwarded headers from
addresses listed under **Known proxies** in **Dashboard → Networking** (see
[Jellyfin's reverse proxy documentation](https://jellyfin.org/docs/general/post-install/networking/reverse-proxy/)).
Without that list, every visitor appears with the address of the Corvus
container (or the gateway server). Because that address is on the LAN, Jellyfin
treats internet clients as local, so remote bitrate limits and remote-access
decisions stop working.

Which address goes in **Known proxies** depends on the setup (Jellyfin accepts
both single IP addresses and CIDR ranges):

| Setup | Address to enter |
|---|---|
| Shared Docker network | The Corvus container's address on that network, or the network's subnet (for example `172.18.0.0/16`) |
| Host networking | The Corvus container's address on its Docker network, or that network's subnet |
| Another machine | The Corvus server's LAN address |

Save the settings and **restart Jellyfin** so it picks up the change.

Corvus replaces `X-Forwarded-For` with the single verified visitor IP and sets
`X-Real-IP` to the same address, so Jellyfin sees the real visitor, not Corvus.
See [What your service receives](../proxy/proxy-hosts.md#what-your-service-receives).

## 3. WebSocket already works

Jellyfin's web client uses a WebSocket for live updates, remote control and
SyncPlay. **WebSocket support** is on for new hosts, so nothing extra is
needed, and with no upstream timeout set, idle connections stay open for 1 hour.
See [Forward target](../proxy/proxy-hosts.md#forward-target).

Hosts imported from Nginx Proxy Manager keep NPM's setting, so check
**WebSocket support** on those.

## 4. What not to turn on for the whole host

The Jellyfin TV, phone and desktop apps cannot pass a browser challenge, the
Corvus login page or HTTP Basic auth. Do not turn on **Under attack mode**, a
**Login page**, **Password protection** or an **Access queue** for this host:
the apps would fail to connect.

If the host should only be reachable from your own network or country, use a
security rule instead: [Only my home network or VPN](../security/rules.md#common-recipes)
blocks everyone outside your network, and
[Only visitors from my country](../security/rules.md#common-recipes) does the same
by country. Non-browser clients cannot pass a challenge either; see
[Challenge & under attack](../security/challenge.md).

## 5. Bans and rate limits

A library page loads many poster and backdrop images at once, and any of them
can answer `4xx`—for example `404` for missing artwork. Check in the
**Traffic monitor** how many `4xx` responses your own library produces.

Two optional ban settings can trip on those bursts, and each needs its own fix
(see [Bans & rate limits](../security/bans.md)):

- **Also ban suspected scanners**: add the Jellyfin host under **Hosts and
  paths left out of scanner detection**. By default the scanner check counts
  200 `4xx` responses.
- **Ban on bad behaviour immediately**: the scanner exclusion list above does
  not apply here. By default it counts `404` among its **Status codes**, with a
  threshold of 10 within 60 seconds, per IP and site. Take `404` out of
  **Status codes** or raise the threshold.

If you attach a **Rate limit policy**, start it in **Observe mode**. The policy
defaults (10 requests/s, burst 20) are low for a poster grid.

## 6. Privacy note

Jellyfin clients can put an API key in the query string (for example on image or
stream URLs). The Corvus request log never stores the query string, apart from
three UTM values, though nginx messages in the container log can contain it.
See [the container log warning](../operations/traffic.md#what-is-logged).

## 7. Check that it worked

Open Jellyfin from outside your network (or via a phone on mobile data) and
sign in. Then check two places:

- In Jellyfin's **Dashboard** (active devices or the activity log), the session
  shows your real public IP, not Corvus's address.
- In Corvus, the **Traffic monitor** shows the same real IP in the request
  logs.
