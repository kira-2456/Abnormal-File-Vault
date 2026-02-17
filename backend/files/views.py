from rest_framework import viewsets, status
from rest_framework.response import Response

from .models import File
from .serializers import FileSerializer
from .storage import save_with_deduplication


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

        file_instance, is_duplicate = save_with_deduplication(file_obj)
        serializer = self.get_serializer(file_instance)
        response_status = status.HTTP_200_OK if is_duplicate else status.HTTP_201_CREATED
        message = (
            'Duplicate file detected; reference added, no extra storage used.'
            if is_duplicate
            else 'File uploaded successfully.'
        )
        return Response(
            {**serializer.data, 'is_duplicate': is_duplicate, 'message': message},
            status=response_status,
        )
