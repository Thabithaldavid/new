from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

orders = []

@app.route("/")
def home():
    return render_template("role_select.html")

@app.route("/login/<role>")
def login(role):
    return render_template("login.html", role=role.capitalize())

@app.route("/worker/dashboard")
def worker_dashboard():
    return render_template("worker_dashboard.html")

@app.route("/owner/dashboard")
def owner_dashboard():
    return render_template("owner_dashboard.html")

@app.route("/worker/save_order", methods=["POST"])
def save_order():
    data = request.get_json()
    data["status"] = "Pending"
    orders.append(data)
    return jsonify(success=True)

@app.route("/owner/get_orders")
def get_orders():
    return jsonify(orders)

if __name__ == "__main__":
    app.run(debug=True)
