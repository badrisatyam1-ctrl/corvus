---
description: "Automate Corvus with its JSON HTTP API: create an API token and call the same endpoints the admin console uses."
---

# HTTP API

The admin console is a client of a JSON API, so everything you can do in the console can be
automated. The API is served on the admin port under `/api/`.

1. Create a token on the **API tokens** page (choose the smallest role that works).
2. Send it as a Bearer token:

=== "curl"

    ```bash
    TOKEN=cvs_...
    API=https://localhost:9443/api
    CACERT=./data/certs/default/fullchain.pem

    # list proxy hosts
    curl -s --cacert "$CACERT" -H "Authorization: Bearer $TOKEN" "$API/proxy-hosts"

    # create a proxy host with a Let's Encrypt certificate
    curl -s --cacert "$CACERT" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
      -d '{"domains":["app.example.com"],"forward_scheme":"http","forward_host":"app","forward_port":8080,
           "websocket":true,"block_exploits":true,"ssl_forced":true,"certificate_request":{"email":"admin@example.com"}}' \
      "$API/proxy-hosts"
    ```

=== "Python"

    ```python
    import json
    import os
    import ssl
    import urllib.error
    import urllib.request

    api = "https://localhost:9443/api"
    token = os.environ["CORVUS_TOKEN"]
    ctx = ssl.create_default_context(cafile="./data/certs/default/fullchain.pem")

    payload = {
        "domains": ["app.example.com"],
        "forward_scheme": "http",
        "forward_host": "app",
        "forward_port": 8080,
        "websocket": True,
        "block_exploits": True,
        "ssl_forced": True,
        "certificate_request": {"email": "admin@example.com"},
    }
    req = urllib.request.Request(
        f"{api}/proxy-hosts",
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, context=ctx) as resp:
            body = json.loads(resp.read())
            print("id:", body["proxy_host"]["id"], "version:", body["version"])
    except urllib.error.HTTPError as err:
        body = json.loads(err.read())
        print(body.get("error"), body.get("message"))
        for f in body.get("fields", []):
            print(f"  {f.get('field')}: {f.get('code')} - {f.get('message')}")
    ```

!!! note "Self-signed console certificate & defaults"
    On a fresh install, the admin console uses a self-signed certificate at `./data/certs/default/fullchain.pem`
    (valid for `localhost`, `127.0.0.1`, and any names in `CORVUS_ADMIN_HOSTS`). Pass it to `curl --cacert` or
    `ssl.create_default_context(cafile=...)` instead of disabling TLS verification.

    In the API, `websocket` and `block_exploits` default to `false` when omitted (unlike the console, which
    starts new hosts with both enabled), so include them explicitly when creating a host.

Every change goes through the same validation, test and versioned deployment as in the console.

**Full reference:** [docs/API.md](https://github.com/corvus-gateway/corvus/blob/main/docs/API.md),
with every endpoint, field, error code and the Prometheus metrics.
