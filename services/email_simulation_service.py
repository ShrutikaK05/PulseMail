import random
import time

from extensions import db
from models import EmailSimulation


def simulate_email_delivery(recipient, subject):

    # Create a new email simulation record
    simulation = EmailSimulation(
        recipient=recipient,
        subject=subject,
        delivery_status="Pending"
    )

    db.session.add(simulation)
    db.session.commit()

    # Simulate email processing delay
    simulated_delay = round(random.uniform(1, 5), 2)
    time.sleep(simulated_delay)

    # Simulate delivery success or failure
    delivery_success = random.random() < 0.85

    if delivery_success:
        simulation.delivery_status = "Delivered"
        simulation.error_message = None
    else:
        simulation.delivery_status = "Failed"
        simulation.error_message = (
            "Simulated email delivery failure."
        )

    simulation.simulated_delay = simulated_delay

    db.session.commit()

    return {
        "id": simulation.id,
        "recipient": simulation.recipient,
        "subject": simulation.subject,
        "delivery_status": simulation.delivery_status,
        "simulated_delay": simulation.simulated_delay,
        "error_message": simulation.error_message
    }
    