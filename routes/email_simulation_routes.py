
from flask import Blueprint, request, jsonify

from services.email_simulation_service import simulate_email_delivery
from models import EmailSimulation

email_simulation_bp = Blueprint(
    "email_simulation",
    __name__
)


# Simulate email delivery
@email_simulation_bp.route(
    "/api/email-simulations",
    methods=["POST"]
)
def create_email_simulation():

    data = request.get_json()

    if not data or not data.get("recipient") or not data.get("subject"):
        return jsonify({
            "error": "Recipient and subject are required."
        }), 400

    result = simulate_email_delivery(
        recipient=data["recipient"],
        subject=data["subject"]
    )

    return jsonify({
        "message": "Email delivery simulation completed!",
        "result": result
    }), 201


# View email simulation history
@email_simulation_bp.route(
    "/api/email-simulations",
    methods=["GET"]
)
def get_email_simulations():

    simulations = EmailSimulation.query.order_by(
        EmailSimulation.created_at.desc()
    ).all()

    return jsonify([
        {
            "id": simulation.id,
            "recipient": simulation.recipient,
            "subject": simulation.subject,
            "delivery_status": simulation.delivery_status,
            "simulated_delay": simulation.simulated_delay,
            "error_message": simulation.error_message,
            "created_at": simulation.created_at.isoformat()
        }
        for simulation in simulations
    ]), 200

    