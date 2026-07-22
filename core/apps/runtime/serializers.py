from rest_framework import serializers
from .models import Scenario, ScenarioEvent

class ScenarioEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScenarioEvent
        fields = ['id', 'event_time', 'payload', 'runtime_event']


class ScenarioSerializer(serializers.ModelSerializer):
    scenario_events = ScenarioEventSerializer(many=True, read_only=True)
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)

    class Meta:
        model = Scenario
        fields = [
            'id', 'scenario_name', 'category', 'description', 
            'difficulty', 'duration', 'json_file', 'thumbnail', 
            'created_by_username', 'scenario_events', 'created_at'
        ]
