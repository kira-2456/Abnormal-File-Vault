"""
File storage helpers with deduplication by content hash.
"""
import hashlib

from .models import File


def compute_content_hash(uploaded_file):
    """Compute SHA256 hash of uploaded file content. Resets file pointer after read."""
    hasher = hashlib.sha256()
    uploaded_file.seek(0)
    for chunk in uploaded_file.chunks():
        hasher.update(chunk)
    uploaded_file.seek(0)
    return hasher.hexdigest()


def save_with_deduplication(uploaded_file, original_filename=None):
    """
    Save uploaded file with deduplication: same content reuses existing file.
    original_filename: optional safe name for storage (e.g. after validation); else uploaded_file.name.
    Returns (File instance, is_duplicate bool).
    """
    content_hash = compute_content_hash(uploaded_file)
    existing = File.objects.filter(content_hash=content_hash).first()

    if existing:
        existing.reference_count += 1
        existing.save(update_fields=["reference_count"])
        return existing, True

    name = original_filename if original_filename is not None else uploaded_file.name
    file_instance = File.objects.create(
        file=uploaded_file,
        original_filename=name,
        file_type=uploaded_file.content_type or "application/octet-stream",
        size=uploaded_file.size,
        content_hash=content_hash,
        reference_count=1,
    )
    return file_instance, False
