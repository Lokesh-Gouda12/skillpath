package com.skillpath.web;

/** One endpoint's logic: take a Request, return a Response (or throw ApiException). */
@FunctionalInterface
public interface Handler {
    Response handle(Request request) throws Exception;
}
