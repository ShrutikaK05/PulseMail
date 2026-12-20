
import logging
from datetime import datetime

from apscheduler.schedulers.background import BackgroundScheduler

from extensions import db
from models import EmailService
from services.monitoring_service import check_service


logger = logging.getLogger(__name__)

scheduler = BackgroundScheduler()


def run_automatic_monitoring(app):

    with app.app_context():

        services = EmailService.query.all()

        if not services:
            logger.info("PulseMail: No email services to monitor.")
            return

        logger.info(
            "PulseMail: Starting automatic monitoring for %s services.",
            len(services)
        )

        for service in services:

            service_id = service.id

            try:
                result, status_code = check_service(service_id)

                logger.info(
                    "Automatic monitoring result: %s",
                    result
                )

            except Exception:
                db.session.rollback()

                logger.exception(
                    "Monitoring failed for service ID %s",
                    service_id
                )

        db.session.remove()


def start_monitoring_scheduler(app):

    if scheduler.running:
        return

    scheduler.add_job(
        func=run_automatic_monitoring,
        trigger="interval",
        minutes=5,
        args=[app],
        id="pulsemail_automatic_monitoring",
        name="PulseMail Automatic Service Monitoring",
        replace_existing=True,
        max_instances=1,
        coalesce=True,
        next_run_time=datetime.now()
    )

    scheduler.start()

    logger.info(
        "PulseMail automatic monitoring scheduler started."
    )
