# PulseMail – Email Service Reliability & Outage Monitoring System

PulseMail is a Python Flask-based web application designed to monitor email service availability, track service incidents, generate alerts, simulate email delivery outcomes, and visualize reliability metrics through an interactive dashboard.

The project demonstrates practical backend development, REST API integration, automated monitoring, database management, and frontend visualization.

## Features

- **Dashboard:** Overview of service health and monitoring activity.
- **Email Services:** Manage and monitor configured service endpoints.
- **Automated Monitoring:** Periodically checks service availability and response time.
- **Incident Management:** Tracks service outages and recovery.
- **Alert Management:** Generates and manages monitoring alerts.
- **Email Simulations:** Demonstrates synthetic email delivery success and failure scenarios without sending real emails.
- **Analytics & Reports:** Visualizes monitoring history, response times, incidents, and simulation results.
- **Service Details:** Displays individual service monitoring history and performance graphs.

## Technology Stack

| Component | Technologies |
|---|---|
| Backend | Python, Flask |
| Frontend | HTML, CSS, JavaScript |
| Database | PostgreSQL-compatible SQLAlchemy configuration |
| ORM | SQLAlchemy |
| Scheduling | APScheduler |
| Charts | Chart.js |
| API | REST API |
| Version Control | Git and GitHub |

## Project Architecture

1. **Application Layer:** Flask handles incoming HTTP requests and application logic.
2. **API Layer:** REST API routes manage services, monitoring checks, incidents, and alerts.
3. **Monitoring Layer:** Checks configured public service endpoints and records availability and response times.
4. **Scheduler:** APScheduler runs automated monitoring checks at scheduled intervals.
5. **Database Layer:** SQLAlchemy manages application data and database operations.
6. **Frontend Layer:** HTML, CSS, JavaScript, and Chart.js display monitoring information and analytics.

## Project Structure

```text
PulseMail/
├── .github/
│   └── workflows/
├── routes/
├── services/
├── static/
│   ├── css/
│   └── js/
├── templates/
├── app.py
├── build_pages.py
├── config.py
├── extensions.py
├── models.py
├── requirements.txt
└── README.md
```

## Installation and Setup

### Prerequisites

- Python 3.10 or later
- pip
- Git
- PostgreSQL, if using PostgreSQL as the configured database

### 1. Clone the repository

```bash
git clone https://github.com/ShrutikaK05/PulseMail.git
cd PulseMail
```

### 2. Create a virtual environment

```bash
python -m venv .venv
```

Activate the virtual environment on Windows:

```powershell
.venv\Scripts\Activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root and configure the database connection and other required settings according to the application configuration.

**Important:** Do not upload `.env`, database credentials, or other sensitive information to GitHub.

### 5. Run the application

```bash
python app.py
```

Open your browser and visit:

```text
http://127.0.0.1:5000
```

## Monitoring Scope and Privacy

- PulseMail monitors configured public service endpoints.
- It does not connect to personal Outlook accounts or access inbox contents.
- It does not require personal email account credentials.
- Email simulations are synthetic demonstrations and do not send actual emails.

## Future Enhancements

- More configurable monitoring intervals.
- Advanced incident reporting.
- Improved alert notification integrations.
- Additional service reliability metrics.
- Enhanced automated testing.

## Author

**Shrutika Khedekar**

- **GitHub:** [ShrutikaK05](https://github.com/ShrutikaK05)
- **LinkedIn:** [Shrutika Khedekar](https://www.linkedin.com/in/shrutika-k-0aa51b228/)

---

*PulseMail is a software development project built to demonstrate practical Python, Flask, REST API development, database management, automated monitoring, and service reliability concepts.*
