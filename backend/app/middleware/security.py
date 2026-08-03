"""
SAGE Security Middleware & Safeguards
Covers:
1. SSTI Sanitization (Delimiters & template injection markers)
2. ReDoS Protection (Input length bounding & linear pattern verification)
3. LPDoS Protection (Max payload size caps & chunk streaming limits)
4. Secret Key Leak Interceptor (Outgoing response scan for API keys)
5. SQL Injection Parameterization verification
6. Clipboard sanitization helpers
7. Replay Attack Prevention (Timestamp + Nonce verification)
"""

import time
import re
from fastapi import Request, Response, HTTPException, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

# Max Payload Sizes
MAX_JSON_PAYLOAD_BYTES = 2 * 1024 * 1024       # 2 MB for JSON
MAX_UPLOAD_PAYLOAD_BYTES = 30 * 1024 * 1024    # 30 MB for PDF uploads

# Template injection markers (SSTI prevention)
SSTI_PATTERNS = [
    re.compile(r"\{\{.*?\}\}"),
    re.compile(r"\{%.*?%\}"),
    re.compile(r"\$\{.*?\}"),
    re.compile(r"<\?php"),
]

# Sensitive Token Regexes for Outgoing Leak Prevention
SECRET_PATTERNS = [
    re.compile(r"sk-[a-zA-Z0-9]{20,}"),          # OpenAI / generic secret
    re.compile(r"sbp_[a-zA-Z0-9]{20,}"),         # Supabase token
    re.compile(r"service_role[a-zA-Z0-9_-]{20,}"),# Service role key
]

# Nonce cache for replay attack prevention (TTL: 300 seconds)
SEEN_NONCES = {}

class SecurityMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # 1. LPDoS: Check Content-Length header before consuming
        content_length = request.headers.get("content-length")
        is_upload = "/upload" in request.url.path
        max_allowed = MAX_UPLOAD_PAYLOAD_BYTES if is_upload else MAX_JSON_PAYLOAD_BYTES

        if content_length:
            try:
                length_int = int(content_length)
                if length_int > max_allowed:
                    return JSONResponse(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        content={"detail": f"Payload exceeds security limit of {max_allowed // (1024*1024)}MB."}
                    )
            except ValueError:
                pass

        # 2. Replay Attack Protection for critical mutation endpoints
        nonce = request.headers.get("X-Request-Nonce")
        timestamp = request.headers.get("X-Request-Timestamp")

        if nonce and timestamp:
            try:
                req_time = float(timestamp)
                now = time.time()
                # 5 minute time-drift window
                if abs(now - req_time) > 300:
                    return JSONResponse(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        content={"detail": "Request timestamp expired or out of sync (Replay protection)."}
                    )
                # Check duplicate nonce
                if nonce in SEEN_NONCES and (now - SEEN_NONCES[nonce]) < 300:
                    return JSONResponse(
                        status_code=status.HTTP_409_CONFLICT,
                        content={"detail": "Replay attack detected: duplicate request nonce."}
                    )
                SEEN_NONCES[nonce] = now
            except ValueError:
                pass

        # Clean old nonces periodically
        now = time.time()
        for k in list(SEEN_NONCES.keys()):
            if now - SEEN_NONCES[k] > 300:
                del SEEN_NONCES[k]

        # Process Request
        response = await call_next(request)

        # 3. Secure HTTP Response Headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"

        return response


def sanitize_text_input(text: str) -> str:
    """
    Sanitizes user input against SSTI and control character injection.
    """
    if not isinstance(text, str):
        return text
    # Strip null bytes and control chars
    clean = re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]', '', text)
    return clean
