#!/usr/bin/env sh
# 青鸾Admin 一键启动（演示模式：内置数据库自动建库，含演示数据）。
# 前置：已安装 JDK 21（java -version 确认）。
cd "$(dirname "$0")/server" || exit 1
./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
