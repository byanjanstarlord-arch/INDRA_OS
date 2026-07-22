from django.shortcuts import render, get_object_or_404
from django.contrib.auth.decorators import login_required
from .models import Incident
from runtime.models import RuntimeEvent

@login_required
def mission_control_view(request):
    """
    Renders the operational mission control view displaying live incident feeds,
    event timeline logs, and active safety alerts.
    """
    active_incidents = Incident.objects.exclude(status='Closed').order_by('-detected_at')
    recent_events = RuntimeEvent.objects.order_by('-occurred_at')[:10]
    
    context = {
        'active_incidents': active_incidents,
        'recent_events': recent_events,
        'active_nav': 'mission-control'
    }
    return render(request, 'mission_control/index.html', context)


@login_required
def incident_center_view(request):
    """
    Renders the central Incident Center dashboard with active/resolved incidents,
    severity breakdown chart datasets, and status metrics.
    """
    all_incidents = Incident.objects.all().order_by('-detected_at')
    context = {
        'all_incidents': all_incidents,
        'active_nav': 'incidents'
    }
    return render(request, 'mission_control/incident_center.html', context)

