# Oracle 관리자 계정(SYS, SYSTEM, PDBADMIN) 비밀번호를 바꾸는 스크립트
# 지금 비밀번호는 필요 없습니다. Oracle을 설치한 Windows 사용자로 OS 인증(/ as sysdba) 접속합니다.
# 새 비밀번호는 화면에 표시되지 않고, 명령줄이나 파일에도 남지 않습니다.

$sqlplus = "C:\app\$env:USERNAME\product\26ai\dbhomeFree\bin\sqlplus.exe"
$env:ORACLE_SID = 'FREE'

function Read-Plain($prompt) {
  $secure = Read-Host $prompt -AsSecureString
  [Runtime.InteropServices.Marshal]::PtrToStringBSTR(
    [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
}

$pw1 = Read-Plain '새 비밀번호'
$pw2 = Read-Plain '새 비밀번호 확인'

if ($pw1 -ne $pw2) { Write-Host '두 비밀번호가 다릅니다. 다시 실행하세요.' -ForegroundColor Red; exit 1 }
if ($pw1.Length -lt 8) { Write-Host '8자 이상으로 정하세요.' -ForegroundColor Red; exit 1 }
if ($pw1 -notmatch '^[A-Za-z0-9_#$]+$') {
  Write-Host '영문, 숫자, _ # $ 만 쓸 수 있습니다. (@ " / 같은 문자는 접속 명령에서 문제를 일으킵니다)' -ForegroundColor Red
  exit 1
}

# 비밀번호는 표준 입력으로만 sqlplus에 전달 (명령줄 인자에 남지 않게)
@"
WHENEVER SQLERROR EXIT FAILURE
SET FEEDBACK OFF
ALTER USER SYS IDENTIFIED BY "$pw1";
ALTER USER SYSTEM IDENTIFIED BY "$pw1";
ALTER SESSION SET CONTAINER = FREEPDB1;
ALTER USER PDBADMIN IDENTIFIED BY "$pw1";
PROMPT OK
EXIT
"@ | & $sqlplus -L -S '/ as sysdba' | Tee-Object -Variable out | Out-Null

# 오류가 나면 ORA-/SP2- 메시지만 보여 줌 (비밀번호가 든 SQL 문장은 출력하지 않음)
$out | Where-Object { $_ -match '^(ORA|SP2)-' } | ForEach-Object { Write-Host $_ -ForegroundColor Yellow }

if ($LASTEXITCODE -eq 0) {
  Write-Host 'SYS, SYSTEM, PDBADMIN 비밀번호를 바꿨습니다.' -ForegroundColor Green
  Write-Host '확인: sqlplus system@localhost:1521/FREEPDB1 실행 후 새 비밀번호 입력'
} else {
  Write-Host "비밀번호 변경 실패 (sqlplus 종료 코드 $LASTEXITCODE)" -ForegroundColor Red
}
