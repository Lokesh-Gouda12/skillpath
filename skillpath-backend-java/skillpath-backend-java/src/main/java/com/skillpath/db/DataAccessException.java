package com.skillpath.db;

/** Wraps SQLException so the rest of the code does not need try/catch around every query. */
public class DataAccessException extends RuntimeException {
    private static final long serialVersionUID = 1L;

    public DataAccessException(String message, Throwable cause) {
        super(message, cause);
    }
}
