from django.urls import path
from .views import worker_list_view

urlpatterns = [
    path('', worker_list_view, name='worker_list'),
]
