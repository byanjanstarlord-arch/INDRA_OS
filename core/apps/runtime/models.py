from django.db import models
from core.models import BaseModel
from django.conf import settings

class RuntimeEvent(BaseModel):
    """
    Represents an event occurred during factory runtime simulation.
    All runtime services publish and subscribe to these events.
    """
    event_name = models.CharField(max_length=255)  # e.g., SmokeDetected, WorkerEnteredZone
    event_category = models.CharField(max_length=100)  # e.g., Safety, Maintenance, Sensor
    event_source = models.CharField(max_length=100)  # e.g., Scenario Studio, Vision AI
    source_id = models.UUIDField(null=True, blank=True)  # UUID of associated entity
    severity = models.CharField(max_length=50, default='Info')  # Info, Low, Medium, High, Critical
    payload = models.JSONField(default=dict, blank=True, null=True)
    occurred_at = models.DateTimeField()
    processed_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=50, default='Pending')  # Pending, Processing, Completed, Failed

    class Meta:
        app_label = 'runtime'

    def __str__(self):
        return f"{self.event_name} ({self.severity}) - {self.occurred_at}"


class EventLog(BaseModel):
    """
    Represents execution logs of runtime events processed by various handlers.
    """
    runtime_event = models.ForeignKey(RuntimeEvent, on_delete=models.CASCADE, related_name='logs')
    processor = models.CharField(max_length=255)  # e.g., AI Engine, Notification Dispatcher
    processing_time = models.FloatField()  # Processing execution duration in seconds
    response = models.JSONField(default=dict, blank=True, null=True)

    class Meta:
        app_label = 'runtime'

    def __str__(self):
        return f"Log for {self.runtime_event.event_name} by {self.processor}"


class Scenario(BaseModel):
    """
    Stores metadata about industrial hazard simulations.
    """
    scenario_name = models.CharField(max_length=255)
    category = models.CharField(max_length=100)  # e.g., Fire, Gas Leak, Chemical Spill
    description = models.TextField(blank=True, null=True)
    difficulty = models.CharField(max_length=50, default='Medium')  # Easy, Medium, Hard
    duration = models.IntegerField(help_text="Duration of simulation in seconds")
    json_file = models.FileField(upload_to='scenarios/', blank=True, null=True)
    thumbnail = models.ImageField(upload_to='scenarios/thumbnails/', blank=True, null=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        app_label = 'runtime'

    def __str__(self):
        return self.scenario_name


class ScenarioTimeline(BaseModel):
    """
    Tracks control actions performed on scenario playbacks.
    """
    scenario = models.ForeignKey(Scenario, on_delete=models.CASCADE, related_name='timelines')
    timestamp = models.IntegerField(help_text="Timeline tick when action occurred")
    playback_speed = models.FloatField(default=1.0)
    action = models.CharField(max_length=100)  # Play, Pause, Stop, FastForward

    class Meta:
        app_label = 'runtime'

    def __str__(self):
        return f"{self.scenario.scenario_name} - {self.action} at {self.timestamp}s"


class ScenarioEvent(BaseModel):
    """
    Simulated events that are scheduled to execute at specific timestamps.
    """
    scenario = models.ForeignKey(Scenario, on_delete=models.CASCADE, related_name='scenario_events')
    runtime_event = models.ForeignKey(RuntimeEvent, on_delete=models.SET_NULL, null=True, blank=True, related_name='scenario_triggers')
    event_time = models.IntegerField(help_text="Time offset in seconds from start when event fires")
    payload = models.JSONField(default=dict, blank=True, null=True)

    class Meta:
        app_label = 'runtime'

    def __str__(self):
        return f"Event for {self.scenario.scenario_name} at {self.event_time}s"

