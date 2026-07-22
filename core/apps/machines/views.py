from django.shortcuts import render, get_object_or_404
from django.contrib.auth.decorators import login_required
from .models import Machine

@login_required
def machine_list_view(request):
    """
    Renders the equipment registry page with searching and filtering by category or status.
    """
    machines = Machine.objects.all().order_by('machine_code')
    
    # Filter variables
    category = request.GET.get('category')
    status = request.GET.get('status')
    search = request.GET.get('search')
    
    if category:
        machines = machines.filter(category=category)
    if status:
        machines = machines.filter(status=status)
    if search:
        machines = machines.filter(
            machine_name__icontains=search
        ) | machines.filter(
            machine_code__icontains=search
        )
        
    categories = Machine.objects.values_list('category', flat=True).distinct()
    statuses = Machine.objects.values_list('status', flat=True).distinct()
    
    context = {
        'machines': machines,
        'categories': categories,
        'statuses': statuses,
        'selected_category': category,
        'selected_status': status,
        'search_query': search,
        'active_nav': 'machines'
    }
    return render(request, 'machines/index.html', context)
