from fastapi import APIRouter
from agents.spending_monitor import SpendingMonitorAgent
from agents.savings_optimizer import SavingsOptimizerAgent
from agents.bill_negotiator import BillNegotiatorAgent

router = APIRouter(prefix="/agents", tags=["Agent Management"])

@router.post("/trigger/spending-monitor")
def trigger_spending_monitor(user_id: int = 1):
    agent = SpendingMonitorAgent()
    result = agent.analyze_transactions(user_id)
    return {
        "status": "success",
        "agent": "SpendingMonitorAgent",
        "result": result
    }

@router.post("/trigger/savings-optimizer")
def trigger_savings_optimizer(user_id: int = 1):
    agent = SavingsOptimizerAgent()
    result = agent.generate_savings_plan(user_id)
    return {
        "status": "success",
        "agent": "SavingsOptimizerAgent",
        "result": result
    }

@router.post("/trigger/bill-negotiator")
def trigger_bill_negotiator(user_id: int = 1):
    agent = BillNegotiatorAgent()
    result = agent.find_bills_to_negotiate(user_id)
    return {
        "status": "success",
        "agent": "BillNegotiatorAgent",
        "result": result
    }
