from django.contrib import admin
from .models import AnalyticsSnapshot, KPIRecord

@admin.register(AnalyticsSnapshot)
class AnalyticsSnapshotAdmin(admin.ModelAdmin):
    list_display = ('snapshot_date', 'total_incidents', 'total_alerts', 'active_workers', 'average_risk_score')

@admin.register(KPIRecord)
class KPIRecordAdmin(admin.ModelAdmin):
    list_display = ('metric_name', 'metric_value', 'period', 'created_at')
