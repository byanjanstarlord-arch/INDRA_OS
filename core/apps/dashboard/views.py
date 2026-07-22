from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from django.db.models import Avg
from machines.models import Machine
from workers.models import Worker
from permits.models import WorkPermit
from maintenance.models import MaintenanceTask, MachineHealth
from mission_control.models import Incident
from runtime.models import RuntimeEvent

@login_required
def dashboard_view(request):
    """
    Renders the central operational dashboard displaying plant statistics,
    live health metrics, recent incident feeds, and recent activity logs.
    """
    # Fetch KPI metrics
    active_workers_count = Worker.objects.filter(status='Active').count()
    active_machines_count = Machine.objects.filter(status='Active').count()
    active_incidents_count = Incident.objects.exclude(status='Closed').count()
    open_permits_count = WorkPermit.objects.filter(status='Approved').count()
    pending_permits_count = WorkPermit.objects.filter(status='Pending').count()
    maintenance_tasks_count = MaintenanceTask.objects.filter(status__in=['Scheduled', 'Assigned', 'In Progress']).count()

    # Get recent incidents
    recent_incidents = Incident.objects.order_by('-detected_at')[:5]

    # Get recent events
    recent_events = RuntimeEvent.objects.order_by('-occurred_at')[:5]

    # Calculate average health score of machines
    avg_health_data = MachineHealth.objects.aggregate(avg_score=Avg('health_score'))
    avg_health = avg_health_data.get('avg_score') or 100.0  # Default to 100% if no data

    # Format dashboard stats
    context = {
        'active_workers': active_workers_count,
        'active_machines': active_machines_count,
        'active_incidents': active_incidents_count,
        'open_permits': open_permits_count,
        'pending_permits': pending_permits_count,
        'maintenance_tasks': maintenance_tasks_count,
        'recent_incidents': recent_incidents,
        'recent_events': recent_events,
        'plant_health': round(avg_health, 1),
        'safety_score': 95.2,  # Standard baseline safety index
        'active_nav': 'dashboard'
    }
    return render(request, 'dashboard/index.html', context)
