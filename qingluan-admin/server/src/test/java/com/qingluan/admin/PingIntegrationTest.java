package com.qingluan.admin;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

/** 集成测试门禁的骨架：上下文能起、探针能通。后续逐条对契约断言在此扩展。 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:admintest;MODE=MySQL;DATABASE_TO_LOWER=TRUE",
        /* 口令文件隔离：bootstrap 发放写在 target/，不污染 demo 服务器的 data/ ——
           漏配的测试类会把 mem 库的随机口令写进 data/admin-password.txt（二次咬人实录） */
        "admin.password-file=target/admin-password.txt",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.flyway.enabled=true"
})
@AutoConfigureMockMvc
class PingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void healthEndpointRespondsOk() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
    }
}
