package com.skillpath.util;

/** Thrown by the JSON parser when the text is not valid JSON. */
public class JsonException extends RuntimeException {
    private static final long serialVersionUID = 1L;

    public JsonException(String message) {
        super(message);
    }
}
