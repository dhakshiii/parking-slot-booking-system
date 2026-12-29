package dev.parkline;

import java.time.*;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.beans.factory.annotation.Value;

@SpringBootApplication
public class ParklineApplication {
    public static void main(String[] args) {
        SpringApplication.run(ParklineApplication.class, args);
    }

    @Bean
    Clock clock() {
        return Clock.system(ZoneId.of("Asia/Kolkata"));
    }

    @Bean
    CommandLineRunner openGarage(SlotRepository slots, BookingRepository bookings, Clock clock,
                                 @Value("${parkline.demo}") boolean demo) {
        return args -> {
            if (slots.count() != 0) return;
            for (String row : new String[]{"A", "B"}) {
                for (int i = 1; i <= 6; i++) {
                    boolean ev = i == 6;
                    slots.save(new ParkingSlot(row + "0" + i, ev ? "EV" : "Standard", ev ? 60 : 40));
                }
            }
            if (demo) {
                var start = LocalDateTime.now(clock).withSecond(0).withNano(0);
                for (String code : new String[]{"A02", "A05", "B03"})
                    bookings.save(new Booking("demo", code, "SAMPLE", start, start.plusHours(6), 240));
            }
        };
    }
}
