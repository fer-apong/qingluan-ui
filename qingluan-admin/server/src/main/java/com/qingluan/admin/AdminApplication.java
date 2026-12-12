package com.qingluan.admin;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.net.InetSocketAddress;
import java.net.ServerSocket;

/**
 * 青鸾Admin 服务端入口。
 *
 * <p>运行形态三层（体验 / 开发 / 交付）由 Spring profile 承载：demo 为默认
 * profile（内置 H2 自动建库灌演示种子），prod 为交付形态（外接正式库）。
 * 启动自检见 {@link com.qingluan.admin.bootstrap.StartupCheckRunner}。
 */
@SpringBootApplication
public class AdminApplication {

    public static void main(String[] args) {
        precheckPort(portOf(args));
        SpringApplication.run(AdminApplication.class, args);
    }

    /** 启动参数 / 系统属性里的端口；都没给就取默认 8090。 */
    private static int portOf(String[] args) {
        for (String arg : args) {
            if (arg.startsWith("--server.port=")) {
                return parsePort(arg.substring("--server.port=".length()));
            }
        }
        return parsePort(System.getProperty("server.port", "8090"));
    }

    private static int parsePort(String value) {
        try {
            return Integer.parseInt(value);
        } catch (NumberFormatException e) {
            return 8090;
        }
    }

    /** 端口预检：绑定失败就在中文报错里给修法，不让新手对着英文堆栈发呆。 */
    private static void precheckPort(int port) {
        try (ServerSocket socket = new ServerSocket()) {
            socket.bind(new InetSocketAddress(port));
        } catch (Exception e) {
            System.err.println("==============================================");
            System.err.println(" 启动失败：端口 " + port + " 已被其他程序占用。");
            System.err.println(" 修法：");
            System.err.println("   ① 换端口：启动参数加 --server.port=其他端口；或");
            System.err.println("   ② 改 server/src/main/resources/application.yml 的 server.port；");
            System.err.println("   ③ 或停掉占用该端口的程序（netstat -ano | findstr :" + port + " 查占用者）。");
            System.err.println("==============================================");
            System.exit(1);
        }
    }
}
