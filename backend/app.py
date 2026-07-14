import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
from sklearn.ensemble import RandomForestRegressor

app = Flask(__name__)
CORS(app)  # Allows your frontend interface to securely communicate with the API tier

# ==============================================================================
# DOCUMENTED TRAINING MATRIX: MULTIVARIATE HISTORICAL CLIMATE DATA (Table 3.4)
# Features: [Current Temp (°C), Current Humidity (%), Current Pressure (hPa)]
# Labels:   [Next-Day Temp (°C)]
# ==============================================================================
X_train = np.array([
    [26.5, 88, 1011], [27.0, 85, 1010], [25.5, 92, 1009], [26.0, 90, 1011], [24.8, 95, 1008],
    [33.2, 55, 1013], [34.0, 50, 1012], [32.5, 58, 1014], [35.1, 45, 1011], [33.8, 52, 1013],
    [23.0, 78, 1015], [24.2, 75, 1014], [23.8, 80, 1016], [22.5, 82, 1015], [24.0, 77, 1014],
    [29.5, 84, 1005], [30.2, 81, 1007], [28.9, 87, 1006], [29.1, 86, 1004], [28.5, 89, 1005],
    [28.0, 70, 1012], [28.5, 72, 1011], [27.8, 68, 1013], [29.0, 65, 1012], [28.2, 71, 1012]
])

y_train = np.array([
    26.0, 25.5, 24.8, 26.2, 25.0,
    34.0, 32.5, 33.8, 33.0, 32.8,
    24.2, 23.8, 22.5, 23.5, 24.1,
    28.9, 29.1, 28.5, 27.0, 28.0,
    28.5, 27.8, 28.7, 28.1, 28.4
])

# Initialize and train the Ensemble Random Forest Regressor (FR6 / Table 3.4)
ml_model = RandomForestRegressor(n_estimators=200, random_state=42)
ml_model.fit(X_train, y_train)

# @Objective c — FR6: Documented Flask REST Prediction Endpoint
@app.route('/api/predict', methods=['POST'])
def predict():
    try:
        data = request.json
        temp     = float(data.get('temp', 25.0))
        humidity = float(data.get('humidity', 60.0))
        pressure = float(data.get('pressure', 1013.0))
        
        # Bioclimatic Feature Engineering: Temperature-Humidity Index formula
        thi      = temp - 0.55 * (1 - humidity/100) * (temp - 14.5)
        
        # Autoregressive recursive multistep forecast pipeline splits
        p24 = float(ml_model.predict([[temp, humidity, pressure]])[0])
        p48 = float(ml_model.predict([[p24,  humidity, pressure + 0.5]])[0])
        p72 = float(ml_model.predict([[p48,  humidity, pressure + 1.0]])[0])
        
        return jsonify({
            'status': 'success',
            'meta':   {'calculated_thi': round(thi, 2)},
            'forecast': [
                {'horizon': '24 Hours', 'temp': round(p24, 1)},
                {'horizon': '48 Hours', 'temp': round(p48, 1)},
                {'horizon': '72 Hours', 'temp': round(p72, 1)},
            ]
        })
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

if __name__ == '__main__':
    app.run(port=5000, debug=True)