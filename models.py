
from datetime import datetime, timezone

from extensions import db


def current_time():
    return datetime.now(timezone.utc)


# 1. Email Service Model
class EmailService(db.Model):
    __tablename__ = "email_services"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    endpoint = db.Column(db.String(500), nullable=False)
    description = db.Column(db.Text)
    status = db.Column(db.String(30), default="Unknown", nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=current_time)

    checks = db.relationship(
        "MonitoringCheck",
        back_populates="service",
        cascade="all, delete-orphan"
    )

    incidents = db.relationship(
        "Incident",
        back_populates="service",
        cascade="all, delete-orphan"
    )


# 2. Monitoring Check Model
class MonitoringCheck(db.Model):
    __tablename__ = "monitoring_checks"

    id = db.Column(db.Integer, primary_key=True)
    service_id = db.Column(
        db.Integer,
        db.ForeignKey("email_services.id"),
        nullable=False
    )
    response_time = db.Column(db.Float)
    status_code = db.Column(db.Integer)
    is_available = db.Column(db.Boolean, default=False)
    error_message = db.Column(db.Text)
    checked_at = db.Column(db.DateTime(timezone=True), default=current_time)

    service = db.relationship("EmailService", back_populates="checks")


# 3. Incident Model
class Incident(db.Model):
    __tablename__ = "incidents"

    id = db.Column(db.Integer, primary_key=True)
    service_id = db.Column(
        db.Integer,
        db.ForeignKey("email_services.id"),
        nullable=False
    )
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    severity = db.Column(db.String(30), default="Medium")
    status = db.Column(db.String(30), default="Open")
    started_at = db.Column(db.DateTime(timezone=True), default=current_time)
    resolved_at = db.Column(db.DateTime(timezone=True))

    service = db.relationship("EmailService", back_populates="incidents")

    alerts = db.relationship(
        "Alert",
        back_populates="incident",
        cascade="all, delete-orphan"
    )


# 4. Alert Model
class Alert(db.Model):
    __tablename__ = "alerts"

    id = db.Column(db.Integer, primary_key=True)
    incident_id = db.Column(
        db.Integer,
        db.ForeignKey("incidents.id"),
        nullable=False
    )
    message = db.Column(db.Text, nullable=False)
    alert_type = db.Column(db.String(50), default="Service Outage")
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime(timezone=True), default=current_time)

    incident = db.relationship("Incident", back_populates="alerts")


# 5. Email Simulation Model
class EmailSimulation(db.Model):
    __tablename__ = "email_simulations"

    id = db.Column(db.Integer, primary_key=True)
    recipient = db.Column(db.String(255), nullable=False)
    subject = db.Column(db.String(255), nullable=False)
    delivery_status = db.Column(db.String(30), default="Pending")
    simulated_delay = db.Column(db.Float, default=0)
    error_message = db.Column(db.Text)
    created_at = db.Column(db.DateTime(timezone=True), default=current_time)

