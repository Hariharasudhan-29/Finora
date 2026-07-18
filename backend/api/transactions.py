from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from datetime import datetime
from pydantic import BaseModel
from typing import Optional
import csv
import io
import re
import shutil
from pypdf import PdfReader

from database.db import get_db
from database.models import Transaction, User, Budget
from api.auth import get_current_user
from agents.spending_monitor import SpendingMonitorAgent

router = APIRouter(prefix="/transactions", tags=["Transactions"])

# Pydantic Schemas
class TransactionCreate(BaseModel):
    amount: float
    category: Optional[str] = "Uncategorized"
    merchant: Optional[str] = None
    description: Optional[str] = None
    date: Optional[datetime] = None

class TransactionUpdate(BaseModel):
    amount: Optional[float] = None
    category: Optional[str] = None
    merchant: Optional[str] = None
    description: Optional[str] = None
    date: Optional[datetime] = None

@router.get("")
def get_transactions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Transaction).filter(Transaction.user_id == current_user.id).order_by(Transaction.date.desc()).all()

@router.post("")
def create_transaction(transaction_data: TransactionCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    txn_date = transaction_data.date or datetime.utcnow()
    new_txn = Transaction(
        user_id=current_user.id,
        amount=transaction_data.amount,
        category=transaction_data.category,
        merchant=transaction_data.merchant,
        description=transaction_data.description,
        date=txn_date
    )
    db.add(new_txn)
    db.commit()
    db.refresh(new_txn)
    
    # Invoke SpendingMonitorAgent to categorize and check for anomalies
    monitor = SpendingMonitorAgent(db_session=db)
    category = monitor.categorize_transaction(new_txn)
    new_txn.category = category
    new_txn.is_categorized = True
    
    is_anomaly = monitor.check_anomaly(new_txn)
    new_txn.is_anomaly = is_anomaly
    db.commit()
    
    # Update current month's budget if one exists
    budget = db.query(Budget).filter(
        Budget.user_id == current_user.id,
        Budget.category == category,
        Budget.month == txn_date.month,
        Budget.year == txn_date.year
    ).first()
    
    if budget:
        budget.current_spent += new_txn.amount
        db.commit()
        
    return {
        "status": "success",
        "message": "Transaction recorded successfully",
        "transaction": new_txn
    }

@router.put("/{id}")
def update_transaction(id: int, transaction_data: TransactionUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    txn = db.query(Transaction).filter(Transaction.id == id, Transaction.user_id == current_user.id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
        
    old_amount = txn.amount
    old_category = txn.category
    old_month = txn.date.month
    old_year = txn.date.year
    
    for field, value in transaction_data.dict(exclude_unset=True).items():
        setattr(txn, field, value)
        
    # Re-categorize and re-evaluate anomalies
    monitor = SpendingMonitorAgent(db_session=db)
    txn.category = monitor.categorize_transaction(txn)
    txn.is_anomaly = monitor.check_anomaly(txn)
    db.commit()
    
    # Recalculate budget limits if changed
    if old_category != txn.category or old_amount != txn.amount or old_month != txn.date.month or old_year != txn.date.year:
        # Decrement old budget
        old_budget = db.query(Budget).filter(
            Budget.user_id == current_user.id,
            Budget.category == old_category,
            Budget.month == old_month,
            Budget.year == old_year
        ).first()
        if old_budget:
            old_budget.current_spent = max(0.0, old_budget.current_spent - old_amount)
            
        # Increment new budget
        new_budget = db.query(Budget).filter(
            Budget.user_id == current_user.id,
            Budget.category == txn.category,
            Budget.month == txn.date.month,
            Budget.year == txn.date.year
        ).first()
        if new_budget:
            new_budget.current_spent += txn.amount
        db.commit()
        
    return {
        "status": "success",
        "message": "Transaction updated successfully",
        "transaction": txn
    }

@router.delete("/{id}")
def delete_transaction(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    txn = db.query(Transaction).filter(Transaction.id == id, Transaction.user_id == current_user.id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
        
    # Decrement budget
    budget = db.query(Budget).filter(
        Budget.user_id == current_user.id,
        Budget.category == txn.category,
        Budget.month == txn.date.month,
        Budget.year == txn.date.year
    ).first()
    if budget:
        budget.current_spent = max(0.0, budget.current_spent - txn.amount)
        
    db.delete(txn)
    db.commit()
    return {
        "status": "success",
        "message": "Transaction deleted successfully"
    }

def is_number(s: str) -> bool:
    clean = re.sub(r'[^\d.]', '', s)
    if not clean:
        return False
    try:
        float(clean)
        return True
    except ValueError:
        return False

@router.post("/upload-statement")
def upload_statement(file: UploadFile = File(...), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF statement files are supported.")
        
    # Enforce 25 MB maximum file size limit
    file.file.seek(0, 2)
    file_size = file.file.tell()
    file.file.seek(0)
    
    if file_size > 25 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size exceeds the 25MB maximum limit.")
        
    # Check system storage space
    total, used, free = shutil.disk_usage(".")
    if free < 50 * 1024 * 1024:
        raise HTTPException(status_code=507, detail="Insufficient system storage to parse the statement upload.")
        
    try:
        file_bytes = file.file.read()
        reader = PdfReader(io.BytesIO(file_bytes))
        
        # Verify PDF contains readable text layers (is not scanned/image-only)
        total_text_len = sum(len((p.extract_text() or "").strip()) for p in reader.pages)
        if total_text_len == 0:
            raise HTTPException(
                status_code=400,
                detail="The PDF statement appears to be scanned or contains no readable text layers. Please upload a digital PDF."
            )
            
        imported_count = 0
        anomaly_count = 0
        
        date_regex = re.compile(
            r'(\b\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}\b)|(\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b)|(\b\d{1,2}\s+[A-Za-z]{3,9}\s+\d{2,4}\b)'
        )
        
        monitor = SpendingMonitorAgent(db_session=db)
        
        for page in reader.pages:
            text = page.extract_text()
            if not text:
                continue
            
            lines = text.split('\n')
            for line in lines:
                line_str = line.strip()
                if not line_str:
                    continue
                    
                parsed = None
                
                # Method A: Column separation by multiple spaces
                parts = re.split(r'\s{2,}', line_str)
                if len(parts) >= 3:
                    date_str = None
                    amount_val = None
                    desc_parts = []
                    
                    for part in parts:
                        part_str = part.strip()
                        if not part_str:
                            continue
                        if date_regex.match(part_str):
                            date_str = part_str
                        elif is_number(part_str):
                            clean_amt = re.sub(r'[^\d.]', '', part_str)
                            try:
                                val = float(clean_amt)
                                if amount_val is None:
                                    amount_val = val
                            except ValueError:
                                pass
                        else:
                            desc_parts.append(part_str)
                            
                    if date_str and amount_val is not None:
                        description = " ".join(desc_parts)
                        parsed = (date_str, description, amount_val)
                        
                # Method B: Regex-based extraction fallback
                if not parsed:
                    date_match = date_regex.search(line_str)
                    if date_match:
                        date_str = date_match.group(0)
                        remaining = line_str.replace(date_str, '').strip()
                        
                        # Match floats/decimals/integers
                        nums = re.findall(r'\b\d+(?:,\d{3})*(?:\.\d{1,2})?\b', remaining)
                        if nums:
                            valid_nums = []
                            for num in nums:
                                clean = num.replace(',', '')
                                try:
                                    val = float(clean)
                                    if val > 0:
                                        valid_nums.append((num, val))
                                except ValueError:
                                    pass
                                    
                            if valid_nums:
                                amt_str, amount_val = valid_nums[0]
                                description = remaining.replace(amt_str, '').strip()
                                description = re.sub(r'\s+', ' ', description).strip()
                                for extra_str, _ in valid_nums[1:]:
                                    description = description.replace(extra_str, '').strip()
                                parsed = (date_str, description, amount_val)
                                
                if parsed:
                    date_str, desc, amount = parsed
                    merchant = desc.split()[0] if desc else "Unknown"
                    
                    txn_date = datetime.utcnow()
                    for fmt in ["%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%m/%d/%Y", "%Y/%m/%d", "%d-%b-%Y", "%d %b %Y", "%d %B %Y"]:
                        try:
                            txn_date = datetime.strptime(date_str, fmt)
                            break
                        except ValueError:
                            continue
                            
                    new_txn = Transaction(
                        user_id=current_user.id,
                        amount=abs(amount),
                        category="Uncategorized",
                        merchant=merchant,
                        description=desc,
                        date=txn_date
                    )
                    db.add(new_txn)
                    db.commit()
                    db.refresh(new_txn)
                    
                    category = monitor.categorize_transaction(new_txn)
                    new_txn.category = category
                    new_txn.is_categorized = True
                    
                    is_anomaly = monitor.check_anomaly(new_txn)
                    new_txn.is_anomaly = is_anomaly
                    db.commit()
                    
                    if is_anomaly:
                        anomaly_count += 1
                        
                    budget = db.query(Budget).filter(
                        Budget.user_id == current_user.id,
                        Budget.category == category,
                        Budget.month == txn_date.month,
                        Budget.year == txn_date.year
                    ).first()
                    if budget:
                        budget.current_spent += new_txn.amount
                        db.commit()
                        
                    imported_count += 1
                    
        return {
            "status": "success",
            "message": f"Successfully imported {imported_count} transactions.",
            "imported_count": imported_count,
            "anomaly_count": anomaly_count
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error parsing PDF statement: {str(e)}")


