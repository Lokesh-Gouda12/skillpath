package com.skillpath.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/** Minimal JSON Web Token (HS256): header.payload.signature, signed with HMAC-SHA256. */
public final class Jwt {
    private static final Base64.Encoder ENC = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder DEC = Base64.getUrlDecoder();

    private Jwt() {}

    public static String create(long userId, String role, String secret, int minutes) {
        String header = ENC.encodeToString("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
        long exp = Instant.now().getEpochSecond() + minutes * 60L;
        String payload = ENC.encodeToString(
                Json.stringify(Json.obj("sub", String.valueOf(userId), "role", role, "exp", exp))
                        .getBytes(StandardCharsets.UTF_8));
        String unsigned = header + "." + payload;
        return unsigned + "." + sign(unsigned, secret);
    }

    /** @return the token's user id, or -1 when the token is invalid or expired. */
    public static long verifyAndGetUserId(String token, String secret) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) return -1;
            String expected = sign(parts[0] + "." + parts[1], secret);
            if (!MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),
                    parts[2].getBytes(StandardCharsets.UTF_8))) {
                return -1;
            }
            @SuppressWarnings("unchecked")
            Map<String, Object> payload = (Map<String, Object>) Json.parse(
                    new String(DEC.decode(parts[1]), StandardCharsets.UTF_8));
            long exp = ((Number) payload.get("exp")).longValue();
            if (exp < Instant.now().getEpochSecond()) return -1;
            return Long.parseLong((String) payload.get("sub"));
        } catch (RuntimeException e) {
            return -1;
        }
    }

    private static String sign(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return ENC.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Cannot sign token", e);
        }
    }
}
