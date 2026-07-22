from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from machines.models import Zone

@login_required
def blueprint_view(request):
    """
    Renders the CAD blueprint visualizer screen mapping plant layout zones.
    """
    zones = Zone.objects.all()
    context = {
        'zones': zones,
        'active_nav': 'blueprint'
    }
    return render(request, 'blueprint/index.html', context)
