from models import AdminAuditLog

async def create_audit_log(
    db,
    admin_user_id: int,
    action_type: str,
    module: str,
    description: str
):

    log = AdminAuditLog(
        admin_user_id=admin_user_id,
        action_type=action_type,
        module=module,
        description=description
    )

    db.add(log)
    