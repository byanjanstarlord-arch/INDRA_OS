from django.db import models
from core.models import BaseModel
from django.conf import settings
from machines.models import Zone, Machine

class Worker(BaseModel):
    """
    Represents an individual worker operating in the plant.
    """
    employee_id = models.CharField(max_length=100, unique=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    designation = models.CharField(max_length=100)
    department = models.CharField(max_length=100)
    phone = models.CharField(max_length=50, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    profile_image = models.ImageField(upload_to='avatars/', blank=True, null=True)
    joining_date = models.DateField(blank=True, null=True)
    status = models.CharField(max_length=50, default='Active')  # Active, Off Duty, On Leave, Suspended, Emergency
    emergency_contact = models.CharField(max_length=255, blank=True, null=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.employee_id})"


class WorkerAssignment(BaseModel):
    """
    Stores tasks and zone assignments for workers.
    """
    worker = models.ForeignKey(Worker, on_delete=models.CASCADE, related_name='assignments')
    machine = models.ForeignKey(Machine, on_delete=models.SET_NULL, related_name='assignments', null=True, blank=True)
    zone = models.ForeignKey(Zone, on_delete=models.SET_NULL, related_name='assignments', null=True, blank=True)
    supervisor = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        related_name='supervised_assignments', 
        null=True, 
        blank=True
    )
    shift = models.CharField(max_length=50)  # Morning, Evening, Night, etc.
    assigned_from = models.DateTimeField()
    assigned_until = models.DateTimeField()
    assignment_status = models.CharField(max_length=50, default='Assigned')  # Assigned, Completed, Cancelled, Pending

    def __str__(self):
        return f"Assignment for {self.worker} ({self.shift})"


class WorkerLocation(BaseModel):
    """
    Tracks historical and real-time location coordinate updates of workers.
    """
    worker = models.ForeignKey(Worker, on_delete=models.CASCADE, related_name='locations')
    zone = models.ForeignKey(Zone, on_delete=models.CASCADE, related_name='worker_locations')
    x_coordinate = models.FloatField()
    y_coordinate = models.FloatField()
    z_coordinate = models.FloatField(default=0.0)
    source = models.CharField(max_length=100, default='Scenario Studio')  # Scenario Studio, Vision AI
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.worker} in {self.zone.name} at {self.timestamp}"
