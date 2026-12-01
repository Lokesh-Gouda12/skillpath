package com.skillpath.web;

/** An error that should be sent to the client as {"detail": ...} with a given HTTP status. */
public class ApiException extends RuntimeException {
    private static final long serialVersionUID = 1L;

    private final int status;
    private final transient Object detail;

    public ApiException(int status, Object detail) {
        super(String.valueOf(detail));
        this.status = status;
        this.detail = detail;
    }

    public int status() { return status; }
    public Object detail() { return detail; }

    public static ApiException badRequest(String msg) { return new ApiException(400, msg); }
    public static ApiException unauthorized(String msg) { return new ApiException(401, msg); }
    public static ApiException forbidden(String msg) { return new ApiException(403, msg); }
    public static ApiException notFound(String what) { return new ApiException(404, what + " not found"); }
    public static ApiException conflict(String msg) { return new ApiException(409, msg); }
}
