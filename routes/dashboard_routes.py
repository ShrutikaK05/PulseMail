
from flask import Blueprint, jsonify

from models import (
    EmailService,
    Incident,
    EmailSimulation
)

dashboard_bp = Blueprint(
    "dashboard",
    __name__
)


# Get dashboard statistics
@dashboard_bp.route(
    "/api/dashboard/stats",
    methods=["GET"]
)
def get_dashboard_stats():

    total_services = EmailService.query.count()

    operational_services = EmailService.query.filter_by(
        status="Operational"
    ).count()

    down_services = EmailService.query.filter_by(
        status="Down"
    ).count()

    total_incidents = Incident.query.count()

    open_incidents = Incident.query.filter_by(
        status="Open"
    ).count()

    total_emails = EmailSimulation.query.count()

    delivered_emails = EmailSimulation.query.filter_by(
        delivery_status="Delivered"
    ).count()

    failed_emails = EmailSimulation.query.filter_by(
        delivery_status="Failed"
    ).count()

    return jsonify({
        "services": {
            "total": total_services,
            "operational": operational_services,
            "down": down_services
        },
        "incidents": {
            "total": total_incidents,
            "open": open_incidents
        },
        "emails": {
            "total": total_emails,
            "delivered": delivered_emails,
            "failed": failed_emails
        }
    }), 200
    