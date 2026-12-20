from flask import Blueprint, jsonify

from extensions import db
from models import Incident

incident_bp = Blueprint("incidents", __name__)


# View all incidents
@incident_bp.route("/api/incidents", methods=["GET"])
def get_incidents():
    incidents = Incident.query.order_by(
        Incident.started_at.desc()
    ).all()

    return jsonify([
        {
            "id": incident.id,
            "service_id": incident.service_id,
            "title": incident.title,
            "description": incident.description,
            "severity": incident.severity,
            "status": incident.status,
            "started_at": incident.started_at.isoformat(),
            "resolved_at": (
                incident.resolved_at.isoformat()
                if incident.resolved_at else None
            )
        }
        for incident in incidents
    ]), 200


# Resolve an incident
@incident_bp.route(
    "/api/incidents/<int:incident_id>/resolve",
    methods=["PUT"]
)
def resolve_incident(incident_id):
    incident = db.session.get(Incident, incident_id)

    if not incident:
        return jsonify({
            "error": "Incident not found."
        }), 404

    from models import current_time

    incident.status = "Resolved"
    incident.resolved_at = current_time()

    db.session.commit()

    return jsonify({
        "message": "Incident resolved successfully!",
        "incident_id": incident.id,
        "status": incident.status
    }), 200
