import uuid
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class Notification(models.Model):
    """
    Handles all platform notifications and safety alerts targeting users.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=255)
    message = models.TextField()
    notification_type = models.CharField(max_length=100, default='Information')
    priority = models.CharField(max_length=100, default='Medium')
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

class NotificationDelivery(models.Model):
    """
    Tracks delivery channel routing and status logs.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    notification = models.ForeignKey(Notification, on_delete=models.CASCADE, related_name='deliveries')
    delivery_channel = models.CharField(max_length=100, default='In-App')
    delivery_status = models.CharField(max_length=100, default='Delivered')
    delivered_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Delivery for {self.notification.title} ({self.delivery_status})"
