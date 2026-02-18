import os

from django.db.models import F, Sum
from django.http import FileResponse, JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_GET
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import File
from .serializers import FileSerializer
from .storage import save_with_deduplication
from .validators import validate_upload


@require_GET
def health(request):
    """Return 200 OK for load balancers and monitoring. No auth required."""
    return JsonResponse({'status': 'ok'})


class FileViewSet(viewsets.ModelViewSet):
    queryset = File.objects.all()
    serializer_class = FileSerializer

    def get_queryset(self):
        queryset = File.objects.all()
        params = self.request.query_params

        search = params.get('search')
        if search:
            queryset = queryset.filter(original_filename__icontains=search)

        file_type = params.get('file_type')
        if file_type:
            queryset = queryset.filter(file_type__icontains=file_type)

        min_size = params.get('min_size')
        if min_size is not None and min_size != '':
            try:
                queryset = queryset.filter(size__gte=int(min_size))
            except (ValueError, TypeError):
                pass
        max_size = params.get('max_size')
        if max_size is not None and max_size != '':
            try:
                queryset = queryset.filter(size__lte=int(max_size))
            except (ValueError, TypeError):
                pass

        date_after = params.get('date_after')
        if date_after:
            queryset = queryset.filter(uploaded_at__date__gte=date_after)
        date_before = params.get('date_before')
        if date_before:
            queryset = queryset.filter(uploaded_at__date__lte=date_before)

        duplicates_only = params.get('duplicates_only')
        if duplicates_only and str(duplicates_only).lower() in ('true', '1', 'yes'):
            queryset = queryset.filter(reference_count__gt=1)

        return queryset

    def create(self, request, *args, **kwargs):
        file_obj = request.FILES.get('file')
        if not file_obj:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)

        valid, error_message, safe_filename = validate_upload(file_obj)
        if not valid:
            return Response({'error': error_message}, status=status.HTTP_400_BAD_REQUEST)

        file_instance, is_duplicate = save_with_deduplication(file_obj, original_filename=safe_filename)
        serializer = self.get_serializer(file_instance)
        response_status = status.HTTP_200_OK if is_duplicate else status.HTTP_201_CREATED
        message = (
            'Duplicate detected, no extra storage used.'
            if is_duplicate
            else 'File uploaded successfully.'
        )
        return Response(
            {**serializer.data, 'is_duplicate': is_duplicate, 'message': message},
            status=response_status,
        )

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Return storage statistics: total size, space saved by deduplication."""
        unique_count = File.objects.count()
        total_result = File.objects.aggregate(total=Sum('size'))
        total_bytes = total_result['total'] or 0
        duplicates_count = File.objects.filter(reference_count__gt=1).count()
        space_result = File.objects.filter(reference_count__gt=1).aggregate(
            saved=Sum(F('size') * (F('reference_count') - 1))
        )
        space_saved_bytes = space_result['saved'] or 0
        return Response({
            'total_files': unique_count,
            'unique_files': unique_count,
            'duplicate_entries': duplicates_count,
            'total_size_bytes': total_bytes,
            'total_size_mb': round(total_bytes / (1024 * 1024), 2),
            'space_saved_bytes': space_saved_bytes,
            'space_saved_mb': round(space_saved_bytes / (1024 * 1024), 2),
        })

    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):
        """Serve file by ID so the frontend can download without constructing media URLs."""
        file_instance = get_object_or_404(File, pk=pk)
        if not file_instance.file:
            return Response(
                {'error': 'File not found on storage'},
                status=status.HTTP_404_NOT_FOUND,
            )
        path = file_instance.file.path
        if not os.path.exists(path):
            return Response(
                {'error': 'File not found on disk'},
                status=status.HTTP_404_NOT_FOUND,
            )
        f = None
        try:
            f = open(path, 'rb')
            return FileResponse(
                f,
                content_type=file_instance.file_type or 'application/octet-stream',
                as_attachment=True,
                filename=file_instance.original_filename,
            )
        except Exception:
            if f is not None:
                f.close()
            raise
