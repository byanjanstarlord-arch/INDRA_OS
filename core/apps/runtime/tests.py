from django.test import TestCase
from django.contrib.auth import get_user_model
from django.utils import timezone
from .models import Scenario, ScenarioEvent, RuntimeEvent
from .services import ScenarioParser, TimelineController

User = get_user_model()

class ScenarioParserAndPlaybackTestCase(TestCase):
    def setUp(self):
        # Create test supervisor user
        self.user = User.objects.create_user(
            username='test_supervisor', 
            email='test@example.com', 
            password='testpassword'
        )
        
        # Define mock JSON scenario data
        self.scenario_data = {
            "name": "Test Safety Scenario",
            "category": "Safety",
            "description": "A safety drill simulation to test worker locations.",
            "difficulty": "Easy",
            "duration": 5,
            "events": [
                {
                    "time": 2,
                    "event_name": "SmokeDetected",
                    "event_category": "Safety",
                    "severity": "Warning",
                    "payload": {
                        "description": "Mock smoke in electrical vault."
                    }
                },
                {
                    "time": 4,
                    "event_name": "FireDetected",
                    "event_category": "Safety",
                    "severity": "Critical",
                    "payload": {
                        "description": "Mock fire vault."
                    }
                }
            ]
        }

    def test_parsing_and_loading(self):
        scenario = ScenarioParser.parse_and_load(self.scenario_data, created_by=self.user)
        self.assertEqual(scenario.scenario_name, "Test Safety Scenario")
        self.assertEqual(scenario.duration, 5)
        self.assertEqual(scenario.created_by, self.user)
        
        events = ScenarioEvent.objects.filter(scenario=scenario)
        self.assertEqual(events.count(), 2)
        
        # Check event properties
        event_1 = events.get(event_time=2)
        self.assertEqual(event_1.payload["event_name"], "SmokeDetected")
        self.assertEqual(event_1.payload["payload"]["description"], "Mock smoke in electrical vault.")

    def test_timeline_controller_playback(self):
        scenario = ScenarioParser.parse_and_load(self.scenario_data, created_by=self.user)
        
        # Verify initial state
        state = TimelineController.get_state()
        self.assertEqual(state["status"], "Stopped")
        
        # Start simulation
        state = TimelineController.start(scenario.id, run_background=False)
        self.assertEqual(state["active_scenario_id"], scenario.id)
        self.assertEqual(state["status"], "Playing")
        
        self.assertEqual(RuntimeEvent.objects.count(), 0)
        
        # Manually run the tick processor at 2 seconds
        TimelineController._process_tick(scenario, 2)
        self.assertEqual(RuntimeEvent.objects.count(), 1)
        
        rt_event = RuntimeEvent.objects.first()
        self.assertEqual(rt_event.event_name, "SmokeDetected")
        self.assertEqual(rt_event.event_category, "Safety")
        self.assertEqual(rt_event.payload["description"], "Mock smoke in electrical vault.")
        
        # Stop
        TimelineController.stop()
