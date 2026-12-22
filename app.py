
from flask import Flask, jsonify, render_template

from config import Config
from extensions import db
import models

# API routes
from routes.service_routes import service_bp
from routes.monitoring_routes import monitoring_bp
from routes.incident_routes import incident_bp
from routes.alert_routes import alert_bp
from routes.email_simulation_routes import email_simulation_bp
from routes.dashboard_routes import dashboard_bp

# Automatic monitoring scheduler
from services.monitoring_scheduler import start_monitoring_scheduler


def create_app():
    app = Flask(__name__)

    app.config.from_object(Config)

    # Initialize database
    db.init_app(app)

    # Register API blueprints
    app.register_blueprint(service_bp)
    app.register_blueprint(monitoring_bp)
    app.register_blueprint(incident_bp)
    app.register_blueprint(alert_bp)
    app.register_blueprint(email_simulation_bp)
    app.register_blueprint(dashboard_bp)

    # FRONTEND PAGE ROUTES

    @app.route("/")
    def home():
        return render_template("dashboard.html")

    @app.route("/services")
    def services_page():
        return render_template("services.html")

    @app.route("/services/<int:service_id>/details")
    def service_details_page(service_id):
        return render_template(
            "service_details.html",
            service_id=service_id
        )

    @app.route("/incidents")
    def incidents_page():
        return render_template("incidents.html")

    @app.route("/alerts")
    def alerts_page():
        return render_template("alerts.html")

    @app.route("/simulations")
    def simulations_page():
        return render_template("simulations.html")

    @app.route("/analytics")
    def analytics_page():
        return render_template("analytics.html")

    # APPLICATION HEALTH CHECK
    @app.route("/api/health", methods=["GET"])
    def health_check():
        return jsonify({
            "application": "PulseMail",
            "status": "running",
            "message": "PulseMail backend is working successfully!"
        }), 200

    # Create database tables
    with app.app_context():
        db.create_all()

    return app


# Create Flask application
app = create_app()

# Start scheduler when application is imported.
# Render must use one Gunicorn worker to avoid duplicate schedulers.
start_monitoring_scheduler(app)


if __name__ == "__main__":

    # Local development
    app.run(
        debug=True,
        use_reloader=False
    )
