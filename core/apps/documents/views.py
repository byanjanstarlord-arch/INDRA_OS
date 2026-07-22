from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from knowledge.models import Document

@login_required
def document_intelligence_view(request):
    """
    Renders the Document Intelligence dashboard displaying ingested reference
    manuals, upload channels, and extraction accuracy diagnostics.
    """
    documents = Document.objects.all().order_by('-created_at')
    
    context = {
        'documents': documents,
        'active_nav': 'documents'
    }
    return render(request, 'documents/index.html', context)
