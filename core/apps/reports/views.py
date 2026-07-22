from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from .models import Report

@login_required
def reports_view(request):
    """
    Renders the reporting screen listing historical records and export targets.
    """
    reports = Report.objects.all().order_by('-generated_at')
    context = {
        'reports': reports,
        'active_nav': 'reports'
    }
    return render(request, 'reports/index.html', context)
