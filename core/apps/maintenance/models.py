from django.db import models
from core.models import BaseModel
from django.conf import settings
from machines.models import Machine

class MaintenanceTask(BaseModel):
    """
    Represents an active, scheduled, or completed maintenance task.
    """
    machine = models.ForeignKey(Machine, on_delete=models.CASCADE, related_name='maintenance_tasks')
    task_name = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    maintenance_type = models.CharField(max_length=100)  # Preventive, Corrective, Predictive, Emergency
    priority = models.CharField(max_length=50, default='Medium')  # Low, Medium, High, Critical
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='assigned_maintenance_tasks'
    )
    scheduled_date = models.DateField()
    completed_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=50, default='Scheduled')  # Scheduled, Assigned, In Progress, Completed, Cancelled

    def __str__(self):
        return f"{self.task_name} on {self.machine.machine_name} ({self.status})"


class MaintenanceHistory(BaseModel):
    """
    Chronological activity log representing corrective actions taken.
    """
    maintenance_task = models.ForeignKey(MaintenanceTask, on_delete=models.CASCADE, related_name='history')
    notes = models.TextField(blank=True, null=True)
    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='completed_maintenance_history'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"History for {self.maintenance_task.task_name} at {self.created_at}"


class MachineHealth(BaseModel):
    """
    Tracks telemetry-based health scores and calculated failure risks of machinery.
    """
    machine = models.ForeignKey(Machine, on_delete=models.CASCADE, related_name='health_records')
    health_score = models.FloatField()  # 0.0 (Dead) to 100.0 (Perfect)
    condition = models.CharField(max_length=100)  # Good, Fair, Poor, Critical
    last_updated = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Health score {self.health_score}% for {self.machine.machine_name}"
