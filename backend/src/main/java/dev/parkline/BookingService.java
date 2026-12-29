package dev.parkline;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BookingService {
    public record Slot(String code, String category, int hourlyRate, boolean available) {}
    public record Request(String slot, String vehicle, LocalDateTime start, LocalDateTime end) {}
    public record Ticket(String id, String slot, String vehicle, LocalDateTime start,
                         LocalDateTime end, int total, boolean cancelled) {
        static Ticket of(Booking b) {
            return new Ticket(b.id, b.slotCode, b.vehicle, b.startsAt, b.endsAt, b.total, b.cancelled);
        }
    }

    private final SlotRepository slots;
    private final BookingRepository bookings;
    private final Clock clock;

    BookingService(SlotRepository slots, BookingRepository bookings, Clock clock) {
        this.slots = slots;
        this.bookings = bookings;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<Slot> availability(LocalDateTime start, LocalDateTime end) {
        Pricing.billableHours(start, end, LocalDateTime.now(clock));
        var busy = bookings.occupied(start, end);
        return slots.findAll(Sort.by("code")).stream()
            .map(s -> new Slot(s.code, s.category, s.hourlyRate, !busy.contains(s.code))).toList();
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Ticket reserve(String owner, Request request) {
        if (request.slot() == null || request.slot().isBlank())
            throw new IllegalArgumentException("Select a space.");
        String vehicle = Pricing.vehicle(request.vehicle());
        // Serialize writers per space. A request that waited must recheck after acquiring this lock.
        var slot = slots.lockByCode(request.slot()).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown parking space."));
        int hours = Pricing.billableHours(request.start(), request.end(), LocalDateTime.now(clock));
        if (bookings.overlapping(slot.code, request.start(), request.end()) > 0)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Space just taken. Choose another space.");
        Booking b = new Booking(owner, slot.code, vehicle, request.start(), request.end(), hours * slot.hourlyRate);
        return Ticket.of(bookings.save(b));
    }

    @Transactional(readOnly = true)
    public List<Ticket> tickets(String owner) {
        return bookings.findByOwnerIdOrderByStartsAtDesc(owner).stream().map(Ticket::of).toList();
    }

    @Transactional
    public void cancel(String owner, String id) {
        var b = bookings.lockOwned(id, owner).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."));
        if (b.cancelled) return;
        if (!b.startsAt.isAfter(LocalDateTime.now(clock)))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only future bookings can be cancelled.");
        b.cancelled = true;
    }
}
