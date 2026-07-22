import uuid
from django.db import models
from django.conf import settings

class BaseQuerySet(models.QuerySet):
    def delete(self):
        """Soft delete all records in this queryset."""
        return super().update(is_deleted=True, is_active=False)

    def hard_delete(self):
        """Permanently delete all records in this queryset."""
        return super().delete()

    def alive(self):
        """Filter to only active, non-deleted records."""
        return self.filter(is_deleted=False)

    def dead(self):
        """Filter to only deleted records."""
        return self.filter(is_deleted=True)


class BaseManager(models.Manager):
    def get_queryset(self):
        """By default, return only non-deleted records."""
        return BaseQuerySet(self.model, using=self._db).alive()

    def all_with_deleted(self):
        """Return all records, including soft-deleted ones."""
        return BaseQuerySet(self.model, using=self._db)

    def hard_delete(self):
        """Permanently delete records."""
        return self.get_queryset().hard_delete()


class BaseModel(models.Model):
    """
    Abstract base model containing common audit fields, UUID primary key,
    and soft-delete functionality for INDRA OS.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)
    is_deleted = models.BooleanField(default=False)
    
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name='%(class)s_created',
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name='%(class)s_updated',
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    # Managers
    objects = BaseManager()
    all_objects = models.Manager()  # Backdoor manager to access deleted objects if needed

    class Meta:
        abstract = True

    def delete(self, using=None, keep_parents=False):
        """Perform soft delete by setting is_deleted flag."""
        self.is_deleted = True
        self.is_active = False
        self.save(update_fields=['is_deleted', 'is_active', 'updated_at'])

    def hard_delete(self, using=None, keep_parents=False):
        """Permanently delete the record from the database."""
        super().delete(using=using, keep_parents=keep_parents)


class AuditLog(models.Model):
    """
    AuditLog model to track all critical user actions and entity modifications.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='audit_logs'
    )
    action = models.CharField(max_length=255)
    entity_name = models.CharField(max_length=100)
    entity_id = models.UUIDField(null=True, blank=True)
    old_data = models.JSONField(default=dict, blank=True, null=True)
    new_data = models.JSONField(default=dict, blank=True, null=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user} - {self.action} - {self.entity_name} ({self.created_at})"

