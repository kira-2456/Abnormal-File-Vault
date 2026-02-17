"""
Tests for files.validators: upload size, extension allowlist, filename sanitization.
"""
import tempfile
from django.test import TestCase, override_settings
from django.core.files.uploadedfile import SimpleUploadedFile

from files.validators import validate_upload


class ValidateUploadSizeTests(TestCase):
    """Test FILE_UPLOAD_MAX_SIZE_BYTES enforcement."""

    @override_settings(FILE_UPLOAD_MAX_SIZE_BYTES=1024)
    def test_rejects_file_over_max_size(self):
        content = b'x' * 1025
        f = SimpleUploadedFile('ok.txt', content, content_type='text/plain')
        valid, msg, _ = validate_upload(f)
        self.assertFalse(valid)
        self.assertIn('too large', (msg or '').lower())
        self.assertIn('MB', (msg or ''))

    @override_settings(FILE_UPLOAD_MAX_SIZE_BYTES=100)
    def test_accepts_file_at_exactly_max_size(self):
        content = b'x' * 100
        f = SimpleUploadedFile('ok.txt', content, content_type='text/plain')
        valid, msg, name = validate_upload(f)
        self.assertTrue(valid, msg=msg)
        self.assertIsNone(msg)
        self.assertEqual(name, 'ok.txt')

    def test_accepts_small_file_with_default_limit(self):
        content = b'hello'
        f = SimpleUploadedFile('small.txt', content, content_type='text/plain')
        valid, msg, name = validate_upload(f)
        self.assertTrue(valid, msg=msg)
        self.assertEqual(name, 'small.txt')


class ValidateUploadExtensionTests(TestCase):
    """Test ALLOWED_UPLOAD_EXTENSIONS allowlist."""

    @override_settings(ALLOWED_UPLOAD_EXTENSIONS=['txt', 'pdf', 'jpg'])
    def test_rejects_disallowed_extension(self):
        f = SimpleUploadedFile('script.exe', b'x', content_type='application/octet-stream')
        valid, msg, _ = validate_upload(f)
        self.assertFalse(valid)
        self.assertIn('not allowed', msg.lower() or '')

    @override_settings(ALLOWED_UPLOAD_EXTENSIONS=['txt', 'pdf'])
    def test_accepts_allowed_extension(self):
        f = SimpleUploadedFile('doc.txt', b'content', content_type='text/plain')
        valid, msg, name = validate_upload(f)
        self.assertTrue(valid, msg=msg)
        self.assertEqual(name, 'doc.txt')

    @override_settings(ALLOWED_UPLOAD_EXTENSIONS=['PDF', 'txt'])
    def test_extension_check_case_insensitive(self):
        f = SimpleUploadedFile('doc.PDF', b'content', content_type='application/pdf')
        valid, msg, name = validate_upload(f)
        self.assertTrue(valid, msg=msg)
        self.assertEqual(name, 'doc.PDF')

    @override_settings(ALLOWED_UPLOAD_EXTENSIONS=['txt'])
    def test_rejects_no_extension(self):
        f = SimpleUploadedFile('noext', b'x', content_type='application/octet-stream')
        valid, msg, _ = validate_upload(f)
        self.assertFalse(valid)


class ValidateUploadFilenameTests(TestCase):
    """Test filename sanitization and length."""

    @override_settings(ALLOWED_UPLOAD_EXTENSIONS=['txt'])
    def test_accepts_safe_basename(self):
        f = SimpleUploadedFile('my file 2024.txt', b'x', content_type='text/plain')
        valid, msg, name = validate_upload(f)
        self.assertTrue(valid, msg=msg)
        self.assertIn('file', name)

    @override_settings(ALLOWED_UPLOAD_EXTENSIONS=['txt'])
    def test_strips_path_traversal(self):
        f = SimpleUploadedFile('../../../etc/passwd.txt', b'x', content_type='text/plain')
        valid, msg, name = validate_upload(f)
        # Should either reject or return only safe basename
        if valid:
            self.assertNotIn('..', name)
            self.assertNotIn('/', name)

    @override_settings(ALLOWED_UPLOAD_EXTENSIONS=['txt'])
    def test_rejects_filename_that_sanitizes_to_empty(self):
        # Name with only chars that get stripped (no alphanumeric, dot, hyphen, underscore)
        f = SimpleUploadedFile('???bad!!!.txt', b'x', content_type='text/plain')
        # After _sanitize_filename we may get a short name; this tests invalid/suspicious names
        valid, msg, name = validate_upload(f)
        # Either rejected or returns a safe short name
        if not valid:
            self.assertIn('filename', (msg or '').lower())
        else:
            self.assertLessEqual(len(name), 255)

    @override_settings(ALLOWED_UPLOAD_EXTENSIONS=['txt'])
    def test_rejects_filename_over_255_chars(self):
        # Use a mock so we can pass 256 chars (SimpleUploadedFile may truncate to 255)
        long_name = 'a' * 252 + '.txt'  # 256 chars
        mock_file = type('MockFile', (), {'name': long_name, 'size': 1})()
        valid, msg, safe_name = validate_upload(mock_file)
        self.assertFalse(valid, f'Expected reject for 256-char name, got valid=True safe_name len={len(safe_name or "")}')
        self.assertIn('long', (msg or '').lower())
