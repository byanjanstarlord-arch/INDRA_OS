from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

from django.views.generic import RedirectView, TemplateView
from runtime.views import scenario_studio_view
from mission_control.views import incident_center_view

urlpatterns = [
    path('', TemplateView.as_view(template_name='landing.html'), name='landing'),
    path('admin/', admin.site.urls),
    path('accounts/', include('accounts.urls')),
    path('dashboard/', include('dashboard.urls')),
    path('mission-control/', include('mission_control.urls')),
    path('incidents/', incident_center_view, name='incident_center'),
    path('scenario-studio/', scenario_studio_view, name='scenario_studio'),
    path('workers/', include('workers.urls')),
    path('machines/', include('machines.urls')),
    path('permits/', include('permits.urls')),
    path('maintenance/', include('maintenance.urls')),
    path('blueprint/', include('blueprint.urls')),
    path('digital-twin/', include('digital_twin.urls')),
    path('vision-ai/', include('vision_ai.urls')),
    path('ai-assistant/', include('ai.urls')),
    path('documents/', include('documents.urls')),
    path('reports/', include('reports.urls')),
    path('analytics/', include('analytics.urls')),
    path('alerts/', TemplateView.as_view(template_name='alerts/index.html'), name='alerts'),
    path('settings/', TemplateView.as_view(template_name='settings/index.html'), name='settings'),
    path('api/', include('runtime.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
