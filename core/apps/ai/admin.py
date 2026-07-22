from django.contrib import admin
from .models import AIConversation, AIRecommendation, RiskAssessment

@admin.register(AIConversation)
class AIConversationAdmin(admin.ModelAdmin):
    list_display = ('user', 'session_id', 'created_at')
    search_fields = ('message', 'response')

@admin.register(AIRecommendation)
class AIRecommendationAdmin(admin.ModelAdmin):
    list_display = ('id', 'status', 'created_at')
    list_filter = ('status',)

@admin.register(RiskAssessment)
class RiskAssessmentAdmin(admin.ModelAdmin):
    list_display = ('id', 'risk_level', 'risk_score', 'generated_at')
    list_filter = ('risk_level',)
