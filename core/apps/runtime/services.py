import time
import threading
import logging
from django.utils import timezone
from django.core.exceptions import ValidationError
from .models import Scenario, ScenarioEvent, RuntimeEvent

logger = logging.getLogger('indra_os.core')

class ScenarioParser:
    """
    Parses scenario definition dictionaries (loaded from JSON)
    and populates Scenario and ScenarioEvent database records.
    """
    @staticmethod
    def parse_and_load(scenario_data, created_by=None):
        required_keys = ['name', 'category', 'description', 'duration', 'events']
        for key in required_keys:
            if key not in scenario_data:
                raise ValidationError(f"Missing required key in scenario JSON: {key}")

        # Create Scenario record
        scenario = Scenario.objects.create(
            scenario_name=scenario_data['name'],
            category=scenario_data['category'],
            description=scenario_data['description'],
            difficulty=scenario_data.get('difficulty', 'Medium'),
            duration=int(scenario_data['duration']),
            created_by=created_by
        )

        # Create scheduled ScenarioEvent templates
        for event_item in scenario_data['events']:
            required_event_keys = ['time', 'event_name', 'event_category']
            for ekey in required_event_keys:
                if ekey not in event_item:
                    raise ValidationError(f"Missing required key in event schema: {ekey}")

            ScenarioEvent.objects.create(
                scenario=scenario,
                event_time=int(event_item['time']),
                payload={
                    "event_name": event_item['event_name'],
                    "event_category": event_item['event_category'],
                    "severity": event_item.get('severity', 'Info'),
                    "payload": event_item.get('payload', {})
                }
            )

        return scenario


class SimulationState:
    """
    In-memory state container representing the current active simulation.
    """
    def __init__(self):
        self.active_scenario_id = None
        self.status = "Stopped"  # Playing, Paused, Stopped, Completed
        self.current_tick = 0
        self.playback_speed = 1.0
        self.lock = threading.RLock()
        self.thread = None


# Global simulation state singleton
_sim_state = SimulationState()


class TimelineController:
    """
    Thread-safe simulation playback controller. Runs a background loop
    to simulate clock ticks, checking for scheduled events, and publishing active RuntimeEvents.
    """
    @staticmethod
    def get_state():
        with _sim_state.lock:
            scenario_name = None
            duration = 0
            if _sim_state.active_scenario_id:
                try:
                    sc = Scenario.objects.get(id=_sim_state.active_scenario_id)
                    scenario_name = sc.scenario_name
                    duration = sc.duration
                except Scenario.DoesNotExist:
                    pass
            return {
                "active_scenario_id": _sim_state.active_scenario_id,
                "scenario_name": scenario_name,
                "status": _sim_state.status,
                "current_tick": _sim_state.current_tick,
                "duration": duration,
                "playback_speed": _sim_state.playback_speed
            }

    @classmethod
    def start(cls, scenario_id, run_background=True):
        with _sim_state.lock:
            try:
                scenario = Scenario.objects.get(id=scenario_id)
            except Scenario.DoesNotExist:
                raise ValueError("Scenario does not exist.")

            # If playing current scenario is paused, unpause it
            if _sim_state.active_scenario_id == scenario_id:
                if _sim_state.status == "Paused":
                    _sim_state.status = "Playing"
                    logger.info(f"Simulation resumed: {scenario.scenario_name}")
                    return cls.get_state()

            # Otherwise stop active loop
            cls._stop_unlocked()

            # Setup new simulation state
            _sim_state.active_scenario_id = scenario_id
            _sim_state.status = "Playing"
            _sim_state.current_tick = 0
            _sim_state.playback_speed = 1.0

            if run_background:
                # Spawn playback worker thread
                _sim_state.thread = threading.Thread(target=cls._run_loop, args=(scenario_id,))
                _sim_state.thread.daemon = True
                _sim_state.thread.start()
                logger.info(f"Simulation thread started: {scenario.scenario_name}")
            else:
                logger.info(f"Simulation started in synchronous/testing mode: {scenario.scenario_name}")

            return cls.get_state()

    @classmethod
    def pause(cls):
        with _sim_state.lock:
            if _sim_state.status == "Playing":
                _sim_state.status = "Paused"
                logger.info("Simulation playback paused.")
            return cls.get_state()

    @classmethod
    def stop(cls):
        with _sim_state.lock:
            thread = _sim_state.thread
            cls._stop_unlocked()
            logger.info("Simulation playback stopped.")
        
        if thread and thread.is_alive():
            thread.join(timeout=2.0)
        return cls.get_state()

    @staticmethod
    def _stop_unlocked():
        _sim_state.status = "Stopped"
        _sim_state.current_tick = 0
        _sim_state.active_scenario_id = None
        _sim_state.thread = None

    @classmethod
    def _run_loop(cls, scenario_id):
        try:
            scenario = Scenario.objects.get(id=scenario_id)
        except Scenario.DoesNotExist:
            return

        duration = scenario.duration

        while True:
            with _sim_state.lock:
                status = _sim_state.status
                tick = _sim_state.current_tick
                speed = _sim_state.playback_speed

                if status == "Stopped" or status == "Completed":
                    break

                if status == "Playing":
                    # Fire scheduled events at current tick
                    cls._process_tick(scenario, tick)
                    
                    # Increment timeline tick
                    _sim_state.current_tick += 1
                    if _sim_state.current_tick > duration:
                        _sim_state.status = "Completed"
                        logger.info(f"Simulation completed: {scenario.scenario_name}")
                        break

            time.sleep(1.0 / speed)

    @staticmethod
    def _process_tick(scenario, tick):
        events = ScenarioEvent.objects.filter(scenario=scenario, event_time=tick)
        for ev in events:
            data = ev.payload
            event_name = data.get("event_name", "SimulationEvent")
            event_category = data.get("event_category", "Safety")
            severity = data.get("severity", "Info")
            payload = data.get("payload", {})

            # Publish simulation event to active RuntimeEvent
            rt_event = RuntimeEvent.objects.create(
                event_name=event_name,
                event_category=event_category,
                event_source="Simulation Engine",
                severity=severity,
                payload=payload,
                occurred_at=timezone.now(),
                status="Pending"
            )

            # Record reference
            ev.runtime_event = rt_event
            ev.save(update_fields=['runtime_event'])
            logger.info(f"[SIMULATOR] Fired event: {event_name} in {event_category} category")
