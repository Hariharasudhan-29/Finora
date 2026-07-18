import logging
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.ensemble import RandomForestClassifier

from database.models import Transaction

# Seed training data mapping merchant/descriptions to categories
SEED_DATA = [
    ("Swiggy food delivery meal lunch", "Food & Dining"),
    ("Zomato dinner restaurant cafe order", "Food & Dining"),
    ("Restaurant bill payment food bar", "Food & Dining"),
    ("Uber cab ride taxi transit", "Transport"),
    ("Ola taxi fare cab auto", "Transport"),
    ("Metro card recharge transit ride", "Transport"),
    ("Amazon online shopping buy product item", "Shopping"),
    ("Flipkart shopping order buy fashion", "Shopping"),
    ("Myntra apparel purchase clothes shoes", "Shopping"),
    ("Netflix monthly subscription stream movie", "Bills & Utilities"),
    ("Spotify music premium subscription stream", "Bills & Utilities"),
    ("Electricity board bill payment power utilities", "Bills & Utilities"),
    ("Water utility bill government board", "Bills & Utilities"),
    ("Landlord monthly house rental deposit", "Rent & Housing"),
    ("Apartment maintenance rent building", "Rent & Housing"),
    ("Salary credit monthly payment company pay", "Salary"),
    ("Freelance consulting payment gig invoice client", "Salary")
]

class SpendingMonitorAgent:
    """Monitors transactions, categorizes them using RF, and flags anomalies"""
    
    def __init__(self, db_session=None):
        self.db = db_session
        logging.basicConfig(level=logging.INFO)
        self.logger = logging.getLogger("SpendingMonitorAgent")
        self._init_classifier()
        
    def _init_classifier(self):
        texts = [item[0] for item in SEED_DATA]
        labels = [item[1] for item in SEED_DATA]
        
        self.vectorizer = TfidfVectorizer(ngram_range=(1, 2))
        X = self.vectorizer.fit_transform(texts)
        self.clf = RandomForestClassifier(n_estimators=20, random_state=42)
        self.clf.fit(X, labels)
        self.logger.info("Random Forest transaction classifier initialized successfully.")

    def categorize_transaction(self, transaction) -> str:
        # If transaction already has a valid category that isn't Uncategorized, keep it
        if transaction.category and transaction.category != "Uncategorized":
            return transaction.category
            
        text_parts = []
        if transaction.merchant:
            text_parts.append(transaction.merchant)
        if transaction.description:
            text_parts.append(transaction.description)
            
        text = " ".join(text_parts).strip()
        if not text:
            return "Uncategorized"
            
        try:
            vec = self.vectorizer.transform([text])
            prediction = self.clf.predict(vec)
            return prediction[0]
        except Exception as e:
            self.logger.error(f"Error during categorization prediction: {e}")
            return "Uncategorized"

    def check_anomaly(self, transaction) -> bool:
        if not self.db:
            return False
            
        # Get past transactions in this category for this user (excluding the current one)
        past_txns = self.db.query(Transaction).filter(
            Transaction.user_id == transaction.user_id,
            Transaction.category == transaction.category,
            Transaction.id != transaction.id
        ).all()
        
        if len(past_txns) < 3:
            # Fallback: check if the single amount is abnormally large (e.g., > 10,000)
            return transaction.amount > 10000.0
            
        amounts = [t.amount for t in past_txns]
        mean = np.mean(amounts)
        std = np.std(amounts)
        
        # If standard deviation is extremely small or zero, check if amount is twice the average
        if std < 10.0:
            return transaction.amount > max(mean * 2.0, 5000.0)
            
        # Anomaly if amount > mean + 2.5 * std_dev
        return transaction.amount > (mean + 2.5 * std)

    def analyze_transactions(self, user_id: int):
        self.logger.info(f"Analyzing transactions for user {user_id}...")
        if not self.db:
            return {
                "user_id": user_id,
                "insights": ["Database session is unavailable for analysis."],
                "anomalies": []
            }
            
        txns = self.db.query(Transaction).filter(Transaction.user_id == user_id).all()
        anomalies = [t for t in txns if t.is_anomaly]
        
        category_sums = {}
        for t in txns:
            category_sums[t.category] = category_sums.get(t.category, 0.0) + t.amount
            
        insights = []
        total_spent = sum(category_sums.values())
        if total_spent > 0:
            for cat, amt in category_sums.items():
                pct = (amt / total_spent) * 100
                if pct > 30:
                    insights.append(f"{cat} accounts for {pct:.1f}% of your total spending.")
        
        if not insights:
            insights.append("Your spending behavior is stable and matches your historical patterns.")
            
        return {
            "user_id": user_id,
            "insights": insights,
            "anomalies": [
                {
                    "id": a.id,
                    "amount": a.amount,
                    "category": a.category,
                    "merchant": a.merchant,
                    "date": a.date.isoformat() if a.date else None
                }
                for a in anomalies
            ]
        }

