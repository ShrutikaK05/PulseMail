
import time
import requests

from config import Config
from extensions import db
from models import (
    EmailService,
    MonitoringCheck,
    Incident,
    Alert,
    current_time
)


def check_service(service_id):

    # Find the email service
    service = db.session.get(EmailService, service_id)

    if not service:
        return {"error": "Email service not found."}, 404

    start_time = time.monotonic()

    try:
        response = requests.get(
            service.endpoint,
            timeout=Config.REQUEST_TIMEOUT
        )

        response_time = round(
            (time.monotonic() - start_time) * 1000, 2
        )

        is_available = response.status_code < 500
        status_code = response.status_code

        error_message = None

        if not is_available:
            error_message = (
                f"Server returned status code {response.status_code}"
            )

    except requests.RequestException as error:

        response_time = round(
            (time.monotonic() - start_time) * 1000, 2
        )

        is_available = False
        status_code = None
        error_message = str(error)

    # Update service status
    service.status = (
        "Operational" if is_available else "Down"
    )

    # Save monitoring result
    monitoring_check = MonitoringCheck(
        service_id=service.id,
        response_time=response_time,
        status_code=status_code,
        is_available=is_available,
        error_message=error_message
    )

    db.session.add(monitoring_check)

    # Check for an existing open incident
    open_incident = Incident.query.filter_by(
        service_id=service.id,
        status="Open"
    ).first()

    if not is_available:

        # Create an incident only if one is not already open
        if not open_incident:

            new_incident = Incident(
                service_id=service.id,
                title=f"{service.name} Service Outage",
                description=error_message,
                severity="High",
                status="Open"
            )

            db.session.add(new_incident)
            db.session.flush()

            # Generate outage alert
            new_alert = Alert(
                incident_id=new_incident.id,
                message=f"{service.name} is currently down!",
                alert_type="Service Outage"
            )

            db.session.add(new_alert)

    else:

        # Automatically resolve an open incident after recovery
        if open_incident:

            open_incident.status = "Resolved"
            open_incident.resolved_at = current_time()

            recovery_alert = Alert(
                incident_id=open_incident.id,
                message=f"{service.name} has recovered!",
                alert_type="Service Recovery"
            )

            db.session.add(recovery_alert)

    db.session.commit()

    return {
        "service": service.name,
        "status": service.status,
        "response_time_ms": response_time,
        "status_code": status_code,
        "is_available": is_available,
        "error": error_message
    }, 200
