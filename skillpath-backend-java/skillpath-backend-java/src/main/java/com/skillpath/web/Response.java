package com.skillpath.web;

/** What an endpoint returns: an HTTP status and a body that is turned into JSON. */
public record Response(int status, Object body) {
    public static Response ok(Object body) { return new Response(200, body); }
    public static Response created(Object body) { return new Response(201, body); }
}
