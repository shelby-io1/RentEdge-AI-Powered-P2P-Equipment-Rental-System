import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

class HybridRecommender:
    def __init__(self):
        self.vectorizer = TfidfVectorizer(stop_words='english')

    def get_recommendations(self, target_item, all_items, top_n=3):
        """
        Calculate cosine similarity based on equipment categories, specs, and locations.
        """
        if not all_items or len(all_items) <= 1:
            return all_items

        # Build feature text for TF-IDF vectorization
        corpus = []
        for item in all_items:
            category = item.get('category', '')
            title = item.get('title', '')
            specs = ' '.join(item.get('specsTags', []))
            city = item.get('location', {}).get('city', '')
            feature_text = f"{category} {title} {specs} {city}".lower()
            corpus.append(feature_text)

        # Compute TF-IDF matrix
        tfidf_matrix = self.vectorizer.fit_transform(corpus)
        
        # Target item feature text
        target_category = target_item.get('category', '')
        target_title = target_item.get('title', '')
        target_specs = ' '.join(target_item.get('specsTags', []))
        target_text = f"{target_category} {target_title} {target_specs}".lower()
        
        target_vec = self.vectorizer.transform([target_text])

        # Compute Cosine Similarity
        cosine_sim = cosine_similarity(target_vec, tfidf_matrix).flatten()

        # Rank items by similarity score
        ranked_indices = np.argsort(cosine_sim)[::-1]

        recommendations = []
        for idx in ranked_indices:
            score = float(cosine_sim[idx])
            item = all_items[idx]
            item_copy = dict(item)
            item_copy['similarityScore'] = round(score, 3)
            recommendations.append(item_copy)

        return recommendations[:top_n]
