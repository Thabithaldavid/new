from flask import Flask, render_template, request, jsonify, redirect, session
from datetime import datetime, timedelta
from pymongo import MongoClient
from bson.objectid import ObjectId

try:
    from flask_mail import Mail, Message
except:
    Mail = None
    Message = None


# ---------------- Flask App ----------------

app = Flask(__name__)
app.secret_key = "secret123"


# ---------------- MongoDB ----------------

client = MongoClient("mongodb://localhost:27017/")
db = client["marketing_db"]

orders_collection = db["orders"]
users_collection = db["users"]
inventory_collection = db["inventory"]


# ---------------- Email Config ----------------

app.config.update(
    MAIL_SERVER='smtp.gmail.com',
    MAIL_PORT=587,
    MAIL_USE_TLS=True,
    MAIL_USERNAME='thabee2004@gmail.com',
    MAIL_PASSWORD='lbxmqgcolvntqyiq',
    MAIL_DEFAULT_SENDER='thabee2004@gmail.com'
)

mail = Mail(app) if Mail else None

OWNER_EMAIL = "thabee2004@gmail.com"


# ---------------- Home ----------------

@app.route("/")
def home():
    return render_template("welcome.html")


# ---------------- Login Page ----------------

@app.route("/login/<role>")
def login(role):
    return render_template("login.html", role=role)


# ---------------- Login API ----------------

@app.route("/api/login", methods=["POST"])
def api_login():

    data = request.get_json()

    username = data.get("username")
    password = data.get("password")
    role = data.get("role")

    try:

        user = users_collection.find_one({
            "username": username,
            "role": role
        })

        if not user:
            return jsonify(success=False, error="User not found"), 401

        if user["password"] != password:
            return jsonify(success=False, error="Invalid password"), 401

        session["user_id"] = str(user["_id"])
        session["username"] = username
        session["role"] = role

        return jsonify(
            success=True,
            redirect_url=f"/{role}/dashboard"
        )

    except Exception as e:
        print("Login error:", e)
        return jsonify(success=False, error="Error occurred during login"), 500


# ---------------- Logout ----------------

@app.route("/api/logout", methods=["POST"])
def logout():

    session.clear()
    return jsonify(success=True)


# ---------------- Dashboards ----------------

@app.route("/customer/dashboard")
def customer_dashboard():

    if session.get("role") != "customer":
        return redirect("/login/customer")

    return render_template(
        "customer_dashboard.html",
        username=session.get("username")
    )


@app.route("/worker/dashboard")
def worker_dashboard():

    if session.get("role") != "worker":
        return redirect("/login/worker")

    # Low stock alert logic
    LOW_STOCK_THRESHOLD = 20
    inventory = list(inventory_collection.find({}))
    low_stock_alerts = [
        {
            "product": item.get("product"),
            "size": item.get("size"),
            "quantity": item.get("quantity", 0)
        }
        for item in inventory if item.get("quantity", 0) < LOW_STOCK_THRESHOLD
    ]

    return render_template(
        "worker_dashboard.html",
        username=session.get("username"),
        low_stock_alerts=low_stock_alerts
    )


@app.route("/owner/dashboard")
def owner_dashboard():

    if session.get("role") != "owner":
        return redirect("/login/owner")

    delivered = orders_collection.count_documents({"status": "Delivered"})
    pending = orders_collection.count_documents({"status": "Pending"})

    # Low stock alert logic
    LOW_STOCK_THRESHOLD = 20
    inventory = list(inventory_collection.find({}))
    low_stock_alerts = [
        {
            "product": item.get("product"),
            "brand": item.get("brand", "-"),
            "size": item.get("size"),
            "color": item.get("color", "-"),
            "layers": item.get("layers", "-"),
            "unit_price": item.get("unit_price", "-"),
            "quantity": item.get("quantity", 0)
        }
        for item in inventory if item.get("quantity", 0) < LOW_STOCK_THRESHOLD
    ]

    return render_template(
        "owner_dashboard.html",
        delivered_count=delivered,
        pending_count=pending,
        username=session.get("username"),
        low_stock_alerts=low_stock_alerts
    )


# ---------------- Worker Inventory ----------------

@app.route("/worker/get_inventory")
def worker_get_inventory():

    if session.get("role") != "worker":
        return jsonify(success=False, error="Unauthorized"), 401

    inventory = list(inventory_collection.find({}))

    items = []

    for item in inventory:
        items.append({
            "product": item.get("product"),
            "brand": item.get("brand", "-"),
            "size": item.get("size"),
            "color": item.get("color", "-"),
            "layers": item.get("layers", "-"),
            "quantity": item.get("quantity", 20)
        })
    return jsonify(success=True, inventory=items)


# ---------------- Save Order ----------------

@app.route("/worker/save_order", methods=["POST"])
def save_order():

    print("save_order called")
    data = request.get_json()

    qty = int(data.get("qty", 0))

    inventory = inventory_collection.find_one({
        "product": data.get("product"),
        "size": data.get("size")
    })

    if not inventory or inventory.get("quantity", 0) < qty:
        print("Insufficient stock or inventory not found")
        return jsonify(
            success=False,
            error="Insufficient stock"
        )

    order_date = datetime.now()
    estimated_delivery = order_date + timedelta(days=7)

    data["status"] = "Pending"
    data["created_at"] = order_date
    data["estimated_delivery"] = estimated_delivery

    print("Inventory check passed")
    result = orders_collection.insert_one(data)

    print("Order inserted into DB")
    order_id = str(result.inserted_id)

    # Auto-create customer user if not exists
    customer_name = data.get('customer')
    if customer_name:
        existing_customer = users_collection.find_one({"username": customer_name, "role": "customer"})
        if not existing_customer:
            users_collection.insert_one({
                "username": customer_name,
                "password": "1234",
                "role": "customer"
            })

    # reduce stock
    inventory_collection.update_one(
        {"_id": inventory["_id"]},
        {"$inc": {"quantity": -qty}}
    )
    print("Inventory updated")

    # -------- Owner Email --------

    print("Preparing to send owner email")
    try:
        if mail:
            msg = Message(
                subject="New Order Received",
                recipients=[OWNER_EMAIL]
            )
            msg.body = f"""
New Order Submitted

Order ID : {order_id}
Worker : {data.get('worker')}
Customer : {data.get('customer')}
Product : {data.get('product')}
Brand : {data.get('brand')}
Colour : {data.get('color')}
Size : {data.get('size')}
Quantity : {qty}
Total Price : ₹{data.get('totalPrice')}
"""
            mail.send(msg)
            print("Owner email sent to:", OWNER_EMAIL)
    except Exception as e:
        print("Owner email failed:", e)

    # -------- Customer Email --------

    print("Preparing to send customer email")
    try:
        customer_email = data.get("customer_email")
        if customer_email and mail:
            msg2 = Message(
                subject="Order Confirmation",
                recipients=[customer_email]
            )
            msg2.body = f"""
Hello {data.get('customer')},
Your order has been successfully placed.
Order ID : {order_id}
Product : {data.get('product')}
Brand : {data.get('brand')}
Colour : {data.get('color')}
Size : {data.get('size')}
Quantity : {qty}
Estimated Delivery : {estimated_delivery.strftime('%Y-%m-%d')}
Thank you for your order.
"""
            mail.send(msg2)
            print("Customer email sent to:", customer_email)
    except Exception as e:
        print("Customer email failed:", e)

    return jsonify(
        success=True,
        order_id=order_id
    )


# ---------------- Get Orders ----------------
@app.route("/customer/get_orders")
def customer_get_orders():
    if session.get("role") != "customer":
        return jsonify({"error": "Unauthorized"}), 401
    username = session.get("username")
    docs = list(orders_collection.find({"customer": username}))
    orders = []
    for d in docs:
        item = {k: v for k, v in d.items() if k != "_id"}
        item["id"] = str(d["_id"])
        orders.append(item)
    return jsonify(success=True, orders=orders)

@app.route("/owner/get_orders")
def get_orders():

    docs = list(orders_collection.find({}))

    orders = []

    for d in docs:

        item = {k: v for k, v in d.items() if k != "_id"}
        item["id"] = str(d["_id"])

        orders.append(item)

    return jsonify(orders)



# ---------------- Feedback Submission ----------------
from datetime import datetime

@app.route("/api/feedback/submit", methods=["POST"])
def submit_feedback():
    if session.get("role") != "customer":
        return jsonify(success=False, error="Unauthorized"), 401
    data = request.get_json()
    order_id = data.get("order_id")
    rating = data.get("rating")
    comments = data.get("comments", "")
    if not order_id or not rating:
        return jsonify(success=False, error="Missing order_id or rating"), 400
    try:
        feedback = {
            "rating": int(rating),
            "comments": comments,
            "submitted_at": datetime.now()
        }
        result = orders_collection.update_one(
            {"_id": ObjectId(order_id)},
            {"$set": {"feedback": feedback}}
        )
        if result.modified_count == 1:
            return jsonify(success=True)
        else:
            return jsonify(success=False, error="Order not found or feedback not saved")
    except Exception as e:
        return jsonify(success=False, error=str(e)), 500

# ---------------- Update Status ----------------

@app.route("/owner/update_status", methods=["POST"])
def update_status():

    data = request.get_json()

    orders_collection.update_one(
        {"_id": ObjectId(data["id"])},
        {"$set": {"status": data["status"]}}
    )

    return jsonify(success=True)


# ---------------- Test Email ----------------

@app.route("/test-email")
def test_email():

    try:

        msg = Message(
            subject="Test Email",
            recipients=[OWNER_EMAIL]
        )

        msg.body = "Email working successfully"

        mail.send(msg)

        return "Email sent"

    except Exception as e:
        return str(e)


# ---------------- Inventory API ----------------

def get_inventory():
    inventory = list(inventory_collection.find({}, {"_id": 0}))
    return jsonify(inventory)

# Add Product to Inventory
@app.route("/api/inventory/add", methods=["POST"])
def add_inventory():
    data = request.get_json()
    try:
        # Check if product already exists (same product, brand, size, color, layers)
        query = {
            "product": data.get("product"),
            "brand": data.get("brand"),
            "size": data.get("size"),
            "color": data.get("color"),
            "layers": data.get("layers")
        }
        existing = inventory_collection.find_one(query)
        if existing:
            # Update quantity and unit price if already exists
            inventory_collection.update_one(
                {"_id": existing["_id"]},
                {"$inc": {"quantity": int(data.get("quantity", 0))}, "$set": {"unit_price": data.get("unit_price")}}
            )
        else:
            inventory_collection.insert_one(data)
        return jsonify(success=True)
    except Exception as e:
        print("Error saving product:", e)
        return jsonify(success=False, error=str(e)), 500

# Inventory API (with success key for frontend)
@app.route("/api/inventory")
def get_inventory():
    inventory = list(inventory_collection.find({}, {"_id": 0}))
    return jsonify(success=True, inventory=inventory)

def add_inventory():
    data = request.get_json()
    try:
        # Insert product into inventory collection
        inventory_collection.insert_one(data)
        return jsonify(success=True)
    except Exception as e:
        print("Error saving product:", e)
        return jsonify(success=False, error=str(e)), 500

# ---------------- Run ----------------

if __name__ == "__main__":
    app.run(debug=True)