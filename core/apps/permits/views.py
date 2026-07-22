from django.shortcuts import render, get_object_or_404
from django.contrib.auth.decorators import login_required
from .models import WorkPermit

@login_required
def permit_list_view(request):
    """
    Renders the work permit authorization page with searching and filtering by type or status.
    """
    permits = WorkPermit.objects.all().order_by('-permit_number')
    
    # Filter variables
    permit_type = request.GET.get('permit_type')
    status = request.GET.get('status')
    search = request.GET.get('search')
    
    if permit_type:
        permits = permits.filter(permit_type=permit_type)
    if status:
        permits = permits.filter(status=status)
    if search:
        permits = permits.filter(
            permit_number__icontains=search
        ) | permits.filter(
            title__icontains=search
        )
        
    permit_types = WorkPermit.objects.values_list('permit_type', flat=True).distinct()
    statuses = WorkPermit.objects.values_list('status', flat=True).distinct()
    
    context = {
        'permits': permits,
        'permit_types': permit_types,
        'statuses': statuses,
        'selected_permit_type': permit_type,
        'selected_status': status,
        'search_query': search,
        'active_nav': 'permits'
    }
    return render(request, 'permits/index.html', context)
