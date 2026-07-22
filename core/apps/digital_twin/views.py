from django.shortcuts import render
from django.contrib.auth.decorators import login_required

@login_required
def digital_twin_view(request):
    """
    Renders the 3D Digital Twin visualization canvas.
    """
    context = {
        'active_nav': 'digital-twin'
    }
    return render(request, 'digital_twin/index.html', context)
