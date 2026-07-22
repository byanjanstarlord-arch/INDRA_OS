from django.contrib import admin
from .models import RuntimeEvent, EventLog, Scenario, ScenarioTimeline, ScenarioEvent

@admin.register(RuntimeEvent)
class RuntimeEventAdmin(admin.ModelAdmin):
    list_display = ('event_name', 'event_category', 'event_source', 'severity', 'status', 'occurred_at')
    list_filter = ('event_category', 'event_source', 'severity', 'status')
    search_fields = ('event_name', 'event_source')


@admin.register(EventLog)
class EventLogAdmin(admin.ModelAdmin):
    list_display = ('runtime_event', 'processor', 'processing_time', 'created_at')
    list_filter = ('processor',)
    search_fields = ('runtime_event__event_name', 'processor')


@admin.register(Scenario)
class ScenarioAdmin(admin.ModelAdmin):
    list_display = ('scenario_name', 'category', 'difficulty', 'duration', 'created_by')
    list_filter = ('category', 'difficulty')
    search_fields = ('scenario_name', 'description')


@admin.register(ScenarioTimeline)
class ScenarioTimelineAdmin(admin.ModelAdmin):
    list_display = ('scenario', 'timestamp', 'playback_speed', 'action')
    list_filter = ('action',)
    search_fields = ('scenario__scenario_name',)


@admin.register(ScenarioEvent)
class ScenarioEventAdmin(admin.ModelAdmin):
    list_display = ('scenario', 'event_time', 'runtime_event')
    list_filter = ('scenario',)
    search_fields = ('scenario__scenario_name',)

