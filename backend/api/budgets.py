from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime
from typing import Optional

from database.db import get_db
from database.models import Budget, User, Transaction
from api.auth import get_current_user

router = APIRouter(prefix="/budgets", tags=["Budgets"])

class BudgetCreate(BaseModel):
    category: str
    limit_amount: float
    month: Optional[int] = None
    year: Optional[int] = None

class BudgetUpdate(BaseModel):
    limit_amount: float

@router.get("")
def get_budgets(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Budget).filter(Budget.user_id == current_user.id).all()

@router.post("")
def create_budget(budget_data: BudgetCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    month = budget_data.month or datetime.utcnow().month
    year = budget_data.year or datetime.utcnow().year
    
    # Check if budget for category/month/year already exists
    existing = db.query(Budget).filter(
        Budget.user_id == current_user.id,
        Budget.category == budget_data.category,
        Budget.month == month,
        Budget.year == year
    ).first()
    
    if existing:
        existing.limit_amount = budget_data.limit_amount
        db.commit()
        db.refresh(existing)
        return {
            "status": "success",
            "message": f"Budget for {budget_data.category} updated successfully",
            "budget": existing
        }
    
    # Calculate how much spent so far in this category/month/year
    start_date = datetime(year, month, 1)
    if month == 12:
        end_date = datetime(year + 1, 1, 1)
    else:
        end_date = datetime(year, month + 1, 1)
        
    spent_txns = db.query(Transaction).filter(
        Transaction.user_id == current_user.id,
        Transaction.category == budget_data.category,
        Transaction.date >= start_date,
        Transaction.date < end_date
    ).all()
    current_spent = sum(t.amount for t in spent_txns)
    
    new_budget = Budget(
        user_id=current_user.id,
        category=budget_data.category,
        limit_amount=budget_data.limit_amount,
        current_spent=current_spent,
        month=month,
        year=year
    )
    db.add(new_budget)
    db.commit()
    db.refresh(new_budget)
    return {
        "status": "success",
        "message": f"Budget for {budget_data.category} created successfully",
        "budget": new_budget
    }

@router.put("/{id}")
def update_budget(id: int, budget_data: BudgetUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    budget = db.query(Budget).filter(Budget.id == id, Budget.user_id == current_user.id).first()
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
        
    budget.limit_amount = budget_data.limit_amount
    db.commit()
    db.refresh(budget)
    return {
        "status": "success",
        "message": "Budget limit updated successfully",
        "budget": budget
    }

@router.delete("/{id}")
def delete_budget(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    budget = db.query(Budget).filter(Budget.id == id, Budget.user_id == current_user.id).first()
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
        
    db.delete(budget)
    db.commit()
    return {
        "status": "success",
        "message": "Budget deleted successfully"
    }
