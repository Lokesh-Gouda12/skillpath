package com.skillpath.util;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

public final class Times {
    private Times() {}

    /** Current time in UTC without a zone attached (works the same on H2 and PostgreSQL). */
    public static LocalDateTime now() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }
}
