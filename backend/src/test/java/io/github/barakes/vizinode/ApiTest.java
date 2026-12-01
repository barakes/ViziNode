package io.github.barakes.vizinode;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import io.github.barakes.vizinode.shares.ShareRepository;
import io.github.barakes.vizinode.stats.AttemptRepository;

/** The whole API through real HTTP requests, against a real (temporary) PostgreSQL. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class ApiTest {

    private static final AtomicInteger NEXT_ADDRESS = new AtomicInteger(1);

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private AttemptRepository attempts;

    @Autowired
    private ShareRepository shares;

    private MockMvc mvc;
    private String address;

    @BeforeEach
    void setUp() {
        attempts.deleteAll();
        shares.deleteAll();
        mvc = MockMvcBuilders.webAppContextSetup(context).build();
        // Each test from its own address, so the limits of one test don't reach the next.
        address = "203.0.113." + NEXT_ADDRESS.getAndIncrement();
    }

    private MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body).header("CF-Connecting-IP", address);
    }

    private void answer(String questionId, boolean correct, String answer) throws Exception {
        mvc.perform(json(post("/api/attempts"),
                        "{\"questionId\":\"" + questionId + "\",\"correct\":" + correct + ",\"answer\":\"" + answer + "\"}"))
                .andExpect(status().isNoContent());
    }

    private String statsBody() throws Exception {
        return mvc.perform(get("/api/stats").header("X-Admin-Token", "test-admin-token"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    // --- Statistics ---

    @Test
    void answersAreCountedAndTheCommonWrongAnswerIsFound() throws Exception {
        answer("count-rises", true, "2");
        answer("count-rises", false, "3");
        answer("count-rises", false, "3");
        answer("count-rises", false, "4");
        String body = statsBody();
        assertTrue(body.contains("\"questionId\":\"count-rises\""), body);
        assertTrue(body.contains("\"attempts\":4"), body);
        assertTrue(body.contains("\"rightPercent\":25"), body);
        assertTrue(body.contains("\"commonWrongAnswer\":\"3\""), body);
        assertTrue(body.contains("\"commonWrongTimes\":2"), body);
    }

    @Test
    void theSameChainWrittenDifferentlyCountsAsOneAnswer() throws Exception {
        answer("double-nodes", false, "1,1 ,2");
        answer("double-nodes", false, "1, 1, 2");
        assertTrue(statsBody().contains("\"commonWrongAnswer\":\"1, 1, 2\",\"commonWrongTimes\":2"));
    }

    @Test
    void onlyNumbersAreKeptAsAnswers() throws Exception {
        mvc.perform(json(post("/api/attempts"), "{\"questionId\":\"count-rises\",\"correct\":false,\"answer\":\"<script>\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/attempts"), "{\"questionId\":\"Not An Id!\",\"correct\":false,\"answer\":\"3\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/attempts"), "{\"questionId\":\"count-rises\",\"answer\":\"3\"}"))
                .andExpect(status().isBadRequest());
        assertEquals(0, attempts.count());
    }

    @Test
    void theStatisticsNeedTheToken() throws Exception {
        mvc.perform(get("/api/stats")).andExpect(status().isNotFound());
        mvc.perform(get("/api/stats").header("X-Admin-Token", "a guess")).andExpect(status().isNotFound());
    }

    @Test
    void tooManyAnswersFromOneAddressIs429() throws Exception {
        for (int i = 0; i < 120; i++) {
            answer("sum-even", true, "18");
        }
        mvc.perform(json(post("/api/attempts"), "{\"questionId\":\"sum-even\",\"correct\":true,\"answer\":\"18\"}"))
                .andExpect(status().isTooManyRequests());
    }

    // --- Shares ---

    private String share(String body) throws Exception {
        String response = mvc.perform(json(post("/api/shares"), body))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return response.replaceAll(".*\"code\":\"([A-Za-z0-9]+)\".*", "$1");
    }

    @Test
    void aSharedExampleComesBackTheSame() throws Exception {
        String code = share("{\"operationId\":\"deleteValue\",\"chain\":[3,7,2],\"x\":7}");
        assertEquals(8, code.length());
        String body = mvc.perform(get("/api/shares/" + code))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertEquals("{\"operationId\":\"deleteValue\",\"chain\":[3,7,2],\"x\":7,\"k\":null,\"chain2\":null,\"structure\":\"chain\",\"tree\":null,\"text\":null}", body);
    }

    @Test
    void anEmptyChainAndNoXAreFine() throws Exception {
        String code = share("{\"operationId\":\"count\",\"chain\":[]}");
        String body = mvc.perform(get("/api/shares/" + code)).andReturn().getResponse().getContentAsString();
        assertEquals("{\"operationId\":\"count\",\"chain\":[],\"x\":null,\"k\":null,\"chain2\":null,\"structure\":\"chain\",\"tree\":null,\"text\":null}", body);
    }

    @Test
    void aPlaceInTheChainComesBackToo() throws Exception {
        String code = share("{\"operationId\":\"insertAt\",\"chain\":[3,7,2],\"x\":4,\"k\":2}");
        String body = mvc.perform(get("/api/shares/" + code)).andReturn().getResponse().getContentAsString();
        assertEquals("{\"operationId\":\"insertAt\",\"chain\":[3,7,2],\"x\":4,\"k\":2,\"chain2\":null,\"structure\":\"chain\",\"tree\":null,\"text\":null}", body);
    }

    @Test
    void aSecondChainComesBackToo() throws Exception {
        String code = share("{\"operationId\":\"merge\",\"chain\":[2,5,9],\"chain2\":[1,4]}");
        String body = mvc.perform(get("/api/shares/" + code)).andReturn().getResponse().getContentAsString();
        assertEquals("{\"operationId\":\"merge\",\"chain\":[2,5,9],\"x\":null,\"k\":null,\"chain2\":[1,4],\"structure\":\"chain\",\"tree\":null,\"text\":null}", body);
        String empty = share("{\"operationId\":\"concat\",\"chain\":[3],\"chain2\":[]}");
        assertTrue(mvc.perform(get("/api/shares/" + empty)).andReturn().getResponse().getContentAsString()
                .contains("\"chain2\":[]"));
    }

    @Test
    void aTreeComesBackWithItsNulls() throws Exception {
        String code = share("{\"operationId\":\"height\",\"chain\":[],\"structure\":\"tree\",\"tree\":[5,3,8,null,4]}");
        String body = mvc.perform(get("/api/shares/" + code)).andReturn().getResponse().getContentAsString();
        assertEquals("{\"operationId\":\"height\",\"chain\":[],\"x\":null,\"k\":null,\"chain2\":null,"
                + "\"structure\":\"tree\",\"tree\":[5,3,8,null,4],\"text\":null}", body);
    }

    @Test
    void onlyTreesTheToolCanDraw() throws Exception {
        String sixteen = "[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]";
        for (String body : new String[] {
                "{\"operationId\":\"count\",\"chain\":[],\"structure\":\"tree\",\"tree\":" + sixteen + "}",
                "{\"operationId\":\"count\",\"chain\":[],\"structure\":\"tree\",\"tree\":[null,3]}",
                "{\"operationId\":\"count\",\"chain\":[],\"structure\":\"tree\",\"tree\":[5,1000]}",
                "{\"operationId\":\"count\",\"chain\":[],\"structure\":\"tree\"}",
                "{\"operationId\":\"count\",\"chain\":[1],\"tree\":[5]}",
                "{\"operationId\":\"count\",\"chain\":[],\"structure\":\"graph\",\"tree\":[5]}"}) {
            mvc.perform(json(post("/api/shares"), body)).andExpect(status().isBadRequest());
        }
        assertEquals(0, shares.count());
    }

    @Test
    void stacksQueuesAndBrackets() throws Exception {
        String code = share("{\"operationId\":\"merge\",\"chain\":[1,4],\"chain2\":[2],\"structure\":\"queue\"}");
        String body = mvc.perform(get("/api/shares/" + code)).andReturn().getResponse().getContentAsString();
        assertTrue(body.contains("\"structure\":\"queue\"") && body.contains("\"chain2\":[2]"));
        code = share("{\"operationId\":\"balanced\",\"chain\":[],\"structure\":\"stack\",\"text\":\"([]{})\"}");
        body = mvc.perform(get("/api/shares/" + code)).andReturn().getResponse().getContentAsString();
        assertTrue(body.endsWith("\"text\":\"([]{})\"}"));
    }

    @Test
    void onlyBracketsAndOnlyOnAStack() throws Exception {
        for (String body : new String[] {
                "{\"operationId\":\"balanced\",\"chain\":[],\"structure\":\"stack\",\"text\":\"(a)\"}",
                "{\"operationId\":\"balanced\",\"chain\":[],\"structure\":\"stack\",\"text\":\"(((((((((((((\"}",
                "{\"operationId\":\"balanced\",\"chain\":[],\"structure\":\"queue\",\"text\":\"()\"}"}) {
            mvc.perform(json(post("/api/shares"), body)).andExpect(status().isBadRequest());
        }
        assertEquals(0, shares.count());
    }

    @Test
    void everyShareGetsItsOwnCode() throws Exception {
        String body = "{\"operationId\":\"reverse\",\"chain\":[1,2]}";
        assertNotEquals(share(body), share(body));
    }

    @Test
    void onlyChainsTheToolCanDraw() throws Exception {
        mvc.perform(json(post("/api/shares"), "{\"operationId\":\"reverse\",\"chain\":[1,2,3,4,5,6,7,8,9]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/shares"), "{\"operationId\":\"reverse\",\"chain\":[1000]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/shares"), "{\"operationId\":\"drop table\",\"chain\":[1]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/shares"), "{\"operationId\":\"insertFirst\",\"chain\":[1],\"x\":5000}"))
                .andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/shares"), "{\"operationId\":\"insertAt\",\"chain\":[1,2],\"x\":5,\"k\":3}"))
                .andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/shares"), "{\"operationId\":\"insertAt\",\"chain\":[1,2],\"x\":5,\"k\":-1}"))
                .andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/shares"), "{\"operationId\":\"merge\",\"chain\":[1],\"chain2\":[1,2,3,4,5,6,7,8,9]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/shares"), "{\"operationId\":\"merge\",\"chain\":[1],\"chain2\":[1000]}"))
                .andExpect(status().isBadRequest());
        assertEquals(0, shares.count());
    }

    @Test
    void anUnknownCodeIs404() throws Exception {
        mvc.perform(get("/api/shares/Abc23456")).andExpect(status().isNotFound());
        mvc.perform(get("/api/shares/not-a-code!")).andExpect(status().isNotFound());
    }

    // --- Who may call the API from a browser ---

    @Test
    void onlyThePagesOwnAddressMayCallFromABrowser() throws Exception {
        mvc.perform(options("/api/shares").header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
        mvc.perform(options("/api/shares").header("Origin", "https://evil.example")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden());
    }
}
