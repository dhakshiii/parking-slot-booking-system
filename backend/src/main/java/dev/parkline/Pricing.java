package dev.parkline;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Locale;

/** The garage uses local India time and whole rupees. */
public final class Pricing {
    private Pricing() {}

    public static int billableHours(LocalDateTime start, LocalDateTime end, LocalDateTime now) {
        if (start == null || end == null || !start.isBefore(end))
            throw new IllegalArgumentException("Choose an end time after arrival.");
        if (start.isBefore(now) || start.isAfter(now.plusDays(30)))
            throw new IllegalArgumentException("Choose an arrival in the next 30 days.");
        if (start.getSecond() != 0 || end.getSecond() != 0 || start.getNano() != 0 || end.getNano() != 0)
            throw new IllegalArgumentException("Use whole minutes.");
        long minutes = Duration.between(start, end).toMinutes();
        if (minutes > 720)
            throw new IllegalArgumentException("The maximum stay is 12 hours.");
        return (int) ((minutes + 59) / 60);
    }

    public static String vehicle(String input) {
        String plate = input == null ? "" : input.replaceAll("[ -]", "").toUpperCase(Locale.ROOT);
        if (!plate.matches("[A-Z]{2}[0-9]{2}[A-Z]{1,3}[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2}"))
            throw new IllegalArgumentException("Use a vehicle number like TN 00 AB 1234 or 24 BH 0001 AA.");
        return plate;
    }
}
