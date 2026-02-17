"""
Upload validation: size limit, allowed types, and safe filenames.
Reject bad or risky uploads before saving to storage.
"""
import os
import re

from django.conf import settings


def validate_upload(uploaded_file):
    """
    Validate an uploaded file. Returns (is_valid, error_message, safe_filename).
    safe_filename is the sanitized basename to use for storage/display when valid.
    """
    # 1. Size limit
    max_size = getattr(
        settings, 'FILE_UPLOAD_MAX_SIZE_BYTES', 10 * 1024 * 1024
    )
    if uploaded_file.size > max_size:
        max_mb = max_size / (1024 * 1024)
        return False, f'File too large. Maximum size is {max_mb:.0f} MB.', None

    # 2. Allowed extension (allowlist)
    allowed = getattr(
        settings, 'ALLOWED_UPLOAD_EXTENSIONS',
        ['pdf', 'doc', 'docx', 'txt', 'jpg', 'jpeg', 'png', 'gif', 'zip', 'json']
    )
    ext = _get_extension(uploaded_file.name)
    if not ext or ext.lower() not in [e.lower() for e in allowed]:
        return False, (
            f'File type not allowed. Allowed: {", ".join(sorted(set(e.lower() for e in allowed)))}.'
        ), None

    # 3. Filename safety: no path traversal, no null bytes, reasonable length
    safe_name = _sanitize_filename(uploaded_file.name)
    if not safe_name:
        return False, 'Invalid filename.', None
    if len(safe_name) > 255:
        return False, 'Filename too long.', None

    return True, None, safe_name


def _get_extension(filename):
    """Return extension without dot, or empty string."""
    if not filename or '.' not in filename:
        return ''
    return filename.rsplit('.', 1)[-1].strip()


def _sanitize_filename(filename):
    """Remove path components and dangerous characters; keep one safe basename."""
    if not filename or not filename.strip():
        return ''
    base = os.path.basename(filename)
    base = base.replace('\x00', '').strip()
    if not base:
        return ''
    # Allow alphanumeric, spaces, dots, hyphens, underscores
    safe = re.sub(r'[^\w\s.\-]', '', base, flags=re.IGNORECASE)
    return safe.strip() or base[:200]
