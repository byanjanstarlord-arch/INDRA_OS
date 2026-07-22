from django.shortcuts import render, get_object_or_404, redirect
from django.contrib.auth.decorators import login_required
from .models import Worker, WorkerAssignment

@login_required
def worker_list_view(request):
    """
    Renders the worker directory page with support for searching and filtering by department or status.
    """
    workers = Worker.objects.all().order_by('employee_id')
    
    # Filter variables
    department = request.GET.get('department')
    status = request.GET.get('status')
    search = request.GET.get('search')
    
    if department:
        workers = workers.filter(department=department)
    if status:
        workers = workers.filter(status=status)
    if search:
        workers = workers.filter(
            first_name__icontains=search
        ) | workers.filter(
            last_name__icontains=search
        ) | workers.filter(
            employee_id__icontains=search
        )
        
    departments = Worker.objects.values_list('department', flat=True).distinct()
    statuses = Worker.objects.values_list('status', flat=True).distinct()
    
    context = {
        'workers': workers,
        'departments': departments,
        'statuses': statuses,
        'selected_department': department,
        'selected_status': status,
        'search_query': search,
        'active_nav': 'workers'
    }
    return render(request, 'workers/index.html', context)
