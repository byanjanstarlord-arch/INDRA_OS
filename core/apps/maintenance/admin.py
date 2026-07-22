from django.contrib import admin
from .models import MaintenanceTask, MaintenanceHistory, MachineHealth

@admin.register(MaintenanceTask)
class MaintenanceTaskAdmin(admin.ModelAdmin):
    list_display = ('task_name', 'machine', 'maintenance_type', 'priority', 'assigned_to', 'status')
    list_filter = ('maintenance_type', 'priority', 'status')
    search_fields = ('task_name', 'machine__machine_name')


@admin.register(MaintenanceHistory)
class MaintenanceHistoryAdmin(admin.ModelAdmin):
    list_display = ('maintenance_task', 'performed_by', 'created_at')
    search_fields = ('maintenance_task__task_name', 'performed_by__username')


@admin.register(MachineHealth)
class MachineHealthAdmin(admin.ModelAdmin):
    list_display = ('machine', 'health_score', 'condition', 'last_updated')
    list_filter = ('condition',)
    search_fields = ('machine__machine_name',)
