package dev.parkline;

import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;

interface SlotRepository extends JpaRepository<ParkingSlot, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from ParkingSlot s where s.code = ?1")
    Optional<ParkingSlot> lockByCode(String code);
}
