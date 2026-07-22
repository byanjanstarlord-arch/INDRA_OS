from django.urls import path
from .views import permit_list_view

urlpatterns = [
    path('', permit_list_view, name='permit_list'),
]
