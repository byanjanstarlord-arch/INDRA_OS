from django.db import models
from core.models import BaseModel
from django.conf import settings
from runtime.models import RuntimeEvent
from machines.models import Zone

class Incident(BaseModel):
    """
    Represents a confirmed operational incident requiring action and tracking.
    """
    incident_number = models.CharField(max_length=100, unique=True)
    runtime_event = models.ForeignKey(
        RuntimeEvent, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='incidents'
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    category = models.CharField(max_length=100)  # Fire, Gas Leak, Safety Violation, Equipment Failure
    severity = models.CharField(max_length=50, default='Medium')  # Low, Medium, High, Critical
    status = models.CharField(max_length=50, default='Open')  # Open, Under Investigation, In Progress, Resolved, Closed
    zone = models.ForeignKey(Zone, on_delete=models.CASCADE, related_name='incidents')
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='assigned_incidents'
    )
    detected_at = models.DateTimeField()
    resolved_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.incident_number} - {self.title}"


class IncidentTimeline(BaseModel):
    """
    Tracks chronological milestones and updates for incident investigation.
    """
    incident = models.ForeignKey(Incident, on_delete=models.CASCADE, related_name='timeline_events')
    activity = models.TextField()
    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='incident_timeline_actions'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Timeline event for {self.incident.incident_number} at {self.created_at}"


class IncidentAttachment(BaseModel):
    """
    Evidence and attachments associated with an incident (CCTV snapshots, PDF reports).
    """
    incident = models.ForeignKey(Incident, on_delete=models.CASCADE, related_name='attachments')
    file_name = models.CharField(max_length=255)
    file_type = models.CharField(max_length=100)  # PDF, Image, Video
    file_path = models.TextField()  # Relative media folder file path
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='incident_attachments'
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Attachment {self.file_name} for {self.incident.incident_number}"
