package dev.parkline;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class BookingController {
    private final BookingService service;

    BookingController(BookingService service) {
        this.service = service;
    }

    // Keep the database key separate from the cookie. This demo has no user accounts.
    private String owner(HttpSession session) {
        synchronized (session) {
            if (session.getAttribute("owner") == null)
                session.setAttribute("owner", UUID.randomUUID().toString());
            return (String) session.getAttribute("owner");
        }
    }

    @GetMapping("/slots")
    public List<BookingService.Slot> slots(@RequestParam("start") LocalDateTime start,
                                           @RequestParam("end") LocalDateTime end) {
        return service.availability(start, end);
    }

    @PostMapping(value = "/bookings", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public BookingService.Ticket book(@RequestBody BookingService.Request request, HttpSession session) {
        return service.reserve(owner(session), request);
    }

    @GetMapping("/bookings")
    public List<BookingService.Ticket> mine(HttpSession session) {
        return service.tickets(owner(session));
    }

    @DeleteMapping("/bookings/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable("id") String id, HttpSession session) {
        service.cancel(owner(session), id);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Map<String, String> invalid(IllegalArgumentException error) {
        return Map.of("message", error.getMessage());
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String, String>> rejected(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).body(Map.of("message", error.getReason()));
    }
}
