package dev.parkline;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;

@Entity
class ParkingSlot {
    @Id String code;
    String category;
    int hourlyRate;

    protected ParkingSlot() {}

    ParkingSlot(String code, String category, int hourlyRate) {
        this.code = code;
        this.category = category;
        this.hourlyRate = hourlyRate;
    }
}
