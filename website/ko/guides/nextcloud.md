---
description: "Corvus 뒤에 Nextcloud를 두는 방법입니다. 공유 Docker 네트워크, HTTPS로 강제 이동을 켠 프록시 호스트, Nextcloud의 trusted_proxies와 overwriteprotocol, 대용량 업로드, HSTS, 동기화 클라이언트용 스캐너 예외 설정을 다룹니다."
keywords: [nextcloud, 리버스 프록시, corvus, trusted_proxies, overwriteprotocol, overwrite.cli.url, trusted_domains, client_max_body_size, HSTS, WebDAV]
---

# Corvus 뒤의 Nextcloud

Nextcloud가 `https://` 링크를 생성하고, 프록시 주소가 아닌 실제 클라이언트 IP를 기록하며, 대용량 파일 업로드를 받아들이려면 자신이 리버스 프록시 뒤에 있다는 사실을 알아야 합니다.

## 1. 네트워크와 프록시 호스트 {#1-network-and-proxy-host}

Corvus가 컨테이너 이름으로 Nextcloud에 연결할 수 있도록 두 컨테이너를 같은 Docker 네트워크에 둡니다. 컨테이너 이름과 공유 네트워크 동작 방식은 [전달 대상](../proxy/proxy-hosts.md#forward-target)을 참고하세요.

Corvus에서 Nextcloud 도메인용 프록시 호스트를 만듭니다.

- **프로토콜:** `http`
- **호스트 / IP:** Nextcloud 컨테이너 이름(예: `nextcloud`)
- **포트:** `80`
- **인증서:** Let's Encrypt 인증서 발급 또는 선택
- **HTTPS로 강제 이동:** 켜기

Corvus는 `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto` 헤더를 자동으로 전달합니다. 전체 목록은 [백엔드로 보내는 헤더](../proxy/proxy-hosts.md#headers-sent-to-the-backend)를 참고하세요.

## 2. Nextcloud 프록시 설정 {#2-nextcloud-proxy-settings}

프록시 설정이 없으면 Nextcloud는 Corvus 컨테이너 IP에서 HTTP로 요청이 들어온다고 판단해 `http://` 리다이렉트 루프, "신뢰할 수 없는 프록시" 경고, 로그의 잘못된 클라이언트 IP 문제가 생깁니다.

`config/config.php`에 `trusted_proxies`, `overwriteprotocol`, `overwrite.cli.url`, `trusted_domains`를 설정합니다.

```php
'trusted_domains' => [
    0 => 'cloud.example.com',
],
'trusted_proxies' => [
    '172.18.0.0/16', // 공유 Docker 네트워크 대역
],
'overwriteprotocol' => 'https',
'overwrite.cli.url' => 'https://cloud.example.com',
```

공식 `nextcloud` Docker 이미지를 쓴다면 같은 설정을 환경 변수로 전달할 수 있습니다.

```yaml
environment:
  NEXTCLOUD_TRUSTED_DOMAINS: cloud.example.com
  TRUSTED_PROXIES: 172.18.0.0/16
  OVERWRITEPROTOCOL: https
  OVERWRITECLIURL: https://cloud.example.com
```

`172.18.0.0/16`은 실제 공유 Docker 네트워크의 서브넷(`docker network inspect <network>`)으로 바꿉니다. 모든 프록시 옵션은 Nextcloud의 [리버스 프록시 공식 문서](https://docs.nextcloud.com/server/latest/admin_manual/configuration_server/reverse_proxy_configuration.html)를 참고하세요.

## 3. 대용량 업로드와 타임아웃 {#3-large-uploads-and-timeouts}

Corvus의 **최대 업로드 크기** 기본값은 `100 MB`입니다. 웹 UI나 데스크톱·모바일 클라이언트로 더 큰 파일을 올린다면 프록시 호스트에서 **최대 업로드 크기**를 높이거나 `0`(제한 없음)으로 설정하세요.

**업스트림 타임아웃**은 **WebSocket 지원**이 켜져 있을 때(새 프록시 호스트의 기본값) 기본 `1시간`입니다. Nginx Proxy Manager에서 가져온 호스트처럼 **WebSocket 지원**이 꺼져 있으면 기본 **업스트림 타임아웃**이 `60초`가 되어 느린 업로드나 대용량 WebDAV 전송이 중간에 끊길 수 있습니다. 자세한 내용은 [업로드 크기와 타임아웃](../proxy/proxy-hosts.md#upload-size-and-timeouts)을 참고하세요.

## 4. HSTS와 관리자 개요 검사 {#4-hsts-and-admin-overview-checks}

**HTTPS로 강제 이동**을 켜면 Corvus가 다음 헤더를 보냅니다.

```text
Strict-Transport-Security: max-age=31536000
```

1년에 해당하는 값으로, Nextcloud 관리자 개요가 요구하는 `15552000`초(180일)보다 크므로 별도 헤더를 추가하지 않아도 HSTS 보안 검사를 통과합니다.

## 5. 보호 설정과 동기화 클라이언트 {#5-protection-and-sync-clients}

Nextcloud 데스크톱·모바일·CalDAV/CardDAV 클라이언트는 만료된 토큰을 재시도하거나 동기화 엔드포인트를 확인하는 과정에서 짧은 시간에 `401`과 `404` 응답을 많이 받을 수 있습니다.

- **스캐너 차단:** **스캐너 의심 IP도 차단**을 켰다면 **스캐너 판정에서 뺄 호스트·경로**에 Nextcloud 호스트(또는 `cloud.example.com/remote.php/` 같은 경로 접두사)를 추가하세요. 자세한 내용은 [차단과 Rate Limit](../security/bans.md#ban-settings)을 참고하세요.
- **챌린지와 로그인 페이지:** Nextcloud 호스트 전체 앞에 브라우저 챌린지나 Corvus [로그인 페이지](../security/login-page.md#protecting-apis-and-webhooks)를 두지 마세요. 데스크톱과 모바일 동기화 클라이언트는 브라우저 챌린지나 Corvus 로그인 폼을 통과할 수 없습니다.
