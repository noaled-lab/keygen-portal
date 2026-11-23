# Keygen Portal

[Keygen Portal](https://github.com/keygen-sh/keygen-portal) 포크입니다. 포털을 Docker 이미지로 빌드해 배포할 수 있도록 `Dockerfile`과 이미지 빌드 워크플로를 추가했습니다.
원본 README는 [README.old.md](README.old.md)에 있습니다.

## 설정값

Vite 앱이라 설정값은 **빌드할 때** 이미지 안에 들어갑니다. 컨테이너 실행 시 환경변수로는 바꿀 수 없으므로, 값을 바꾸면 이미지를 다시 빌드해야 합니다.

| 변수 | 필수 | 예시 | 설명 |
|---|---|---|---|
| `VITE_KEYGEN_HOST` | O | `api.example.com` | Keygen API 호스트. 스킴 없이 적으면 `https://`가 붙습니다. |
| `VITE_KEYGEN_MODE` | O | `singleplayer` | API의 `KEYGEN_MODE`와 같은 값 |
| `VITE_KEYGEN_ACCOUNT_ID` | O | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` | API의 `KEYGEN_ACCOUNT_ID`와 같은 UUID (singleplayer) |
| `VITE_KEYGEN_VERSION` | O | `2026.01.01.1` | CI에서 이미지 태그로 자동 입력 |
| `VITE_KEYGEN_EDITION` | | `CE` | 생략하면 CE |

## 이미지 빌드 (GitHub Actions)

`master`에 push하거나 Actions에서 **Create and publish a Docker image**를 수동 실행하면 `ghcr.io/<owner>/<repo>`로 이미지를 올립니다.

- 태그: `latest`, `YYYY.MM.DD.<실행번호>`
- 플랫폼: `linux/amd64`

저장소 **Settings → Secrets and variables → Actions**에 아래 시크릿을 등록해야 합니다.

| 시크릿 | 빌드 인자 |
|---|---|
| `KEYGEN_HOST` | `VITE_KEYGEN_HOST` |
| `KEYGEN_MODE` | `VITE_KEYGEN_MODE` |
| `KEYGEN_ACCOUNT_ID` | `VITE_KEYGEN_ACCOUNT_ID` |
| `KEYGEN_EDITION` | `VITE_KEYGEN_EDITION` |

## 실행

이미지는 nginx로 정적 파일을 80번 포트에서 제공합니다. HTTPS는 앞단 리버스 프록시에서 처리합니다.

```bash
docker run -d -p 8080:80 ghcr.io/<owner>/<repo>:latest
```

## 로컬 개발

프로젝트 루트에 `.env`를 만듭니다.

```sh
VITE_KEYGEN_HOST=api.example.com
VITE_KEYGEN_MODE=singleplayer
VITE_KEYGEN_ACCOUNT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
VITE_KEYGEN_VERSION=dev
VITE_KEYGEN_EDITION=CE
```

```bash
pnpm install
pnpm dev
```

로컬에서 이미지를 직접 빌드하려면:

```bash
docker build -t keygen-portal \
  --build-arg VITE_KEYGEN_HOST=api.example.com \
  --build-arg VITE_KEYGEN_MODE=singleplayer \
  --build-arg VITE_KEYGEN_ACCOUNT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx \
  --build-arg VITE_KEYGEN_VERSION=local \
  .
```
