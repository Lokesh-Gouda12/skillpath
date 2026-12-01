package com.skillpath.web;

import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Reads "multipart/form-data" bodies (file uploads) by hand. */
public final class Multipart {
    public record Part(String name, String filename, byte[] data) {}

    private Multipart() {}

    /** @return parts by field name; empty when the body is not multipart. */
    public static Map<String, Part> parse(String contentType, byte[] body) {
        Map<String, Part> parts = new HashMap<>();
        if (contentType == null || !contentType.toLowerCase().startsWith("multipart/form-data")) return parts;

        Matcher bm = Pattern.compile("boundary=(?:\"([^\"]+)\"|([^;]+))").matcher(contentType);
        if (!bm.find()) return parts;
        String boundary = bm.group(1) != null ? bm.group(1) : bm.group(2).trim();
        byte[] delimiter = ("--" + boundary).getBytes(StandardCharsets.ISO_8859_1);
        byte[] headerEnd = "\r\n\r\n".getBytes(StandardCharsets.ISO_8859_1);

        int pos = indexOf(body, delimiter, 0);
        while (pos >= 0) {
            int partStart = pos + delimiter.length;
            if (partStart + 1 < body.length && body[partStart] == '-' && body[partStart + 1] == '-') break; // end marker
            partStart += 2; // skip the CRLF after the boundary line

            int next = indexOf(body, delimiter, partStart);
            if (next < 0) break;
            int partEnd = next - 2; // drop the CRLF before the next boundary

            int headersEnd = indexOf(body, headerEnd, partStart);
            if (headersEnd >= 0 && headersEnd < partEnd) {
                String headers = new String(body, partStart, headersEnd - partStart, StandardCharsets.UTF_8);
                Matcher nm = Pattern.compile("name=\"([^\"]*)\"").matcher(headers);
                Matcher fm = Pattern.compile("filename=\"([^\"]*)\"").matcher(headers);
                if (nm.find()) {
                    int dataStart = headersEnd + headerEnd.length;
                    byte[] data = java.util.Arrays.copyOfRange(body, dataStart, Math.max(dataStart, partEnd));
                    String name = nm.group(1);
                    parts.put(name, new Part(name, fm.find() ? fm.group(1) : null, data));
                }
            }
            pos = next;
        }
        return parts;
    }

    /** Finds the first position of needle inside haystack at or after 'from' (or -1). */
    private static int indexOf(byte[] haystack, byte[] needle, int from) {
        outer:
        for (int i = Math.max(from, 0); i <= haystack.length - needle.length; i++) {
            for (int j = 0; j < needle.length; j++) {
                if (haystack[i + j] != needle[j]) continue outer;
            }
            return i;
        }
        return -1;
    }
}
