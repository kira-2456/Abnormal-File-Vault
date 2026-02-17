# Add indexes for search and filter performance

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('files', '0002_add_dedup_fields'),
    ]

    operations = [
        migrations.AddIndex(
            model_name='file',
            index=models.Index(fields=['original_filename'], name='files_file_origina_idx'),
        ),
        migrations.AddIndex(
            model_name='file',
            index=models.Index(fields=['file_type'], name='files_file_file_ty_idx'),
        ),
        migrations.AddIndex(
            model_name='file',
            index=models.Index(fields=['size'], name='files_file_size_idx'),
        ),
        migrations.AddIndex(
            model_name='file',
            index=models.Index(fields=['uploaded_at'], name='files_file_uploaded_idx'),
        ),
    ]
