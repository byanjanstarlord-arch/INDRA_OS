import json
from django.shortcuts import render
from django.http import JsonResponse
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_POST
from .services import AIService
from .models import AIConversation

@login_required
def ai_assistant_view(request):
    """
    Renders the Safety AI Chat Assistant interface.
    """
    conversations = AIConversation.objects.filter(user=request.user).order_by('-created_at')[:30]
    conversations = list(reversed(conversations))
    
    context = {
        'conversations': conversations,
        'active_nav': 'ai-assistant'
    }
    return render(request, 'ai/index.html', context)

@login_required
@require_POST
def ai_chat_api(request):
    """
    API endpoint for handling chat queries.
    """
    try:
        data = json.loads(request.body)
        message = data.get('message', '').strip()
        if not message:
            return JsonResponse({'status': 'error', 'message': 'Message is empty.'}, status=400)
            
        # Call the RAG and LLM service
        response_text = AIService.generate_chat_response(message)
        
        # Save conversation history
        AIConversation.objects.create(
            user=request.user,
            message=message,
            response=response_text
        )
        
        return JsonResponse({
            'status': 'success',
            'response': response_text
        })
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=500)
