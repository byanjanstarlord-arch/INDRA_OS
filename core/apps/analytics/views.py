from django.shortcuts import render
from django.contrib.auth.decorators import login_required

@login_required
def analytics_view(request):
    """
    Renders the central analytics and performance charts dashboard.
    """
    context = {
        'active_nav': 'analytics'
    }
    return render(request, 'analytics/index.html', context)
