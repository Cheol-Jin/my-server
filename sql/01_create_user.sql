-- Oracle 설치 후 한 번만 실행: 백엔드 전용 DB 계정 만들기
-- 직접 실행하지 말고 setup-db.ps1로 실행하세요. (.env의 DB_PASSWORD를 &1로 넘겨 줍니다)

WHENEVER SQLERROR EXIT FAILURE
SET VERIFY OFF

-- 관리자(sysdba)로 접속하면 전체 DB(CDB)에 붙으므로, 앱용 DB인 FREEPDB1로 이동
ALTER SESSION SET CONTAINER = FREEPDB1;

CREATE USER memo_app IDENTIFIED BY "&1";

-- 접속, 테이블 만들기 권한과 저장 공간
-- (CREATE SEQUENCE: id 자동 번호(IDENTITY) 컬럼이 내부적으로 시퀀스를 만들기 때문에 필요)
GRANT CREATE SESSION, CREATE TABLE, CREATE SEQUENCE TO memo_app;
ALTER USER memo_app QUOTA 100M ON USERS;

PROMPT memo_app 계정을 만들었습니다.
EXIT
