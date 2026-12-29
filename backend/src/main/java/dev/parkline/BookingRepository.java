package dev.parkline;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;

interface BookingRepository extends JpaRepository<Booking, String> {
    // Half-open intervals let the next driver arrive at this driver's departure time.
    @Query("""
        select distinct b.slotCode from Booking b
        where b.cancelled = false and b.startsAt < ?2 and b.endsAt > ?1
        """)
    Set<String> occupied(LocalDateTime start, LocalDateTime end);

    @Query("""
        select count(b) from Booking b where b.slotCode = ?1 and b.cancelled = false
        and b.startsAt < ?3 and b.endsAt > ?2
        """)
    long overlapping(String slot, LocalDateTime start, LocalDateTime end);

    List<Booking> findByOwnerIdOrderByStartsAtDesc(String ownerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Booking b where b.id = ?1 and b.ownerId = ?2")
    Optional<Booking> lockOwned(String id, String owner);
}
