from django.contrib import admin
from .models import WorkPermit, PermitApproval, PermitChecklist

@admin.register(WorkPermit)
class WorkPermitAdmin(admin.ModelAdmin):
    list_display = ('permit_number', 'permit_type', 'title', 'worker', 'supervisor', 'zone', 'status')
    list_filter = ('permit_type', 'status', 'zone')
    search_fields = ('permit_number', 'title', 'worker__first_name', 'worker__last_name')


@admin.register(PermitApproval)
class PermitApprovalAdmin(admin.ModelAdmin):
    list_display = ('permit', 'approver', 'approval_status', 'approved_at')
    list_filter = ('approval_status',)
    search_fields = ('permit__permit_number', 'approver__username')


@admin.register(PermitChecklist)
class PermitChecklistAdmin(admin.ModelAdmin):
    list_display = ('permit', 'checklist_item', 'completed', 'completed_by')
    list_filter = ('completed',)
    search_fields = ('permit__permit_number',)
