"""
Tests for files.storage: content hash and save_with_deduplication.
"""
import tempfile
import shutil
from django.test import TestCase, override_settings
from django.core.files.uploadedfile import SimpleUploadedFile

from files.models import File
from files.storage import compute_content_hash, save_with_deduplication


@override_settings(MEDIA_ROOT=tempfile.mkdtemp(prefix='file_hub_test_'))
class ComputeContentHashTests(TestCase):
    """Test SHA256 content hashing and file pointer reset."""

    def tearDown(self):
        shutil.rmtree(self.get_media_root(), ignore_errors=True)
        super().tearDown()

    def get_media_root(self):
        from django.conf import settings
        return settings.MEDIA_ROOT

    def test_same_content_same_hash(self):
        content = b'identical content'
        f1 = SimpleUploadedFile('a.txt', content, content_type='text/plain')
        f2 = SimpleUploadedFile('b.txt', content, content_type='text/plain')
        self.assertEqual(compute_content_hash(f1), compute_content_hash(f2))

    def test_different_content_different_hash(self):
        f1 = SimpleUploadedFile('a.txt', b'content A', content_type='text/plain')
        f2 = SimpleUploadedFile('b.txt', b'content B', content_type='text/plain')
        self.assertNotEqual(compute_content_hash(f1), compute_content_hash(f2))

    def test_resets_file_pointer_after_read(self):
        content = b'hello world'
        f = SimpleUploadedFile('x.txt', content, content_type='text/plain')
        f.read()
        self.assertEqual(f.tell(), len(content))
        compute_content_hash(f)
        self.assertEqual(f.tell(), 0)


@override_settings(MEDIA_ROOT=tempfile.mkdtemp(prefix='file_hub_test_'))
class SaveWithDeduplicationTests(TestCase):
    """Test deduplication: new file creates record, same content increments reference_count."""

    def tearDown(self):
        shutil.rmtree(self.get_media_root(), ignore_errors=True)
        super().tearDown()

    def get_media_root(self):
        from django.conf import settings
        return settings.MEDIA_ROOT

    def test_first_upload_creates_file_and_returns_not_duplicate(self):
        content = b'unique content one'
        f = SimpleUploadedFile('first.txt', content, content_type='text/plain')
        file_instance, is_duplicate = save_with_deduplication(f, original_filename='first.txt')
        self.assertFalse(is_duplicate)
        self.assertIsNotNone(file_instance.pk)
        self.assertEqual(file_instance.original_filename, 'first.txt')
        self.assertEqual(file_instance.reference_count, 1)
        self.assertEqual(file_instance.size, len(content))
        self.assertIsNotNone(file_instance.content_hash)

    def test_duplicate_content_increments_reference_count(self):
        content = b'same content'
        f1 = SimpleUploadedFile('one.txt', content, content_type='text/plain')
        f2 = SimpleUploadedFile('two.txt', content, content_type='text/plain')
        first, dup1 = save_with_deduplication(f1, original_filename='one.txt')
        self.assertFalse(dup1)
        second, dup2 = save_with_deduplication(f2, original_filename='two.txt')
        self.assertTrue(dup2)
        self.assertEqual(first.pk, second.pk)
        first.refresh_from_db()
        self.assertEqual(first.reference_count, 2)

    def test_different_content_creates_separate_records(self):
        f1 = SimpleUploadedFile('a.txt', b'content A', content_type='text/plain')
        f2 = SimpleUploadedFile('b.txt', b'content B', content_type='text/plain')
        inst1, _ = save_with_deduplication(f1, original_filename='a.txt')
        inst2, _ = save_with_deduplication(f2, original_filename='b.txt')
        self.assertNotEqual(inst1.pk, inst2.pk)
        self.assertNotEqual(inst1.content_hash, inst2.content_hash)
