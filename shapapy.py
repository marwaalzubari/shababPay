import os
import serial
import time
import threading
from flask import Flask, render_template, request, jsonify, session
from flask_cors import CORS

app = Flask(__name__)
app.config['SECRET_KEY'] = 'shababpay-session-secret-change-in-production'
CORS(app, supports_credentials=True)

# Serial setup: connect if hardware is available; otherwise run in online-only mode
ser = None
try:
    ser = serial.Serial('COM4', 9600, timeout=1)  # Adjust port as needed (e.g., 'COM3' on Windows)
except (serial.SerialException, OSError) as e:
    print("Hardware not connected — running in online mode")

# Shared XOR key
xor_key = 0xAA

# Expected UID (must match Arduino's expectedUID)
#expected_uid = [0xB4, 0x3C, 0x38, 0x02]
expected_uid = [0x1E, 0x96, 0x92, 0xA8]

# Global state
mode = "standard"  # "standard" or "strict"
unlocked = False
budget = 1000.0
expenses = []  # List of dicts: {"id": int, "amount": float, "description": str}

def xor_decrypt(encrypted):
    return [b ^ xor_key for b in encrypted]

def nfc_listener():
    global strict_unlocked_until
    if ser is None:
        return
    while True:
        if ser.in_waiting > 0:
            line = ser.readline().decode('utf-8').strip()
            print("SERIAL:", line)
            if line.startswith("UID:"):
                hex_str = line[4:].strip()
                try:
                    received = [int(hex_str[i:i+2], 16) for i in range(0, len(hex_str), 2)]
                except (ValueError, IndexError):
                    received = []
                # Arduino sends plain UID (e.g. 1E9692A8); compare directly to expected
                global unlocked
                if received == expected_uid:
                    ser.write(b"VALID\n")
                    unlocked = True
                    time.sleep(10)
                    unlocked = False
                else:
                    ser.write(b"INVALID\n")

# Start NFC listener thread only when serial hardware is connected
if ser is not None:
    threading.Thread(target=nfc_listener, daemon=True).start()

@app.route('/')
def index():
    return render_template('index.html', mode=mode, unlocked=unlocked, budget=budget, expenses=expenses)

@app.route('/login')
@app.route('/login.html')
def login():
    return render_template('login.html', mode=mode, unlocked=unlocked, budget=budget, expenses=expenses)

@app.route('/dashboard')
@app.route('/dashboard.html')
def dashboard():
    return render_template('dashboard.html', mode=mode, unlocked=unlocked, budget=budget, expenses=expenses)

@app.route('/toggle_mode', methods=['POST'])
def toggle_mode():
    global mode
    mode = "strict" if mode == "standard" else "standard"
    return jsonify({"mode": mode})
@app.route('/set_mode', methods=['POST'])
def set_mode():
    global mode
    data = request.get_json(silent=True) or {}
    new_mode = data.get("mode", "standard")
    if new_mode not in ["standard", "strict"]:
        return jsonify({"error": "Invalid mode"}), 400
    mode = new_mode
    return jsonify({"mode": mode})

@app.route('/add_expense', methods=['POST'])
def add_expense():
    global budget, expenses, unlocked
    if mode == "strict" and not unlocked:
        return jsonify({"error": "Editing blocked in Strict Mode. Tap NFC card."})
    amount = float(request.form['amount'])
    description = request.form['description']
    if amount > budget:
        return jsonify({"error": "Insufficient budget."})
    budget -= amount
    locked = True if mode == "strict" else False
    expenses.append({"id": len(expenses) + 1, "amount": amount, "description": description, "locked": locked})
    if mode == "strict":
        unlocked = False
    return jsonify({"budget": budget, "expenses": expenses})

@app.route('/edit_expense', methods=['POST'])
def edit_expense():
    global budget, expenses
    if mode == "strict":
        return jsonify({"error": "Final: Transactions cannot be edited in Strict Mode."})
    exp_id = int(request.form['id'])
    new_amount = float(request.form['new_amount'])
    new_desc = request.form['new_description']
    for exp in expenses:
        if exp['id'] == exp_id:
            budget += exp['amount']  # Refund old amount
            if new_amount > budget:
                budget -= exp['amount']  # Revert
                return jsonify({"error": "Insufficient budget."})
            budget -= new_amount
            exp['amount'] = new_amount
            exp['description'] = new_desc
            break
    return jsonify({"budget": budget, "expenses": expenses})

@app.route('/delete_expense', methods=['POST'])
def delete_expense():
    global budget, expenses
    if mode == "strict":
        return jsonify({"error": "Final: Transactions cannot be deleted in Strict Mode."})
    exp_id = int(request.form['id'])
    for exp in expenses:
        if exp['id'] == exp_id:
            budget += exp['amount']
            expenses.remove(exp)
            break
    return jsonify({"budget": budget, "expenses": expenses})


@app.route('/status', methods=['GET'])
def status():
    """Return current mode, NFC unlock status, budget and expenses."""
    return jsonify({
        "mode": mode,
        "unlocked": unlocked,
        "budget": budget,
        "expenses": expenses,
    })


@app.route('/request_unlock', methods=['POST'])
def request_unlock():
    """
    Optional endpoint for the frontend to signal that
    the user is requesting an NFC unlock.

    The actual unlock is still handled by the serial/NFC listener thread.
    """
    return jsonify({"message": "Please tap NFC card"})

@app.route('/check_unlock')
def check_unlock():
    return jsonify({"unlocked": unlocked, "mode": mode})


def default_session_data():
    return {
        "transactions": [],
        "budget": {
            "amount": 0,
            "type": "monthly",
            "setDate": None,
            "allocations": [
                {"id": "needs", "name": "Needs (food, transport, essentials)", "percentage": 50, "amount": 0},
                {"id": "wants", "name": "Wants (entertainment, outings)", "percentage": 30, "amount": 0},
                {"id": "savings", "name": "Savings", "percentage": 20, "amount": 0},
            ],
        },
        "goals": [],
        "badges": [],
        "level": 1,
        "points": 0,
        "strictMode": {
            "active": False,
            "startDate": None,
            "endDate": None,
            "period": 0,
            "selectedPeriod": None,
        },
        "lessons": {
            "needs-wants": {"completed": False, "progress": 0},
            "savings": {"completed": False, "progress": 0},
            "planning": {"completed": False, "progress": 0},
            "responsible": {"completed": False, "progress": 0},
        },
        "quizzes": {
            "needs-wants": {"completed": False, "score": 0},
            "savings": {"completed": False, "score": 0},
            "budget": {"completed": False, "score": 0},
        },
        "gamesCompleted": [],
    }


@app.route('/api/session_data', methods=['GET'])
def get_session_data():
    if 'app_data' not in session:
        session['app_data'] = default_session_data()
    return jsonify(session['app_data'])


@app.route('/api/session_data', methods=['POST'])
def save_session_data():
    data = request.get_json(silent=True)
    if data is None:
        return jsonify({"error": "Invalid JSON"}), 400
    session['app_data'] = data
    return jsonify(session['app_data'])


@app.route('/api/logout', methods=['POST'])
def api_logout():
    session.clear()
    return jsonify({"ok": True})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False, use_reloader=False)
    
