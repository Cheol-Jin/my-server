# my-server

내 PC를 서버로 써 보는 학습용 프로젝트입니다. Node.js(Express) 백엔드가 Oracle DB에 메모를 저장하고, 같은 서버가 메모 웹 화면도 제공합니다.

## 구성

| 파일 | 역할 |
|---|---|
| `server.js` | Express 서버, 메모 API, 입력 검사 |
| `db.js` | Oracle 연결 풀, SQL 실행, `memos` 테이블 자동 생성 |
| `public/index.html` | 메모 웹 화면 |
| `sql/01_create_user.sql`, `setup-db.ps1` | 앱 전용 DB 계정(`memo_app`) 만들기 |
| `change-admin-password.ps1` | Oracle 관리자 계정 비밀번호 바꾸기 |

## 필요한 것

- Node.js 20.12 이상 (`.env`를 읽는 `process.loadEnvFile()` 사용)
- Windows에 설치한 Oracle Database Free (26ai). 기본 접속 주소는 `localhost:1521/FREEPDB1`입니다.

## 실행 방법

```powershell
npm install
copy .env.example .env      # .env를 열어 DB_PASSWORD에 memo_app 계정 비밀번호를 정해 적기
pwsh -ExecutionPolicy Bypass -File .\setup-db.ps1   # 처음 한 번: memo_app 계정 만들기
npm start
```

브라우저에서 `http://localhost:3000`을 열면 메모 화면이 나옵니다.

`setup-db.ps1`은 Oracle을 설치한 Windows 사용자의 OS 인증(`/ as sysdba`)으로 접속하므로 관리자 비밀번호를 묻지 않습니다. 컴퓨터 이름에 한글이 들어 있으면 Oracle 설치가 실패할 수 있으니, 영문 이름으로 바꾼 뒤 설치하세요.

## 테스트

```powershell
npm test
```

서버를 3100번 포트로 띄워 실제 DB에 메모를 만들고, 조회하고, 수정하고, 삭제해 봅니다. 테스트가 만든 메모는 끝나면 지웁니다.
GitHub에 push하면 GitHub Actions가 Oracle 컨테이너를 띄워 같은 테스트를 실행합니다(`.github/workflows/ci.yml`).

## API

| 요청 | 하는 일 | 응답 |
|---|---|---|
| `GET /api/memos` | 전체 목록 (최신순) | 200 |
| `GET /api/memos/:id` | 하나 조회 | 200, 없으면 404 |
| `POST /api/memos` | 만들기 `{ "content": "..." }` | 201, 검사 실패 시 400 |
| `PUT /api/memos/:id` | 수정 `{ "content": "..." }` | 200, 400, 404 |
| `DELETE /api/memos/:id` | 삭제 | 204, 없으면 404 |

메모는 1000자까지 저장할 수 있습니다.
