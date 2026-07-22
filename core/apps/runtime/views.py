import json
from django.shortcuts import render
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from core.utils.responses import success_response, error_response
from .models import Scenario
from .serializers import ScenarioSerializer
from .services import ScenarioParser, TimelineController

class ScenarioViewSet(viewsets.ModelViewSet):
    """
    ViewSet to manage scenario uploads and execute play, pause, and stop
    operations on the simulation timeline.
    """
    queryset = Scenario.objects.all().order_by('-created_at')
    serializer_class = ScenarioSerializer
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        # Handle file upload vs JSON payload
        json_file = request.FILES.get('json_file')
        if json_file:
            try:
                scenario_data = json.load(json_file)
            except Exception as e:
                return error_response(
                    message="Invalid JSON file format.",
                    error_code="INVALID_JSON",
                    details={"error": str(e)},
                    status_code=status.HTTP_400_BAD_REQUEST
                )
        else:
            scenario_data = request.data.get('scenario_data')
            if not scenario_data:
                scenario_data = request.data
            
            if not scenario_data or not isinstance(scenario_data, dict):
                return error_response(
                    message="Missing or invalid scenario data payload.",
                    error_code="INVALID_PAYLOAD",
                    status_code=status.HTTP_400_BAD_REQUEST
                )

        try:
            scenario = ScenarioParser.parse_and_load(scenario_data, created_by=request.user)
            if json_file:
                scenario.json_file = json_file
                scenario.save(update_fields=['json_file'])
            
            serializer = self.get_serializer(scenario)
            return success_response(
                data=serializer.data,
                message="Scenario successfully uploaded and parsed.",
                status_code=status.HTTP_201_CREATED
            )
        except Exception as e:
            return error_response(
                message="Failed to parse and load scenario.",
                error_code="PARSING_ERROR",
                details={"error": str(e)},
                status_code=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=True, methods=['post'], url_path='start')
    def start_simulation(self, request, pk=None):
        try:
            state = TimelineController.start(pk)
            return success_response(
                data=state,
                message="Simulation started/resumed successfully."
            )
        except Exception as e:
            return error_response(
                message=str(e),
                error_code="SIMULATION_START_ERROR"
            )

    @action(detail=True, methods=['post'], url_path='pause')
    def pause_simulation(self, request, pk=None):
        state = TimelineController.pause()
        return success_response(
            data=state,
            message="Simulation paused."
        )

    @action(detail=True, methods=['post'], url_path='stop')
    def stop_simulation(self, request, pk=None):
        state = TimelineController.stop()
        return success_response(
            data=state,
            message="Simulation stopped."
        )

    @action(detail=False, methods=['get'], url_path='active')
    def get_active_simulation(self, request):
        state = TimelineController.get_state()
        return success_response(
            data=state,
            message="Active simulation state retrieved."
        )


from django.contrib.auth.decorators import login_required

@login_required
def scenario_studio_view(request):
    """
    Renders the HTML interface for listing, uploading, and playing scenarios.
    """
    scenarios = Scenario.objects.all().order_by('-created_at')
    active_state = TimelineController.get_state()
    context = {
        'scenarios': scenarios,
        'active_state': active_state,
        'active_nav': 'scenario-studio'
    }
    return render(request, 'runtime/scenario_studio.html', context)

