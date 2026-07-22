from django.contrib import admin
from .models import Worker, WorkerAssignment, WorkerLocation

@admin.register(Worker)
class WorkerAdmin(admin.ModelAdmin):
    list_display = ('first_name', 'last_name', 'employee_id', 'designation', 'department', 'status')
    list_filter = ('department', 'status')
    search_fields = ('first_name', 'last_name', 'employee_id')


@admin.register(WorkerAssignment)
class WorkerAssignmentAdmin(admin.ModelAdmin):
    list_display = ('worker', 'zone', 'machine', 'shift', 'assignment_status')
    list_filter = ('shift', 'assignment_status', 'zone')
    search_fields = ('worker__first_name', 'worker__last_name', 'worker__employee_id')


@admin.register(WorkerLocation)
class WorkerLocationAdmin(admin.ModelAdmin):
    list_display = ('worker', 'zone', 'x_coordinate', 'y_coordinate', 'timestamp')
    list_filter = ('zone', 'source')
    search_fields = ('worker__first_name', 'worker__last_name', 'worker__employee_id')
