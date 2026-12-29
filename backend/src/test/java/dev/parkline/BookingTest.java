package dev.parkline;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.time.*;
import java.util.concurrent.*;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;
import com.fasterxml.jackson.databind.ObjectMapper;

@SpringBootTest(properties = "parkline.demo=false")
@AutoConfigureMockMvc
class BookingTest {
    @Autowired BookingService service;
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired Clock clock;

    private LocalDateTime tomorrow() {
        return LocalDate.now(clock).plusDays(1).atTime(10, 0);
    }

    @Test void roundsUpAndValidates() {
        var start = tomorrow();
        var now = start.minusDays(1);
        assertEquals(1, Pricing.billableHours(start, start.plusHours(1), now));
        assertEquals(2, Pricing.billableHours(start, start.plusMinutes(61), now));
        assertEquals("TN00AB1234", Pricing.vehicle("tn 00-ab 1234"));
        assertEquals("24BH0001AA", Pricing.vehicle("24 BH 0001 AA"));
        assertThrows(IllegalArgumentException.class, () -> Pricing.vehicle("123"));
        assertThrows(IllegalArgumentException.class, () -> Pricing.billableHours(start, start, now));
        assertThrows(IllegalArgumentException.class, () -> Pricing.billableHours(start, start.plusHours(13), now));
        assertThrows(IllegalArgumentException.class, () -> Pricing.billableHours(start, start.plusHours(1), start.plusMinutes(1)));
    }

    @Test void lifecycleAndIsolation() throws Exception {
        var start = tomorrow();
        var end = start.plusMinutes(90);
        var browser = new MockHttpSession();
        var payload = json.writeValueAsString(new BookingService.Request("B06", "TN 00 AB 1234", start, end));
        var response = mvc.perform(post("/api/bookings").session(browser)
                .contentType("application/json").content(payload))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.total").value(120))
            .andExpect(jsonPath("$.vehicle").value("TN00AB1234")).andReturn();
        var id = json.readTree(response.getResponse().getContentAsString()).get("id").asText();
        mvc.perform(get("/api/bookings")).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(delete("/api/bookings/" + id)).andExpect(status().isNotFound());
        mvc.perform(post("/api/bookings").contentType("application/json").content(payload))
            .andExpect(status().isConflict());
        assertFalse(free("B06", start.minusMinutes(5), start.plusMinutes(1)));
        assertTrue(free("B06", end, end.plusHours(1)));
        mvc.perform(delete("/api/bookings/" + id).session(browser)).andExpect(status().isNoContent());
        mvc.perform(get("/api/bookings").session(browser)).andExpect(jsonPath("$[0].cancelled").value(true));
        assertTrue(free("B06", start, end));
    }

    private boolean free(String code, LocalDateTime start, LocalDateTime end) {
        return service.availability(start, end).stream().filter(s -> s.code().equals(code))
                .findFirst().orElseThrow().available();
    }

    @Test void invalidInputReturnsBadRequest() throws Exception {
        mvc.perform(post("/api/bookings").contentType("application/json")
                .content("{\"slot\":\"A01\",\"vehicle\":\"bad\"}")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/slots").param("start", tomorrow().toString())
                .param("end", tomorrow().toString())).andExpect(status().isBadRequest());
    }

    @Test void twoWritersYieldOneTicketAndOneConflict() throws Exception {
        var start = tomorrow();
        var request = new BookingService.Request("A01", "TN00AB1234", start, start.plusHours(1));
        var gate = new CyclicBarrier(2);
        var pool = Executors.newFixedThreadPool(2);
        Callable<Integer> compete = () -> {
            gate.await(5, TimeUnit.SECONDS);
            try {
                service.reserve(Thread.currentThread().getName(), request);
                return 201;
            } catch (ResponseStatusException ex) {
                return ex.getStatusCode().value();
            }
        };
        try {
            var left = pool.submit(compete);
            var right = pool.submit(compete);
            var codes = Stream.of(left.get(10, TimeUnit.SECONDS), right.get(10, TimeUnit.SECONDS)).sorted().toList();
            assertEquals(java.util.List.of(201, 409), codes);
        } finally {
            pool.shutdownNow();
        }
    }
}
