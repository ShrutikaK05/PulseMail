
from flask import Blueprint, request, jsonify

from extensions import db
from models import EmailService

service_bp = Blueprint("services", __name__)


# Add a new email service
@service_bp.route("/api/services", methods=["POST"])
def add_service():
    data = request.get_json()

    if not data or not data.get("name") or not data.get("endpoint"):
        return jsonify({
            "error": "Service name and endpoint are required."
        }), 400

    new_service = EmailService(
        name=data["name"],
        endpoint=data["endpoint"],
        description=data.get("description", ""),
        status="Unknown"
    )

    db.session.add(new_service)
    db.session.commit()

    return jsonify({
        "message": "Email service added successfully!",
        "service": {
            "id": new_service.id,
            "name": new_service.name,
            "endpoint": new_service.endpoint,
            "status": new_service.status
        }
    }), 201


# View all email services
@service_bp.route("/api/services", methods=["GET"])
def get_services():
    services = EmailService.query.all()

    return jsonify([
        {
            "id": service.id,
            "name": service.name,
            "endpoint": service.endpoint,
            "description": service.description,
            "status": service.status
        }
        for service in services
    ]), 200


# Delete an email service and its related records
@service_bp.route("/api/services/<int:service_id>", methods=["DELETE"])
def delete_service(service_id):
    service = db.session.get(EmailService, service_id)

    if service is None:
        return jsonify({
            "error": "Email service not found."
        }), 404

    db.session.delete(service)
    db.session.commit()

    return jsonify({
        "message": f"{service.name} and its related records were deleted successfully."
    }), 200
