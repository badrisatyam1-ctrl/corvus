---
description: "JSON HTTP API로 Corvus를 자동화합니다. API 토큰을 만들고 관리 콘솔이 쓰는 것과 같은 엔드포인트를 호출합니다."
---

# HTTP API

관리 콘솔은 JSON API의 클라이언트이므로, 콘솔에서 할 수 있는 모든 작업을 자동화할 수 있습니다.
API는 관리 포트의 `/api/` 아래에서 제공됩니다.

1. **API 토큰** 페이지에서 토큰을 만듭니다(필요한 만큼의 가장 낮은 역할을 고르세요).
2. Bearer 토큰으로 보냅니다.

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

!!! note "자체 서명 인증서 및 기본값"
    초기 설치 시 관리 콘솔은 `./data/certs/default/fullchain.pem` 자체 서명 인증서를 사용합니다
    (`localhost`, `127.0.0.1` 및 `CORVUS_ADMIN_HOSTS`에 지정한 이름에 유효). TLS 검증을 끄지 말고
    `curl --cacert` 또는 `ssl.create_default_context(cafile=...)`로 인증서를 신뢰하세요.

    API에서 `websocket`과 `block_exploits`는 생략하면 `false`가 기본값이므로(콘솔에서는 기본 활성화),
    호스트를 만들 때 명시적으로 포함하는 것이 좋습니다.

모든 변경은 콘솔과 똑같이 검증, 검사, 버전 관리 배포를 거칩니다.

**전체 레퍼런스:** [docs/API.md](https://github.com/corvus-gateway/corvus/blob/main/docs/API.md)에
모든 엔드포인트, 필드, 오류 코드와 Prometheus 메트릭이 정리되어 있습니다.
