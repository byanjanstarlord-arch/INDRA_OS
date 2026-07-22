from django.urls import path
from .views import mission_control_view

urlpatterns = [
    path('', mission_control_view, name='mission_control'),
]
