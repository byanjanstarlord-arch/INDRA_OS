import logging
from core.models import AuditLog

logger = logging.getLogger('indra_os.audit')

def log_action(user, action, entity_name, entity_id=None, old_data=None, new_data=None, ip_address=None):
    """
    Utility function to log critical system and database actions to the AuditLog table.
    """
    try:
        # Resolve user to None if it is anonymous
        db_user = None
        if user and user.is_authenticated:
            db_user = user

        log_entry = AuditLog.objects.create(
            user=db_user,
            action=action,
            entity_name=entity_name,
            entity_id=entity_id,
            old_data=old_data or {},
            new_data=new_data or {},
            ip_address=ip_address
        )
        logger.info(f"Audit log created: User={user} Action={action} Entity={entity_name}")
        return log_entry
    except Exception as e:
        logger.error(f"Failed to create audit log entry: {str(e)}", exc_info=True)
        return None
