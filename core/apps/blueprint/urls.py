from django.urls import path
from .views import blueprint_view

urlpatterns = [
    path('', blueprint_view, name='blueprint'),
]
