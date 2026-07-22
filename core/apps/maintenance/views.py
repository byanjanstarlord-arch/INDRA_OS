from django.shortcuts import render, get_object_or_404
from django.contrib.auth.decorators import login_required
from .models import MaintenanceTask

@login_required
def maintenance_list_view(request):
    """
    Renders the maintenance work orders list with searching and filtering by type or status.
    """
    tasks = MaintenanceTask.objects.all().order_by('-scheduled_date')
    
    # Filter variables
    m_type = request.GET.get('maintenance_type')
    status = request.GET.get('status')
    search = request.GET.get('search')
    
    if m_type:
        tasks = tasks.filter(maintenance_type=m_type)
    if status:
        tasks = tasks.filter(status=status)
    if search:
        tasks = tasks.filter(
            task_name__icontains=search
        ) | tasks.filter(
            machine__machine_name__icontains=search
        )
        
    maintenance_types = MaintenanceTask.objects.values_list('maintenance_type', flat=True).distinct()
    statuses = MaintenanceTask.objects.values_list('status', flat=True).distinct()
    
    context = {
        'tasks': tasks,
        'maintenance_types': maintenance_types,
        'statuses': statuses,
        'selected_type': m_type,
        'selected_status': status,
        'search_query': search,
        'active_nav': 'maintenance'
    }
    return render(request, 'maintenance/index.html', context)
