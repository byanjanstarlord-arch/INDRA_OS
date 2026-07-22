import uuid
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class Report(models.Model):
    """
    Stores metadata for generated operational reports.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    report_name = models.CharField(max_length=255)
    report_type = models.CharField(max_length=100)
    generated_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reports')
    file_path = models.TextField(blank=True, null=True)
    generated_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.report_name
