from django.contrib import admin
from .models import Report

@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ('report_name', 'report_type', 'generated_by', 'generated_at')
    list_filter = ('report_type',)
    search_fields = ('report_name',)
