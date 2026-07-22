from django.db import models
from core.models import BaseModel

class Plant(BaseModel):
    """
    Represents an industrial facility.
    """
    name = models.CharField(max_length=255)
    location = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)

    def __str__(self):
        return self.name


class Zone(BaseModel):
    """
    Represents operational areas inside a plant.
    """
    plant = models.ForeignKey(Plant, on_delete=models.CASCADE, related_name='zones')
    name = models.CharField(max_length=255)
    zone_type = models.CharField(max_length=100)  # e.g., Boiler Area, Warehouse
    description = models.TextField(blank=True, null=True)
    risk_level = models.CharField(max_length=50, default='Low')  # Low, Medium, High, Critical
    boundary_data = models.JSONField(default=dict, blank=True, null=True)

    def __str__(self):
        return f"{self.plant.name} - {self.name}"


class Machine(BaseModel):
    """
    Represents industrial equipment running in a Zone.
    """
    zone = models.ForeignKey(Zone, on_delete=models.CASCADE, related_name='machines')
    machine_name = models.CharField(max_length=255)
    machine_code = models.CharField(max_length=100, unique=True)
    category = models.CharField(max_length=100)
    status = models.CharField(max_length=50, default='Active')  # Active, Idle, Maintenance, Offline, Fault
    manufacturer = models.CharField(max_length=255, blank=True, null=True)
    installation_date = models.DateField(blank=True, null=True)
    last_service_date = models.DateField(blank=True, null=True)

    def __str__(self):
        return f"{self.machine_name} ({self.machine_code})"


class Sensor(BaseModel):
    """
    Represents physical or virtual safety / telemetry sensors.
    """
    machine = models.ForeignKey(Machine, on_delete=models.SET_NULL, related_name='sensors', null=True, blank=True)
    zone = models.ForeignKey(Zone, on_delete=models.CASCADE, related_name='sensors')
    sensor_name = models.CharField(max_length=255)
    sensor_type = models.CharField(max_length=100)  # e.g., Temperature, Gas, Smoke, Fire
    unit = models.CharField(max_length=50)  # e.g., °C, ppm, bar
    status = models.CharField(max_length=50, default='Active')  # Active, Offline, Fault
    metadata = models.JSONField(default=dict, blank=True, null=True)  # thresholds, placement coords

    def __str__(self):
        return f"{self.sensor_name} ({self.sensor_type})"
