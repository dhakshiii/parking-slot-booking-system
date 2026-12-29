package dev.parkline;

import java.time.LocalDateTime;
import java.util.UUID;
import jakarta.persistence.*;

@Entity
@Table(indexes = {
    @Index(name = "idx_slot_window", columnList = "slot_code,cancelled,starts_at,ends_at"),
    @Index(name = "idx_owner", columnList = "owner_id")
})
class Booking {
    @Id @Column(length = 36) String id;
    @Column(name = "owner_id", length = 36, nullable = false) String ownerId;
    @Column(name = "slot_code", nullable = false) String slotCode;
    String vehicle;
    @Column(name = "starts_at", nullable = false) LocalDateTime startsAt;
    @Column(name = "ends_at", nullable = false) LocalDateTime endsAt;
    int total;
    boolean cancelled;

    protected Booking() {}

    Booking(String owner, String slot, String vehicle, LocalDateTime start, LocalDateTime end, int total) {
        this.id = UUID.randomUUID().toString();
        this.ownerId = owner;
        this.slotCode = slot;
        this.vehicle = vehicle;
        this.startsAt = start;
        this.endsAt = end;
        this.total = total;
    }
}
