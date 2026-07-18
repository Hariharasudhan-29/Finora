from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime
from typing import Optional

from database.db import get_db
from database.models import Goal, User
from api.auth import get_current_user

router = APIRouter(prefix="/goals", tags=["Savings Goals"])

class GoalCreate(BaseModel):
    name: str
    target_amount: float
    current_amount: Optional[float] = 0.0
    deadline: datetime

class GoalUpdate(BaseModel):
    name: Optional[str] = None
    target_amount: Optional[float] = None
    current_amount: Optional[float] = None
    deadline: Optional[datetime] = None

@router.get("")
def get_goals(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Goal).filter(Goal.user_id == current_user.id).all()

@router.post("")
def create_goal(goal_data: GoalCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    new_goal = Goal(
        user_id=current_user.id,
        name=goal_data.name,
        target_amount=goal_data.target_amount,
        current_amount=goal_data.current_amount,
        deadline=goal_data.deadline
    )
    db.add(new_goal)
    db.commit()
    db.refresh(new_goal)
    return {
        "status": "success",
        "message": f"Savings goal '{goal_data.name}' created successfully",
        "goal": new_goal
    }

@router.put("/{id}")
def update_goal(id: int, goal_data: GoalUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = db.query(Goal).filter(Goal.id == id, Goal.user_id == current_user.id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Savings goal not found")
        
    for field, value in goal_data.dict(exclude_unset=True).items():
        setattr(goal, field, value)
        
    db.commit()
    db.refresh(goal)
    return {
        "status": "success",
        "message": "Savings goal updated successfully",
        "goal": goal
    }

@router.delete("/{id}")
def delete_goal(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = db.query(Goal).filter(Goal.id == id, Goal.user_id == current_user.id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Savings goal not found")
        
    db.delete(goal)
    db.commit()
    return {
        "status": "success",
        "message": "Savings goal deleted successfully"
    }
