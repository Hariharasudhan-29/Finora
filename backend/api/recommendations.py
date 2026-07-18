from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
import datetime
from pydantic import BaseModel

from database.db import get_db
from database.models import User, Recommendation
from api.auth import get_current_user
from agents.savings_optimizer import SavingsOptimizerAgent
from agents.bill_negotiator import BillNegotiatorAgent
from agents.financial_advisor import FinancialAdvisorAgent

router = APIRouter(prefix="/recommendations", tags=["Recommendations & Advice"])

class ChatQuery(BaseModel):
    user_query: str

@router.get("")
def get_recommendations(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user_id = current_user.id
    
    # Trigger agents to generate fresh recommendation items
    optimizer = SavingsOptimizerAgent(db_session=db)
    savings_plan = optimizer.generate_savings_plan(user_id)
    
    negotiator = BillNegotiatorAgent(db_session=db)
    bills_plan = negotiator.find_bills_to_negotiate(user_id)
    
    # Clear old recommendations for user
    db.query(Recommendation).filter(Recommendation.user_id == user_id).delete()
    
    # 1. Save investment recommendations to DB
    if "error" not in savings_plan and savings_plan["potential_savings"] > 0:
        alloc = savings_plan["recommended_allocation"]
        alloc_str = ", ".join([f"{k}: {v*100:.0f}%" for k, v in alloc.items()])
        message = f"Based on your {savings_plan['risk_profile']} risk profile, save ₹{savings_plan['potential_savings']:.2f} this month. Recommended allocation: {alloc_str}."
        
        rec = Recommendation(
            user_id=user_id,
            message=message,
            type="investment",
            created_at=datetime.datetime.utcnow()
        )
        db.add(rec)
        
    # 2. Save bill negotiation recommendations to DB
    for bill in bills_plan.get("negotiable_bills", []):
        message = f"Opportunity to save ₹{bill['potential_savings']:.2f}/mo on your {bill['type']} bill. {bill['negotiation_tactic']}"
        rec_bill = Recommendation(
            user_id=user_id,
            message=message,
            type="bill",
            created_at=datetime.datetime.utcnow()
        )
        db.add(rec_bill)
        
    # 3. Add default debt payoff recommendation if not present
    debt_message = "Focus extra savings towards paying off any high-interest debt using the Debt Avalanche method."
    rec_debt = Recommendation(
        user_id=user_id,
        message=debt_message,
        type="debt",
        created_at=datetime.datetime.utcnow()
    )
    db.add(rec_debt)
    
    db.commit()
    
    # Retrieve and return recommendations
    return db.query(Recommendation).filter(Recommendation.user_id == user_id).all()

@router.post("/chat")
def chatbot_query(query_data: ChatQuery, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    advisor = FinancialAdvisorAgent(db_session=db)
    return advisor.answer_query(current_user.id, query_data.user_query)

