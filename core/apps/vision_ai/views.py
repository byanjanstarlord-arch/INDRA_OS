from django.shortcuts import render
from django.contrib.auth.decorators import login_required

@login_required
def vision_ai_view(request):
    """
    Renders the computer vision tracking feeds dashboard.
    """
    context = {
        'active_nav': 'vision-ai'
    }
    return render(request, 'vision_ai/index.html', context)
