from django.db import models
from core.models import BaseModel
from django.conf import settings
from workers.models import Worker
from machines.models import Zone

class WorkPermit(BaseModel):
    """
    Represents work permit authorization inside hazardous industrial zones.
    """
    permit_number = models.CharField(max_length=100, unique=True)
    permit_type = models.CharField(max_length=100)  # Hot Work, Cold Work, Height Work, Confined Space
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    worker = models.ForeignKey(Worker, on_delete=models.CASCADE, related_name='permits')
    supervisor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='supervised_permits')
    zone = models.ForeignKey(Zone, on_delete=models.CASCADE, related_name='permits')
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    status = models.CharField(max_length=50, default='Draft')  # Draft, Pending Approval, Approved, Active, Suspended, Expired, Rejected, Closed

    def __str__(self):
        return f"{self.permit_number} - {self.title}"


class PermitApproval(BaseModel):
    """
    Tracks safety officer and supervisor approvals for permits.
    """
    permit = models.ForeignKey(WorkPermit, on_delete=models.CASCADE, related_name='approvals')
    approver = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='permit_approvals')
    approval_status = models.CharField(max_length=50)  # Approved, Rejected, Pending
    remarks = models.TextField(blank=True, null=True)
    approved_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Approval for {self.permit.permit_number} by {self.approver.username}"


class PermitChecklist(BaseModel):
    """
    Checklist items that must be verified before activating a work permit.
    """
    permit = models.ForeignKey(WorkPermit, on_delete=models.CASCADE, related_name='checklist_items')
    checklist_item = models.TextField()
    completed = models.BooleanField(default=False)
    completed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='completed_checklist_items'
    )

    def __str__(self):
        return f"Checklist item for {self.permit.permit_number}"
