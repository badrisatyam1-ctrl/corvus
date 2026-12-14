---
description: "Corvus 뒤에 Jellyfin을 두는 방법입니다. 원격 비트레이트 제한이 동작하도록 알려진 프록시(Known proxies)를 설정하고, TV·모바일 앱을 유지하며, 포스터 그리드 404로 인한 오탐 차단을 피하는 방법을 설명합니다."
keywords: [Jellyfin, Known proxies, 알려진 프록시, 리버스 프록시, WebSocket, TV 앱, 모바일 앱, 404, Rate Limit]
---

# Corvus 뒤에 Jellyfin 두기

Jellyfin은 가장 인기 있는 셀프 호스팅 미디어 서버 중 하나입니다. Corvus 뒤에
두는 데는 프록시 호스트 하나면 충분하지만, 세 가지가 자주 발목을 잡습니다.
Jellyfin 네트워킹 설정의 **알려진 프록시(Known proxies)**, TV·모바일 앱이
계속 동작하게 하는 것, 그리고 포스터 그리드의 `404` 폭주가 선택적 차단을
건드리지 않게 하는 것입니다.

## 1. 프록시 호스트 추가하기

Jellyfin 도메인의 프록시 호스트를 만듭니다. 하위 경로보다는 전용 서브도메인
(예: `jellyfin.example.com`)을 쓰는 것이 좋습니다. **전달 대상**에 넣을 값은
Jellyfin이 어떻게 돌아가는지에 따라 다릅니다.

| 구성 | 프로토콜 | 호스트 / IP | 포트 |
|---|---|---|---|
| Corvus와 Docker 네트워크를 공유하는 컨테이너 안의 Jellyfin | `http` | 컨테이너 이름(예: `jellyfin`) | `8096` |
| `network_mode: host`로 실행하는 Jellyfin | `http` | `127.0.0.1` | `8096` |
| 다른 기기의 Jellyfin | `http` | 그 기기의 LAN IP | `8096` |

컨테이너 구성에서는 Corvus가 Jellyfin과 Docker 네트워크를 공유해야 합니다.
`corvus` 서비스에 그 네트워크를 추가하세요. 방법은
[Corvus를 다른 컨테이너와 연결하기](../getting-started/first-host.md#before-you-start)를
참고하세요. **호스트 / IP**에는 컨테이너 이름을, 포트에는 `8096`(공개한 포트가
아니라 Jellyfin이 컨테이너 **안에서** 수신하는 포트)을 넣습니다.

인증서를 발급하거나 업로드한 뒤 **HTTPS로 강제 이동**을 켜세요. Jellyfin
로그인과 API 토큰이 평문 HTTP로 오가면 안 됩니다. 아직 인증서가 없다면
[인증서](../proxy/certificates.md)를 참고하세요.

## 2. Jellyfin에 알려진 프록시(Known proxies) 설정하기

Jellyfin은 **대시보드 → 네트워킹**의 **알려진 프록시(Known proxies)**에
등록된 주소에서 온 `X-Forwarded-For` 등 전달 헤더만 신뢰합니다(자세한 내용은
[Jellyfin 리버스 프록시 문서](https://jellyfin.org/docs/general/post-install/networking/reverse-proxy/)
참고). 이 목록이 비어 있으면 모든 방문자가 Corvus 컨테이너(또는 게이트웨이
서버)의 주소로 보입니다. 그 주소가 LAN 대역이므로 Jellyfin은 인터넷
클라이언트도 로컬로 취급하고, 원격 비트레이트 제한과 원격 접속 판정이
동작하지 않게 됩니다.

**알려진 프록시**에 넣을 주소는 구성에 따라 다릅니다(Jellyfin은 단일 IP와
CIDR 대역을 모두 지원합니다).

| 구성 | 입력할 주소 |
|---|---|
| 공유 Docker 네트워크 | 해당 네트워크의 Corvus 컨테이너 주소, 또는 네트워크 서브넷(예: `172.18.0.0/16`) |
| 호스트 네트워크 | Docker 네트워크에서 Corvus 컨테이너 주소, 또는 그 네트워크의 서브넷 |
| 다른 기기 | Corvus 서버의 LAN 주소 |

설정을 저장한 뒤 **Jellyfin을 다시 시작**해야 변경 사항이 적용됩니다.

Corvus는 `X-Forwarded-For`를 검증된 단일 방문자 IP로 바꾸고 `X-Real-IP`도 같은
주소로 설정하므로, Jellyfin은 Corvus 주소가 아니라 실제 방문자를 봅니다.
자세한 내용은
[서비스가 받는 헤더](../proxy/proxy-hosts.md#what-your-service-receives)를
참고하세요.

## 3. WebSocket은 이미 동작합니다

Jellyfin 웹 클라이언트는 실시간 업데이트, 원격 제어, SyncPlay에 WebSocket을
사용합니다. 새 호스트에는 **WebSocket 지원**이 켜져 있으므로 따로 설정할 것이
없고, 업스트림 타임아웃을 비워 두면 유휴 연결이 1시간 동안 유지됩니다.
자세한 내용은 [전달 대상](../proxy/proxy-hosts.md#forward-targets)을
참고하세요.

Nginx Proxy Manager에서 가져온 호스트는 NPM의 설정을 유지하므로
**WebSocket 지원**이 켜져 있는지 확인하세요.

## 4. 호스트 전체에 켜면 안 되는 것

Jellyfin TV, 모바일, 데스크톱 앱은 브라우저 챌린지, Corvus 로그인 페이지, HTTP
Basic 인증을 통과할 수 없습니다. 이 호스트에 **공격 대응 모드**, **로그인
페이지**, **비밀번호 보호**, **접속 대기열**을 켜지 마세요. 앱이 연결에
실패합니다.

집 네트워크나 특정 국가에서만 접속하게 하고 싶다면 보안 규칙을 쓰세요.
[집 네트워크나 VPN에서만 허용](../security/rules.md)은 집 네트워크 밖의 모든
접속을 차단하고,
[내 국가의 방문자만 허용](../security/rules.md)은 국가 기준으로 같은 일을
합니다. 브라우저가 아닌 클라이언트도 챌린지를 통과할 수 없습니다. 자세한 내용은
[챌린지와 공격 대응 모드](../security/challenge.md)를 참고하세요.

## 5. 차단과 Rate Limit

라이브러리 페이지는 포스터와 배경 이미지를 한꺼번에 많이 불러오며, 누락된
아트워크 등으로 인해 그중 일부가 `404` 같은 `4xx`로 응답할 수 있습니다.
**트래픽 관제**에서 본인 라이브러리가 `4xx` 응답을 얼마나 내는지 확인하세요.

선택적 차단 설정 두 가지가 이 폭주에 걸릴 수 있으며, 각각 다른 조치가
필요합니다(자세한 내용은 [차단과 Rate Limit](../security/bans.md) 참고).

- **스캐너 의심 IP도 차단**: **스캐너 판정에서 뺄 호스트·경로**에 Jellyfin
  호스트를 추가하세요. 기본값으로 스캐너 판정은 `4xx` 응답 200회를 셉니다.
- **나쁜 행동 즉시 차단**: 위 스캐너 제외 목록은 여기에 적용되지 않습니다.
  기본값으로 **대상 상태 코드**에 `404`가 포함되어 있으며, IP·사이트당 60초
  동안 10회가 기준입니다. **대상 상태 코드**에서 `404`를 빼거나 기준을
  높이세요.

**Rate Limit 정책**을 연결한다면 **관찰 모드**로 시작하세요. 정책 기본값(초당
10회, 버스트 20)은 포스터 그리드에 비해 낮습니다.

## 6. 개인정보 참고

Jellyfin 클라이언트는 이미지나 스트림 URL 등의 쿼리 문자열에 API 키를 넣을 수
있습니다. Corvus 요청 로그는 세 가지 UTM 값을 제외하면 쿼리 문자열을 저장하지
않지만, 컨테이너 로그의 nginx 메시지에는 포함될 수 있습니다. 자세한 내용은
[컨테이너 로그 주의 사항](../operations/traffic.md#what-is-logged)을
참고하세요.

## 7. 제대로 됐는지 확인하기

집 밖 네트워크(또는 모바일 데이터)에서 Jellyfin에 접속해 로그인합니다. 그리고
두 곳을 확인합니다.

- Jellyfin **대시보드**(활성 기기 또는 활동 로그)에서 세션이 Corvus 주소가
  아니라 실제 공인 IP로 보입니다.
- Corvus의 **트래픽 관제**에서 요청 로그에 같은 실제 IP가 보입니다.
