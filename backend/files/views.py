from rest_framework import viewsets, status
from rest_framework.response import Response

from .models import File
from .serializers import FileSerializer
from .storage import save_with_deduplication


class FileViewSet(viewsets.ModelViewSet):
    queryset = File.objects.all()
    serializer_class = FileSerializer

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
