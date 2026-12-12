@echo off
rem 青鸾Admin 一键启动（演示模式：内置数据库自动建库，含演示数据）。
rem 前置：已安装 JDK 21（java -version 确认）。
cd /d "%~dp0server"
call mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=demo
