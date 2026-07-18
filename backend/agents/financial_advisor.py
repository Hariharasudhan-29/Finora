import os
import logging
from database.models import User, Transaction, Budget, Goal

# Try importing LangChain dependencies, handle gracefully if not configured
try:
    from langchain_openai import ChatOpenAI
    from langchain.prompts import PromptTemplate
    LANGCHAIN_AVAILABLE = True
except ImportError:
    LANGCHAIN_AVAILABLE = False

class FinancialAdvisorAgent:
    """Answers user queries using LLM + RAG over financial data, with a smart fallback"""
    
    def __init__(self, db_session=None):
        self.db = db_session
        logging.basicConfig(level=logging.INFO)
        self.logger = logging.getLogger("FinancialAdvisorAgent")

    def answer_query(self, user_id: int, query: str):
        self.logger.info(f"Processing query for user {user_id}: {query}")
        
        if not self.db:
            return {
                "answer": "Database session is unavailable to process financial advice.",
                "confidence": 0.0,
                "sources": []
            }
            
        # 1. RAG Data Retrieval
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user:
            return {"answer": "User profile not found.", "confidence": 0.0, "sources": []}
            
        transactions = self.db.query(Transaction).filter(Transaction.user_id == user_id).all()
        budgets = self.db.query(Budget).filter(Budget.user_id == user_id).all()
        goals = self.db.query(Goal).filter(Goal.user_id == user_id).all()
        
        # 2. Format Context String for LLM
        context_lines = [
            f"User Profile: Name: {user.name}, Monthly Income: ₹{user.income}, Risk Profile: {user.risk_profile}",
            "Recent Transactions:"
        ]
        for t in transactions[-20:]:  # Take last 20
            context_lines.append(f"- Date: {t.date}, Amount: ₹{t.amount}, Category: {t.category}, Merchant: {t.merchant}, Description: {t.description}, Anomaly: {t.is_anomaly}")
            
        context_lines.append("Budgets Set:")
        for b in budgets:
            context_lines.append(f"- Category: {b.category}, Limit: ₹{b.limit_amount}, Spent: ₹{b.current_spent}, Month/Year: {b.month}/{b.year}")
            
        context_lines.append("Savings Goals:")
        for g in goals:
            context_lines.append(f"- Goal: {g.name}, Target: ₹{g.target_amount}, Saved: ₹{g.current_amount}, Deadline: {g.deadline}")
            
        context_str = "\n".join(context_lines)
        
        # 3. LLM / LangChain Generation
        api_key = os.getenv("OPENAI_API_KEY")
        if LANGCHAIN_AVAILABLE and api_key and not api_key.startswith("your_openai_"):
            try:
                chat = ChatOpenAI(
                    model="gpt-4",
                    openai_api_key=api_key,
                    temperature=0.3
                )
                prompt_template = PromptTemplate.from_template(
                    "You are Finora, a professional, empathetic, and intelligent AI Financial Advisor.\n"
                    "Below is the user's real-time financial context gathered from their dashboard:\n\n"
                    "{context}\n\n"
                    "User Question: {query}\n\n"
                    "Provide a concise, practical, and highly personalized response. Speak directly about their numbers. "
                    "Offer actionable advice. If you refer to transactions, name the merchant/description."
                )
                chain = prompt_template | chat
                response = chain.invoke({"context": context_str, "query": query})
                return {
                    "answer": response.content,
                    "confidence": 0.95,
                    "sources": ["Database Session", "RAG Prompt Context", "LLM Generation"]
                }
            except Exception as e:
                self.logger.warning(f"Error calling OpenAI API, falling back to rule-based advisor: {e}")
                
        # 4. Smart Fallback Rule-Based Generation
        fallback_answer = self._generate_rule_based_answer(query, user, transactions, budgets, goals)
        return {
            "answer": fallback_answer,
            "confidence": 0.80,
            "sources": ["Database Session", "Rule-Based Expert Engine"]
        }

    def _generate_rule_based_answer(self, query: str, user, transactions, budgets, goals) -> str:
        query_lower = query.lower()
        total_spent = sum(t.amount for t in transactions)
        monthly_income = user.income or 0.0
        savings = max(0.0, monthly_income - total_spent)
        
        if any(kw in query_lower for kw in ["save", "saving", "invest", "investment"]):
            risk = (user.risk_profile or "Moderate").capitalize()
            msg = f"Based on your profile, your monthly income is ₹{monthly_income:.2f}. "
            msg += f"This month, you have spent ₹{total_spent:.2f}, leaving you with ₹{savings:.2f} in discretionary funds. "
            msg += f"Given your {risk} risk profile, we recommend saving/investing ₹{savings * 0.5:.2f} (50% of your discretionary funds) as follows:\n"
            if risk.lower() == "high":
                msg += "- 70% in Equity Mutual Funds (High growth)\n- 15% in Fixed Income (Stability)\n- 15% in a Liquid Emergency Fund (Liquidity)"
            elif risk.lower() == "low":
                msg += "- 10% in Equity Mutual Funds (Low risk)\n- 60% in Fixed Income / FDs (Capital protection)\n- 30% in a Liquid Emergency Fund (Safe margin)"
            else: # Moderate
                msg += "- 40% in Index & Equity Mutual Funds\n- 30% in Fixed Deposits / Debt Funds\n- 30% in a Liquid Emergency Fund"
            return msg
            
        elif any(kw in query_lower for kw in ["budget", "spent", "limit"]):
            if not budgets:
                return "You have not set any budgets yet. You can create monthly limits to monitor category-wise spending."
            msg = "Here is your current budget status:\n"
            for b in budgets:
                pct = (b.current_spent / b.limit_amount) * 100 if b.limit_amount > 0 else 0
                msg += f"- {b.category}: Spent ₹{b.current_spent:.2f} of ₹{b.limit_amount:.2f} ({pct:.1f}%)\n"
                if b.current_spent > b.limit_amount:
                    msg += f"  ⚠️ Alert: You have exceeded your budget in {b.category} by ₹{b.current_spent - b.limit_amount:.2f}!\n"
            return msg
            
        elif any(kw in query_lower for kw in ["buy", "laptop", "phone", "purchase", "afford"]):
            item = "item"
            for word in ["laptop", "phone", "car", "bike"]:
                if word in query_lower:
                    item = word
            msg = f"To see if you can afford this {item}, let's look at your cash flow. "
            msg += f"Your current discretionary balance is ₹{savings:.2f} (Income ₹{monthly_income:.2f} - Expenses ₹{total_spent:.2f}). "
            if goals:
                msg += "\nYou also have active goals:\n"
                for g in goals:
                    msg += f"- {g.name}: Saved ₹{g.current_amount:.2f} / ₹{g.target_amount:.2f}\n"
            if savings > 5000:
                msg += f"\nYes, you have healthy monthly savings of ₹{savings:.2f}. You can proceed with the {item} purchase, but make sure to budget it so it doesn't slow down your active goals."
            else:
                msg += f"\nWe advise caution. You only have ₹{savings:.2f} left over this month. Consider postponing this purchase or allocating a monthly savings pool toward it."
            return msg
            
        elif any(kw in query_lower for kw in ["why", "increase", "anomaly", "expensive"]):
            anomalies = [t for t in transactions if t.is_anomaly]
            if anomalies:
                msg = "We flagged some unusually high transactions recently:\n"
                for a in anomalies:
                    merchant_name = a.merchant or a.description or "Unknown Merchant"
                    msg += f"- ₹{a.amount:.2f} at '{merchant_name}' on {a.date.strftime('%Y-%m-%d') if a.date else ''} ({a.category})\n"
                msg += "\nThese purchases are significantly above your historical average for these categories, which explains the expense rise."
                return msg
            else:
                return "We haven't detected any anomalous spikes in your recent spending. Your expenses match your typical historical patterns."
                
        # Default Advisor response
        msg = f"Hello {user.name or 'there'}! I am your AI Financial Advisor. "
        msg += f"Currently, you have a monthly income of ₹{monthly_income:.2f} and have spent ₹{total_spent:.2f} this month, leaving ₹{savings:.2f} available. "
        if goals:
            msg += f"You are tracking towards {len(goals)} savings goals. "
        msg += "\nFeel free to ask me specific questions like:\n- 'How can I save money?'\n- 'Am I going over budget?'\n- 'Can I buy a laptop?'\n- 'Why did my bills go up?'"
        return msg

