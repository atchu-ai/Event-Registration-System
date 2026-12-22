from flask import jsonify


def success(message="", data=None, status=200):
    return jsonify({"success": True, "message": message, "data": data if data is not None else {}}), status


def error(message, status=400, errors=None):
    return jsonify({"success": False, "message": message, "errors": errors or {}}), status
