from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
import datetime

from database.db import get_db
from database.models import User, Transaction, Budget
from api.auth import get_current_user
from agents.bill_negotiator import BillNegotiatorAgent

router = APIRouter(prefix="/insights", tags=["Insights"])

@router.get("")
def get_insights(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user_id = current_user.id
    user = current_user
    
    now = datetime.datetime.utcnow()
    start_of_month = datetime.datetime(now.year, now.month, 1)
    
    # Query current month's transactions
    transactions = db.query(Transaction).filter(
        Transaction.user_id == user_id,
        Transaction.date >= start_of_month
    ).all()
    
    # Query current month's budgets
    budgets = db.query(Budget).filter(
        Budget.user_id == user_id,
        Budget.month == now.month,
        Budget.year == now.year
    ).all()
    
    # 1. Calculate savings rate
    total_spent = sum(t.amount for t in transactions)
    income = user.income or 0.0
    
    savings_rate = 0.0
    if income > 0:
        savings_rate = ((income - total_spent) / income) * 100
        
    # Base health score determined by savings rate
    if savings_rate >= 30:
        score = 85
    elif savings_rate >= 10:
        score = 70
    else:
        score = 50
        
    insights = []
    
    # 2. Budget adherence checks
    exceeded_count = 0
    for b in budgets:
        if b.current_spent > b.limit_amount:
            exceeded_count += 1
            insights.append({
                "id": f"ins_budget_{b.id}",
                "type": "warning",
                "title": f"Budget Exceeded in {b.category}",
                "message": f"You spent ₹{b.current_spent:.2f} exceeding your limit of ₹{b.limit_amount:.2f}."
            })
            
    score -= exceeded_count * 10
    
    # 3. Anomaly checks
    anomalies = [t for t in transactions if t.is_anomaly]
    score -= len(anomalies) * 5
    
    score = max(10, min(100, int(score)))
    
    # Compile insights
    for a in anomalies:
        merchant_name = a.merchant or a.description or "merchant"
        insights.append({
            "id": f"ins_anomaly_{a.id}",
            "type": "warning",
            "title": f"Unusual Spend in {a.category}",
            "message": f"We detected a high transaction of ₹{a.amount:.2f} at '{merchant_name}'."
        })
        
    if savings_rate >= 30:
        insights.append({
            "id": "ins_savings_good",
            "type": "positive",
            "title": "Excellent Savings Rate",
            "message": f"You saved {savings_rate:.1f}% of your income this month. Keep it up!"
        })
    elif savings_rate < 10 and income > 0:
        insights.append({
            "id": "ins_savings_low",
            "type": "warning",
            "title": "Low Savings Alert",
            "message": "Your current savings rate is below 10%. Try reducing discretionary spending."
        })
        
    # 4. Check for bill negotiation opportunities
    negotiator = BillNegotiatorAgent(db_session=db)
    neg_results = negotiator.find_bills_to_negotiate(user_id)
    for bill in neg_results.get("negotiable_bills", []):
        insights.append({
            "id": f"ins_bill_{bill['current_cost']}",
            "type": "saving",
            "title": f"Save on {bill['type']}",
            "message": f"Potential monthly savings of ₹{bill['potential_savings']:.2f}. Tactic: {bill['negotiation_tactic']}"
        })
        
    if not insights:
        insights.append({
            "id": "ins_stable",
            "type": "positive",
            "title": "Healthy Spending",
            "message": "Your expenses are well within limits. You're doing great!"
        })
        
    return {
        "user_id": user_id,
        "financial_health_score": score,
        "insights": insights
    }

