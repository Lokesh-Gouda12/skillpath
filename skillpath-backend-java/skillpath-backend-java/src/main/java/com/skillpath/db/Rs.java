package com.skillpath.db;

import com.skillpath.util.Json;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** Small helpers for reading columns that can be NULL, and lists stored as JSON text. */
public final class Rs {
    private Rs() {}

    public static Integer intOrNull(ResultSet rs, String col) throws SQLException {
        int v = rs.getInt(col);
        return rs.wasNull() ? null : v;
    }

    public static Double doubleOrNull(ResultSet rs, String col) throws SQLException {
        double v = rs.getDouble(col);
        return rs.wasNull() ? null : v;
    }

    public static LocalDateTime time(ResultSet rs, String col) throws SQLException {
        return rs.getObject(col, LocalDateTime.class);
    }

    /** Reads a column holding JSON like ["a","b"] as a List of Strings. */
    public static List<String> stringList(ResultSet rs, String col) throws SQLException {
        List<String> out = new ArrayList<>();
        String json = rs.getString(col);
        if (json == null || json.isBlank()) return out;
        for (Object o : (List<?>) Json.parse(json)) out.add(String.valueOf(o));
        return out;
    }

    /** Reads a column holding JSON like [1,2,3] as a List of Integers. */
    public static List<Integer> intList(ResultSet rs, String col) throws SQLException {
        List<Integer> out = new ArrayList<>();
        String json = rs.getString(col);
        if (json == null || json.isBlank()) return out;
        for (Object o : (List<?>) Json.parse(json)) out.add(((Number) o).intValue());
        return out;
    }

    public static List<Object> objectList(ResultSet rs, String col) throws SQLException {
        String json = rs.getString(col);
        if (json == null || json.isBlank()) return new ArrayList<>();
        @SuppressWarnings("unchecked")
        List<Object> list = (List<Object>) Json.parse(json);
        return list;
    }
}
