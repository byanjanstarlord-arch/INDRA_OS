import uuid
from django.db import models

class AnalyticsSnapshot(models.Model):
    """
    Stores historical daily aggregated metrics for trends analysis.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    snapshot_date = models.DateField()
    total_incidents = models.IntegerField(default=0)
    total_alerts = models.IntegerField(default=0)
    active_workers = models.IntegerField(default=0)
    average_risk_score = models.FloatField(default=0.0)
    generated_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Snapshot {self.snapshot_date}"

class KPIRecord(models.Model):
    """
    Tracks plant and operator productivity metrics and performance scoreboards.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    metric_name = models.CharField(max_length=255)
    metric_value = models.FloatField()
    period = models.CharField(max_length=50)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"KPI: {self.metric_name} ({self.metric_value})"
