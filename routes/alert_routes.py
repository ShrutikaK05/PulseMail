from flask import Blueprint, jsonify

from extensions import db
from models import Alert

alert_bp = Blueprint("alerts", __name__)


# View all alerts
@alert_bp.route("/api/alerts", methods=["GET"])
def get_alerts():

    alerts = Alert.query.order_by(
        Alert.created_at.desc()
    ).all()

    return jsonify([
        {
            "id": alert.id,
            "incident_id": alert.incident_id,
            "message": alert.message,
            "alert_type": alert.alert_type,
            "is_read": alert.is_read,
            "created_at": alert.created_at.isoformat()
        }
        for alert in alerts
    ]), 200


# Mark an alert as read
@alert_bp.route(
    "/api/alerts/<int:alert_id>/read",
    methods=["PUT"]
)
def mark_alert_read(alert_id):

    alert = db.session.get(Alert, alert_id)

    if not alert:
        return jsonify({
            "error": "Alert not found."
        }), 404

    alert.is_read = True
    db.session.commit()

    return jsonify({
        "message": "Alert marked as read successfully!",
        "alert_id": alert.id,
        "is_read": alert.is_read
    }), 200
    