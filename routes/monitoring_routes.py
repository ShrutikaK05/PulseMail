from flask import Blueprint, jsonify

from extensions import db
from services.monitoring_service import check_service
from models import MonitoringCheck, EmailService

monitoring_bp = Blueprint("monitoring", __name__)


# Check a particular email service
@monitoring_bp.route(
    "/api/services/<int:service_id>/check",
    methods=["POST"]
)
def monitor_service(service_id):
    result, status_code = check_service(service_id)

    return jsonify(result), status_code


# Get overall historical monitoring data
@monitoring_bp.route(
    "/api/monitoring/history",
    methods=["GET"]
)
def get_monitoring_history():

    checks = (
        MonitoringCheck.query
        .order_by(MonitoringCheck.checked_at.desc())
        .limit(50)
        .all()
    )

    checks.reverse()

    records = [
        {
            "id": check.id,
            "service_id": check.service_id,
            "response_time": check.response_time,
            "status_code": check.status_code,
            "is_available": check.is_available,
            "error_message": check.error_message,
            "checked_at": (
                check.checked_at.isoformat()
                if check.checked_at else None
            )
        }
        for check in checks
    ]

    response_times = [
        check.response_time
        for check in checks
        if check.response_time is not None
    ]

    average_response_time = (
        round(sum(response_times) / len(response_times), 2)
        if response_times else 0
    )

    return jsonify({
        "total_checks": len(records),
        "average_response_time": average_response_time,
        "fastest_response_time": (
            min(response_times) if response_times else 0
        ),
        "slowest_response_time": (
            max(response_times) if response_times else 0
        ),
        "checks": records
    }), 200


# Get monitoring history for one specific service
@monitoring_bp.route(
    "/api/monitoring/history/<int:service_id>",
    methods=["GET"]
)
def get_service_monitoring_history(service_id):

    service = db.session.get(EmailService, service_id)

    if service is None:
        return jsonify({
            "error": "Email service not found."
        }), 404

    checks = (
        MonitoringCheck.query
        .filter_by(service_id=service_id)
        .order_by(MonitoringCheck.checked_at.desc())
        .limit(50)
        .all()
    )

    checks.reverse()

    records = [
        {
            "id": check.id,
            "response_time": check.response_time,
            "status_code": check.status_code,
            "is_available": check.is_available,
            "error_message": check.error_message,
            "checked_at": (
                check.checked_at.isoformat()
                if check.checked_at else None
            )
        }
        for check in checks
    ]

    response_times = [
        check.response_time
        for check in checks
        if check.response_time is not None
    ]

    return jsonify({
        "service": {
            "id": service.id,
            "name": service.name,
            "endpoint": service.endpoint,
            "status": service.status
        },
        "total_checks": len(records),
        "average_response_time": (
            round(sum(response_times) / len(response_times), 2)
            if response_times else 0
        ),
        "fastest_response_time": (
            min(response_times) if response_times else 0
        ),
        "slowest_response_time": (
            max(response_times) if response_times else 0
        ),
        "checks": records
    }), 200
