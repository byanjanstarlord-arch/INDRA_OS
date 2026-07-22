from django.urls import path
from .views import digital_twin_view

urlpatterns = [
    path('', digital_twin_view, name='digital_twin'),
]
