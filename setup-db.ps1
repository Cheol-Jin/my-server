# 백엔드 전용 DB 계정(memo_app)을 만드는 스크립트 - 처음에 한 번만 실행
# Oracle을 설치한 Windows 사용자로 실행하면 OS 인증(/ as sysdba)으로 접속하므로
# SYSTEM 비밀번호를 입력할 필요가 없습니다.

$envLine = Get-Content "$PSScriptRoot\.env" | Where-Object { $_ -match '^DB_PASSWORD=' }
$appPassword = $envLine -replace '^DB_PASSWORD=', ''
if (-not $appPassword) { Write-Error '.env의 DB_PASSWORD가 비어 있습니다'; exit 1 }

$sqlplus = "C:\app\$env:USERNAME\product\26ai\dbhomeFree\bin\sqlplus.exe"
$env:ORACLE_SID = 'FREE'

& $sqlplus -L -S '/ as sysdba' "@$PSScriptRoot\sql\01_create_user.sql" $appPassword
