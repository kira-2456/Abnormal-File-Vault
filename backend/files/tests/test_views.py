"""
API tests for files.views: health, FileViewSet (list, create, filters, stats, download, delete).
"""
import tempfile
import shutil
from unittest.mock import patch
from django.test import TestCase, override_settings
from django.core.files.uploadedfile import SimpleUploadedFile
from django.conf import settings
from rest_framework.test import APIClient
from rest_framework import status

from files.models import File
from files.storage import save_with_deduplication
from files.throttles import WriteRateThrottle


class HealthEndpointTests(TestCase):
    """Test GET /health/ returns 200 and status ok."""

    def setUp(self):
        self.client = APIClient()

    def test_health_returns_200_and_status_ok(self):
        r = self.client.get('/health/')
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertEqual(r.json(), {'status': 'ok'})


def get_test_media_root():
    return tempfile.mkdtemp(prefix='file_hub_api_test_')


@override_settings(MEDIA_ROOT=get_test_media_root())
class FileViewSetAPITests(TestCase):
    """Test list, create, stats, download, delete and query filters."""

    def setUp(self):
        self.client = APIClient()
        self.media_root = settings.MEDIA_ROOT
        import os
        os.makedirs(self.media_root, exist_ok=True)

    def tearDown(self):
        shutil.rmtree(self.media_root, ignore_errors=True)
        super().tearDown()

    def _upload(self, content, filename='doc.txt', content_type='text/plain'):
        f = SimpleUploadedFile(filename, content, content_type=content_type)
        return self.client.post('/api/files/', {'file': f}, format='multipart')

    def test_list_empty(self):
        r = self.client.get('/api/files/')
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertIn('results', r.data)
        self.assertEqual(r.data['results'], [])
        self.assertEqual(r.data['count'], 0)

    def test_create_upload_success(self):
        r = self._upload(b'hello', 'hello.txt')
        self.assertEqual(r.status_code, status.HTTP_201_CREATED)
        self.assertIn('id', r.data)
        self.assertEqual(r.data['original_filename'], 'hello.txt')
        self.assertEqual(r.data['size'], 5)
        self.assertFalse(r.data.get('is_duplicate', False))
        self.assertIn('message', r.data)

    def test_create_no_file_returns_400(self):
        r = self.client.post('/api/files/', {}, format='multipart')
        self.assertEqual(r.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', r.data)

    def test_create_duplicate_returns_200_and_is_duplicate(self):
        content = b'same bytes'
        r1 = self._upload(content, 'first.txt')
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)
        r2 = self._upload(content, 'second.txt')
        self.assertEqual(r2.status_code, status.HTTP_200_OK)
        self.assertTrue(r2.data.get('is_duplicate'))
        self.assertEqual(r2.data['id'], r1.data['id'])

    def test_list_returns_uploaded_files(self):
        self._upload(b'a', 'a.txt')
        self._upload(b'b', 'b.txt')
        r = self.client.get('/api/files/')
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertEqual(len(r.data['results']), 2)
        self.assertEqual(r.data['count'], 2)

    def test_list_paginated(self):
        for i in range(3):
            self._upload(f'content{i}'.encode(), f'f{i}.txt')
        r = self.client.get('/api/files/', {'page_size': 2, 'page': 1})
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertEqual(r.data['count'], 3)
        self.assertEqual(len(r.data['results']), 2)
        self.assertIsNotNone(r.data.get('next'))
        self.assertIsNone(r.data.get('previous'))
        r2 = self.client.get('/api/files/', {'page_size': 2, 'page': 2})
        self.assertEqual(len(r2.data['results']), 1)
        self.assertIsNone(r2.data.get('next'))
        self.assertIsNotNone(r2.data.get('previous'))

    def test_filter_search(self):
        f1, _ = save_with_deduplication(
            SimpleUploadedFile('apple.txt', b'x', content_type='text/plain'),
            original_filename='apple.txt',
        )
        f2, _ = save_with_deduplication(
            SimpleUploadedFile('banana.txt', b'y', content_type='text/plain'),
            original_filename='banana.txt',
        )
        r = self.client.get('/api/files/', {'search': 'app'})
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        names = [x['original_filename'] for x in r.data['results']]
        self.assertIn('apple.txt', names)
        self.assertNotIn('banana.txt', names)

    def test_filter_file_type(self):
        f1, _ = save_with_deduplication(
            SimpleUploadedFile('a.txt', b'x', content_type='text/plain'),
            original_filename='a.txt',
        )
        f2, _ = save_with_deduplication(
            SimpleUploadedFile('b.pdf', b'y', content_type='application/pdf'),
            original_filename='b.pdf',
        )
        r = self.client.get('/api/files/', {'file_type': 'pdf'})
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertEqual(len(r.data['results']), 1)
        self.assertEqual(r.data['results'][0]['file_type'], 'application/pdf')

    def test_filter_min_size_max_size(self):
        small, _ = save_with_deduplication(
            SimpleUploadedFile('s.txt', b'x', content_type='text/plain'),
            original_filename='s.txt',
        )
        large_content = b'x' * 200
        large, _ = save_with_deduplication(
            SimpleUploadedFile('l.txt', large_content, content_type='text/plain'),
            original_filename='l.txt',
        )
        r = self.client.get('/api/files/', {'min_size': 100})
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertEqual(len(r.data['results']), 1)
        self.assertEqual(r.data['results'][0]['original_filename'], 'l.txt')
        r2 = self.client.get('/api/files/', {'max_size': 10})
        self.assertEqual(len(r2.data['results']), 1)
        self.assertEqual(r2.data['results'][0]['original_filename'], 's.txt')

    def test_filter_duplicates_only(self):
        content = b'dup'
        f1, _ = save_with_deduplication(
            SimpleUploadedFile('a.txt', content, content_type='text/plain'),
            original_filename='a.txt',
        )
        f2, _ = save_with_deduplication(
            SimpleUploadedFile('b.txt', content, content_type='text/plain'),
            original_filename='b.txt',
        )
        r = self.client.get('/api/files/', {'duplicates_only': 'true'})
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertEqual(len(r.data['results']), 1)
        self.assertGreater(r.data['results'][0]['reference_count'], 1)

    def test_stats(self):
        save_with_deduplication(
            SimpleUploadedFile('a.txt', b'hello', content_type='text/plain'),
            original_filename='a.txt',
        )
        r = self.client.get('/api/files/stats/')
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertIn('total_files', r.data)
        self.assertIn('unique_files', r.data)
        self.assertIn('total_size_bytes', r.data)
        self.assertIn('total_size_mb', r.data)
        self.assertIn('space_saved_bytes', r.data)
        self.assertEqual(r.data['total_files'], 1)
        self.assertEqual(r.data['total_size_bytes'], 5)

    def test_stats_space_saved_with_duplicates(self):
        content = b'x' * 10
        save_with_deduplication(
            SimpleUploadedFile('a.txt', content, content_type='text/plain'),
            original_filename='a.txt',
        )
        save_with_deduplication(
            SimpleUploadedFile('b.txt', content, content_type='text/plain'),
            original_filename='b.txt',
        )
        r = self.client.get('/api/files/stats/')
        self.assertEqual(r.data['total_files'], 1)
        self.assertEqual(r.data['duplicate_entries'], 1)
        self.assertEqual(r.data['space_saved_bytes'], 10)

    def test_download_returns_file(self):
        content = b'download me'
        inst, _ = save_with_deduplication(
            SimpleUploadedFile('d.txt', content, content_type='text/plain'),
            original_filename='d.txt',
        )
        r = self.client.get(f'/api/files/{inst.pk}/download/')
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertEqual(r.get('Content-Disposition'), 'attachment; filename="d.txt"')
        self.assertEqual(b''.join(r.streaming_content), content)

    def test_download_404_for_invalid_pk(self):
        r = self.client.get('/api/files/00000000-0000-0000-0000-000000000000/download/')
        self.assertEqual(r.status_code, status.HTTP_404_NOT_FOUND)

    def test_download_closes_file_handle_on_exception(self):
        """When FileResponse raises, the opened file handle is closed (no leak)."""
        from unittest.mock import patch, MagicMock
        content = b'content'
        inst, _ = save_with_deduplication(
            SimpleUploadedFile('f.txt', content, content_type='text/plain'),
            original_filename='f.txt',
        )
        mock_file = MagicMock()
        with patch('files.views.open', return_value=mock_file):
            with patch('files.views.FileResponse', side_effect=Exception('boom')):
                with self.assertRaises(Exception):
                    self.client.get(f'/api/files/{inst.pk}/download/')
        mock_file.close.assert_called_once()

    def test_delete(self):
        inst, _ = save_with_deduplication(
            SimpleUploadedFile('del.txt', b'x', content_type='text/plain'),
            original_filename='del.txt',
        )
        r = self.client.delete(f'/api/files/{inst.pk}/')
        self.assertEqual(r.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(File.objects.filter(pk=inst.pk).exists())


@override_settings(MEDIA_ROOT=get_test_media_root())
class ThrottleTests(TestCase):
    """Test that write operations (upload, delete) are rate limited."""

    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        self.client = APIClient()
        self.media_root = settings.MEDIA_ROOT
        import os
        os.makedirs(self.media_root, exist_ok=True)

    def tearDown(self):
        shutil.rmtree(self.media_root, ignore_errors=True)
        super().tearDown()

    @patch.object(WriteRateThrottle, 'get_rate', return_value='2/min')
    def test_upload_throttled_after_limit(self, mock_get_rate):
        """Third upload in same window returns 429 when writes are limited to 2/min."""
        f1 = SimpleUploadedFile('a.txt', b'aa', content_type='text/plain')
        r1 = self.client.post('/api/files/', {'file': f1}, format='multipart')
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)
        f2 = SimpleUploadedFile('b.txt', b'bb', content_type='text/plain')
        r2 = self.client.post('/api/files/', {'file': f2}, format='multipart')
        self.assertEqual(r2.status_code, status.HTTP_201_CREATED)
        f3 = SimpleUploadedFile('c.txt', b'cc', content_type='text/plain')
        r3 = self.client.post('/api/files/', {'file': f3}, format='multipart')
        self.assertEqual(r3.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
