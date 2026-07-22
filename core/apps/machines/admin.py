from django.contrib import admin
from .models import Plant, Zone, Machine, Sensor

@admin.register(Plant)
class PlantAdmin(admin.ModelAdmin):
    list_display = ('name', 'location', 'created_at')
    search_fields = ('name', 'location')


@admin.register(Zone)
class ZoneAdmin(admin.ModelAdmin):
    list_display = ('name', 'plant', 'zone_type', 'risk_level')
    list_filter = ('plant', 'zone_type', 'risk_level')
    search_fields = ('name', 'zone_type')


@admin.register(Machine)
class MachineAdmin(admin.ModelAdmin):
    list_display = ('machine_name', 'machine_code', 'zone', 'category', 'status')
    list_filter = ('zone', 'category', 'status')
    search_fields = ('machine_name', 'machine_code')


@admin.register(Sensor)
class SensorAdmin(admin.ModelAdmin):
    list_display = ('sensor_name', 'sensor_type', 'zone', 'machine', 'status')
    list_filter = ('zone', 'sensor_type', 'status')
    search_fields = ('sensor_name', 'sensor_type')
