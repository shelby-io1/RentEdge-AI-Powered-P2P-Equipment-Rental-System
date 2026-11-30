import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from recommender import HybridRecommender

app = Flask(__name__)
CORS(app)

recommender = HybridRecommender()

@app.route('/', methods=['GET'])
def index():
    return jsonify({
        "status": "ONLINE",
        "service": "RentEdge Python Flask AI Microservice",
        "engine": "Scikit-Learn TF-IDF & Cosine Similarity",
        "endpoints": {
            "health": "/health",
            "recommend": "POST /recommend"
        }
    })

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "OK", "service": "RentEdge AI Microservice"})

@app.route('/recommend', methods=['POST'])
def recommend():
    try:
        data = request.json
        target_item = data.get('target', {})
        all_items = data.get('items', [])
        top_n = data.get('top_n', 3)

        recommendations = recommender.get_recommendations(target_item, all_items, top_n)
        return jsonify({
            "success": True,
            "count": len(recommendations),
            "recommendations": recommendations
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    debug = os.environ.get('FLASK_DEBUG', 'false').lower() == 'true'
    print(f"[RentEdge AI Microservice Running]: http://0.0.0.0:{port}")
    app.run(host='0.0.0.0', port=port, debug=debug)
