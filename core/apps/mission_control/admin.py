from django.contrib import admin
from .models import Incident, IncidentTimeline, IncidentAttachment

@admin.register(Incident)
class IncidentAdmin(admin.ModelAdmin):
    list_display = ('incident_number', 'title', 'category', 'severity', 'status', 'zone', 'detected_at')
    list_filter = ('category', 'severity', 'status', 'zone')
    search_fields = ('incident_number', 'title', 'description')


@admin.register(IncidentTimeline)
class IncidentTimelineAdmin(admin.ModelAdmin):
    list_display = ('incident', 'activity', 'performed_by', 'created_at')
    search_fields = ('incident__incident_number', 'performed_by__username')


@admin.register(IncidentAttachment)
class IncidentAttachmentAdmin(admin.ModelAdmin):
    list_display = ('incident', 'file_name', 'file_type', 'uploaded_by', 'uploaded_at')
    list_filter = ('file_type',)
    search_fields = ('incident__incident_number', 'file_name')
