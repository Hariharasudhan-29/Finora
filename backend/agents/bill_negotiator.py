import logging
from database.models import Transaction

class BillNegotiatorAgent:
    """Identifies overpaid bills and generates negotiation strategies"""
    
    def __init__(self, db_session=None):
        self.db = db_session
        logging.basicConfig(level=logging.INFO)
        self.logger = logging.getLogger("BillNegotiatorAgent")

    def find_bills_to_negotiate(self, user_id: int):
        self.logger.info(f"Analyzing bill anomalies for user {user_id}...")
        if not self.db:
            return {"negotiable_bills": []}
            
        txns = self.db.query(Transaction).filter(
            Transaction.user_id == user_id,
            Transaction.category == "Bills & Utilities"
        ).all()
        
        negotiable_bills = []
        
        for t in txns:
            desc_lower = (t.description or "").lower()
            merchant_lower = (t.merchant or "").lower()
            full_text = f"{desc_lower} {merchant_lower}"
            
            # 1. Internet/Broadband benchmark
            if "broadband" in full_text or "internet" in full_text or "fiber" in full_text:
                if t.amount > 700:
                    negotiable_bills.append({
                        "type": "Internet/Fiber Broadband",
                        "current_cost": t.amount,
                        "competitor_cost": 599.0,
                        "potential_savings": round(t.amount - 599.0, 2),
                        "negotiation_tactic": f"Contact your ISP ({t.merchant or 'provider'}), state you're considering a competitor's ₹599 plan, and ask for a retention discount."
                    })
            # 2. Subscriptions benchmark
            elif "netflix" in full_text or "spotify" in full_text or "streaming" in full_text:
                if t.amount > 499:
                    negotiable_bills.append({
                        "type": "Streaming Services",
                        "current_cost": t.amount,
                        "competitor_cost": 199.0,
                        "potential_savings": round(t.amount - 199.0, 2),
                        "negotiation_tactic": "Consider downgrading to a basic tier or sharing a family bundle subscription to reduce costs."
                    })
            # 3. Mobile data plans benchmark
            elif "mobile" in full_text or "recharge" in full_text or "phone" in full_text:
                if t.amount > 350:
                    negotiable_bills.append({
                        "type": "Mobile Plan",
                        "current_cost": t.amount,
                        "competitor_cost": 299.0,
                        "potential_savings": round(t.amount - 299.0, 2),
                        "negotiation_tactic": "Check if you are using all allocated data. Switch to a lower plan tier or pre-paid yearly recharges which offer 20-30% savings."
                    })
                    
        return {"negotiable_bills": negotiable_bills}

