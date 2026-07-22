from django.urls import path
from .views import maintenance_list_view

urlpatterns = [
    path('', maintenance_list_view, name='maintenance_list'),
]
