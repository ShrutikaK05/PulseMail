import argparse
import os
import re
from pathlib import Path

os.environ.setdefault("DATABASE_URL", "sqlite://")

from app import app


PAGES = (
    ("/", "index.html"),
    ("/services", "services/index.html"),
    ("/services/1/details", "services/1/details/index.html"),
    ("/incidents", "incidents/index.html"),
    ("/alerts", "alerts/index.html"),
    ("/simulations", "simulations/index.html"),
    ("/analytics", "analytics/index.html"),
)

PREVIEW_BANNER = """
<div class="pages-preview-banner" role="note">
    Static preview: GitHub Pages cannot run PulseMail's Flask backend.
    Live monitoring, stored data, and form actions are unavailable here.
</div>
"""


def build_site(output_dir, base_path):
    output_dir = Path(output_dir)
    base_path = base_path.rstrip("/")
    if base_path and not base_path.startswith("/"):
        raise ValueError("The Pages base path must start with '/' or be empty.")

    output_dir.mkdir(parents=True, exist_ok=True)

    with app.test_client() as client:
        for route, relative_path in PAGES:
            response = client.get(route)
            if response.status_code != 200:
                raise RuntimeError(
                    "Could not render %s (HTTP %s)"
                    % (route, response.status_code)
                )

            html = response.get_data(as_text=True)
            html = re.sub(
                r'\s*<script src="/static/js/[^"]+"></script>',
                "",
                html,
            )
            html = re.sub(
                r"""((?:href|src)=["'])/static/""",
                lambda match: match.group(1) + base_path + "/static/",
                html,
            )

            for path in ("/services", "/incidents", "/alerts",
                         "/simulations", "/analytics"):
                html = html.replace(
                    'href="%s"' % path,
                    'href="%s%s/"' % (base_path, path),
                )
            html = html.replace('href="/"', 'href="%s/"' % base_path)

            html = html.replace("Live Monitoring", "Static preview")
            html = html.replace("Live Data", "Preview only")
            html = html.replace("Live Metrics", "Preview only")
            html = html.replace("Live Report", "Preview only")
            html = html.replace("System Online", "Static preview")
            html = html.replace("Monitoring active", "Backend unavailable")
            html = html.replace(
                '<section class="page-content">',
                '<section class="page-content">' + PREVIEW_BANNER,
            )
            html = html.replace(
                "</head>",
                '<link rel="stylesheet" href="%s/static/css/pages-preview.css">'
                "</head>" % base_path,
            )
            html = html.replace(
                "</body>",
                '<script src="%s/static/js/pages-preview.js"></script>'
                "</body>" % base_path,
            )

            page_path = output_dir / relative_path
            page_path.parent.mkdir(parents=True, exist_ok=True)
            page_path.write_text(html, encoding="utf-8")

    for source in Path("static").rglob("*"):
        if source.is_file():
            target = output_dir / source
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(source.read_bytes())
    (output_dir / ".nojekyll").write_text("", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Build a static GitHub Pages preview of PulseMail."
    )
    parser.add_argument("--output-dir", default="_site")
    parser.add_argument(
        "--base-path",
        default=os.environ.get("PAGES_BASE_PATH", "/PulseMail"),
        help="Repository Pages path, such as /PulseMail; use '' for a user site.",
    )
    args = parser.parse_args()
    build_site(args.output_dir, args.base_path)
