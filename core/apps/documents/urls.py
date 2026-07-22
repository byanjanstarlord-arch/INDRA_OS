from django.urls import path
from .views import document_intelligence_view

urlpatterns = [
    path('', document_intelligence_view, name='document_intelligence'),
]
