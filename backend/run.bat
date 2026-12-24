@echo off
chcp 65001 >nul
echo [PokeVault] Building backend JAR...
call mvn -q package -DskipTests
if errorlevel 1 exit /b 1
echo [PokeVault] Starting backend on http://localhost:8080 ...
java -jar target\pokevault-backend.jar %*
