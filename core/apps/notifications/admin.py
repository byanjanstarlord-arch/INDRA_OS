from django.contrib import admin
from .models import Notification, NotificationDelivery

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'notification_type', 'priority', 'is_read', 'created_at')
    list_filter = ('notification_type', 'priority', 'is_read')
    search_fields = ('title', 'message')

@admin.register(NotificationDelivery)
class NotificationDeliveryAdmin(admin.ModelAdmin):
    list_display = ('notification', 'delivery_channel', 'delivery_status', 'delivered_at')
    list_filter = ('delivery_channel', 'delivery_status')
