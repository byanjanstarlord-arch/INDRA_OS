from django.urls import path
from .views import ai_assistant_view, ai_chat_api

urlpatterns = [
    path('', ai_assistant_view, name='ai_assistant'),
    path('chat/', ai_chat_api, name='ai_chat_api'),
]
