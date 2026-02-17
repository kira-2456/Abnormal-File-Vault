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


def save_with_deduplication(uploaded_file):
    """
    Save uploaded file with deduplication: same content reuses existing file.
    Returns (File instance, is_duplicate bool).
    """
    content_hash = compute_content_hash(uploaded_file)
    existing = File.objects.filter(content_hash=content_hash).first()

    if existing:
        existing.reference_count += 1
        existing.save(update_fields=["reference_count"])
        return existing, True

    file_instance = File.objects.create(
        file=uploaded_file,
        original_filename=uploaded_file.name,
        file_type=uploaded_file.content_type or "application/octet-stream",
        size=uploaded_file.size,
        content_hash=content_hash,
        reference_count=1,
    )
    return file_instance, False
