import logging
import datetime
from database.models import User, Transaction

class SavingsOptimizerAgent:
    """Identifies opportunities to save and invests automatically"""
    
    def __init__(self, db_session=None):
        self.db = db_session
        logging.basicConfig(level=logging.INFO)
        self.logger = logging.getLogger("SavingsOptimizerAgent")

    def generate_savings_plan(self, user_id: int):
        self.logger.info(f"Generating savings and investment plan for user {user_id}...")
        if not self.db:
            return {
                "user_id": user_id,
                "potential_savings": 0.0,
                "recommended_allocation": {}
            }
            
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user:
            return {
                "error": "User not found",
                "potential_savings": 0.0,
                "recommended_allocation": {}
            }
            
        # Get total expenses for the current month
        now = datetime.datetime.utcnow()
        start_of_month = datetime.datetime(now.year, now.month, 1)
        txns = self.db.query(Transaction).filter(
            Transaction.user_id == user_id,
            Transaction.date >= start_of_month
        ).all()
        
        total_expenses = sum(t.amount for t in txns)
        monthly_income = user.income or 0.0
        discretionary_income = max(0.0, monthly_income - total_expenses)
        
        # Save 50% of discretionary income
        potential_savings = round(discretionary_income * 0.5, 2)
        
        risk = (user.risk_profile or "Moderate").lower()
        if risk == "high":
            allocation = {
                "Mutual Funds": 0.70,
                "Fixed Deposits": 0.15,
                "Emergency Fund": 0.15
            }
        elif risk == "low":
            allocation = {
                "Mutual Funds": 0.10,
                "Fixed Deposits": 0.60,
                "Emergency Fund": 0.30
            }
        else: # Moderate
            allocation = {
                "Mutual Funds": 0.40,
                "Fixed Deposits": 0.30,
                "Emergency Fund": 0.30
            }
            
        return {
            "user_id": user_id,
            "monthly_income": monthly_income,
            "total_expenses": total_expenses,
            "discretionary_income": discretionary_income,
            "potential_savings": potential_savings,
            "risk_profile": user.risk_profile,
            "recommended_allocation": allocation
        }

