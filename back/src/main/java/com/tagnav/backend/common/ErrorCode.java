package com.tagnav.backend.common;

public enum ErrorCode {
    SUCCESS(200, "Success"),
    INTERNAL_ERROR(500, "Internal Server Error"),
    PARAM_ERROR(400, "Parameter Error"),
    UNAUTHORIZED(401, "Unauthorized"),
    FORBIDDEN(403, "Forbidden"),
    NOT_FOUND(404, "Not Found");

    private final int code;
    private final String message;

    ErrorCode(int code, String message) {
        this.code = code;
        this.message = message;
    }

    public int getCode() {
        return code;
    }

    public String getMessage() {
        return message;
    }
}
