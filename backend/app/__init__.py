import logging

from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from pymongo.errors import PyMongoError
from werkzeug.exceptions import HTTPException

from app.config import Config
from app.db import init_db
from app.utils.responses import error


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    app.url_map.strict_slashes = False

    origins = [o.strip() for o in app.config["FRONTEND_ORIGIN"].split(",") if o.strip()]
    CORS(app, resources={r"/api/*": {"origins": origins}})

    jwt = JWTManager(app)
    init_db(app)

    @jwt.unauthorized_loader
    def _missing(_reason):
        return error("Login required", 401)

    @jwt.invalid_token_loader
    def _invalid(_reason):
        return error("Invalid token", 401)

    @jwt.expired_token_loader
    def _expired(_header, _payload):
        return error("Session expired, please login again", 401)

    @app.errorhandler(HTTPException)
    def _http(e):
        messages = {404: "Resource not found", 405: "Method not allowed", 415: "Send JSON data"}
        return error(messages.get(e.code, e.name), e.code)

    @app.errorhandler(PyMongoError)
    def _db_error(e):
        logging.exception("Database error")
        return error("Database error. Please try again later", 500)

    @app.errorhandler(Exception)
    def _unexpected(e):
        logging.exception("Unexpected error")
        return error("Unexpected server error", 500)

    from app.routes.auth import bp as auth_bp
    from app.routes.events import bp as events_bp
    from app.routes.registrations import bp as reg_bp
    from app.routes.participants import bp as participants_bp
    from app.routes.dashboard import bp as dashboard_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(events_bp, url_prefix="/api/events")
    app.register_blueprint(reg_bp, url_prefix="/api")
    app.register_blueprint(participants_bp, url_prefix="/api/participants")
    app.register_blueprint(dashboard_bp, url_prefix="/api")

    @app.get("/api/health")
    def health():
        return {"success": True, "message": "ok", "data": {}}

    return app
