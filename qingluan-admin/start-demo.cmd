@echo off
rem QingluanAdmin one-click demo start (embedded DB auto-init, demo data).
rem Server requires JDK 21. Global JAVA_HOME may point to JDK 17 (used by
rem other projects), so this script re-points JAVA_HOME inside its own
rem process only; the system environment variable is not touched.
rem NOTE: keep this file ASCII-only with CRLF endings - cmd.exe parses
rem batch files in the OEM codepage and mis-reads UTF-8 Chinese.
for /d %%D in ("%~dp0server\tools\jdk-21*" "C:\Program Files\Eclipse Adoptium\jdk-21*") do set "JAVA_HOME=%%~D"
if not defined JAVA_HOME (
  echo [qingluan-admin] JDK 21 not found. Install Temurin 21, or unzip a JDK into server\tools\jdk-21*
  pause
  exit /b 1
)
echo [qingluan-admin] Using JDK: %JAVA_HOME%
cd /d "%~dp0server"
call mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=demo
if errorlevel 1 pause
