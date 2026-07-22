from django.urls import path
from .views import vision_ai_view

urlpatterns = [
    path('', vision_ai_view, name='vision_ai'),
]
