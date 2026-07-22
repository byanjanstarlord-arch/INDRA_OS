from django.urls import path
from .views import machine_list_view

urlpatterns = [
    path('', machine_list_view, name='machine_list'),
]
