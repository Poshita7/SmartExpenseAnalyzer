import json
import os
import re
import secrets

from datetime import date, datetime, timedelta, timezone
from statistics import mean, pstdev
from typing import Any, List, Optional, Literal

import jwt

from dotenv import load_dotenv
from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
    status,
    Header
)
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from pwdlib import PasswordHash

from database import get_db
from models import User

from schemas import (
    UserRegister,
    UserResponse,
    UserLogin,
    TokenResponse
)

from auth import get_current_user
from transactions import router as transaction_router
from budgets import router as budget_router
from analysis_history import router as analysis_history_router
from analysis import router as analysis_router
from investment_insights import router as investment_insights_router
from cors_config import configure_cors


# --------------------------------------------------
# 1. ENVIRONMENT CONFIGURATION
# --------------------------------------------------

load_dotenv()

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

ANALYTICS_API_SECRET = os.getenv("ANALYTICS_API_SECRET")

if not JWT_SECRET_KEY:
    raise RuntimeError("JWT_SECRET_KEY is not configured in .env")


# --------------------------------------------------
# 2. FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="Smart Expense Analyzer",
    description="Backend API for analysing personal expenses",
    version="1.0.0"
)

configure_cors(app)

password_hash = PasswordHash.recommended()

# Register API routers
app.include_router(transaction_router)
app.include_router(budget_router)
app.include_router(analysis_history_router)
app.include_router(analysis_router)
app.include_router(investment_insights_router)


# --------------------------------------------------
# 3. ANALYTICS ENDPOINT SECURITY
# --------------------------------------------------

def verify_analytics_secret(
    x_analytics_secret: str = Header(default="")
):
    if not ANALYTICS_API_SECRET:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Analytics endpoint authentication is not configured."
        )

    if not secrets.compare_digest(
        x_analytics_secret,
        ANALYTICS_API_SECRET
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized analytics request."
        )


# --------------------------------------------------
# 4. HELPER FUNCTION
# --------------------------------------------------

def loads_if_text(value: Any) -> Any:

    if isinstance(value, str):

        text = value.strip()

        if not text:
            return value

        text = re.sub(
            r"^```(?:json)?\s*|\s*```$",
            "",
            text,
            flags=re.IGNORECASE
        ).strip()

        try:
            return json.loads(text)

        except json.JSONDecodeError:
            return value

    return value


# --------------------------------------------------
# 5. TRANSACTION MODEL FOR ANALYTICS
# --------------------------------------------------

class Transaction(BaseModel):

    date: date

    description: str = Field(min_length=1)

    amount: float = Field(gt=0)

    transaction_type: Literal[
        "expense",
        "income",
        "refund"
    ]

    category: str = Field(min_length=1)


# --------------------------------------------------
# 6. ANALYTICS REQUEST MODEL
# --------------------------------------------------

class AnalyticsRequest(BaseModel):

    transactions: List[Transaction]

    monthly_income: Optional[float] = Field(
        default=None,
        gt=0
    )

    @field_validator("transactions", mode="before")
    @classmethod
    def validate_transactions(cls, value):

        value = loads_if_text(value)

        if isinstance(value, dict) and "transactions" in value:
            value = value["transactions"]

        return value

    @field_validator("monthly_income", mode="before")
    @classmethod
    def validate_monthly_income(cls, value):

        value = loads_if_text(value)

        if isinstance(value, str):

            cleaned = value.strip().replace(",", "")

            try:
                return float(cleaned)

            except ValueError:
                return value

        return value


# --------------------------------------------------
# 7. ROOT ENDPOINT
# --------------------------------------------------

@app.get("/")
def home():

    return {
        "message": "Welcome to Smart Expense Analyzer API"
    }


# --------------------------------------------------
# 8. HEALTH CHECK
# --------------------------------------------------

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "message": "Smart Expense Analyzer backend is running"
    }


# --------------------------------------------------
# 9. EXPENSE ANALYTICS ENDPOINT
# --------------------------------------------------

@app.post("/api/analytics")
def analyze_expenses(
    request: AnalyticsRequest,
    _: None = Depends(verify_analytics_secret)
):

    transactions = request.transactions
    monthly_income = request.monthly_income

    # Separate expenses from income and refunds
    expenses = [
        transaction
        for transaction in transactions
        if transaction.transaction_type == "expense"
    ]

    # TOTAL EXPENSES
    total_expenses = sum(
        transaction.amount
        for transaction in expenses
    )

    expense_count = len(expenses)

    # CATEGORY-WISE SPENDING
    category_totals = {}
    category_counts = {}

    for transaction in expenses:

        category = transaction.category

        category_totals[category] = (
            category_totals.get(category, 0)
            + transaction.amount
        )

        category_counts[category] = (
            category_counts.get(category, 0) + 1
        )

    category_breakdown = []

    for category, total in category_totals.items():

        percentage = (
            (total / total_expenses) * 100
            if total_expenses > 0
            else 0
        )

        category_breakdown.append({
            "category": category,
            "total_amount": round(total, 2),
            "transaction_count": category_counts[category],
            "percentage": round(percentage, 2)
        })

    # HIGHEST SPENDING CATEGORY
    highest_spending_category = (
        max(category_totals, key=category_totals.get)
        if category_totals
        else None
    )

    # AVERAGE EXPENSE
    average_expense = (
        total_expenses / expense_count
        if expense_count > 0
        else 0
    )

    # DAILY SPENDING
    daily_totals = {}

    for transaction in expenses:

        transaction_date = transaction.date.isoformat()

        daily_totals[transaction_date] = (
            daily_totals.get(transaction_date, 0)
            + transaction.amount
        )

    daily_spending = [
        {
            "date": transaction_date,
            "total_amount": round(total, 2)
        }
        for transaction_date, total in sorted(daily_totals.items())
    ]

    # REMAINING INCOME
    remaining_income = None

    if monthly_income is not None:

        remaining_income = round(
            monthly_income - total_expenses,
            2
        )

    # ANOMALY DETECTION
    category_amounts = {}

    for transaction in expenses:

        category = transaction.category

        category_amounts.setdefault(category, []).append(
            transaction.amount
        )

    anomalies = []

    for transaction in expenses:

        amounts = category_amounts[transaction.category]

        anomaly_status = "insufficient_data"
        severity = "not_applicable"
        z_score = None

        reason = (
            "Insufficient transactions in this category "
            "to identify unusual spending reliably."
        )

        if len(amounts) >= 4:

            average = mean(amounts)
            standard_deviation = pstdev(amounts)

            if standard_deviation > 0:

                z_score = (
                    transaction.amount - average
                ) / standard_deviation

            else:
                z_score = 0

            if z_score > 1.5:

                anomaly_status = "anomaly"
                severity = "medium"

                reason = (
                    "This transaction is considerably higher "
                    "than the usual spending in its category."
                )

            else:

                anomaly_status = "normal"
                severity = "not_applicable"

                reason = (
                    "This transaction is within the observed "
                    "spending pattern for its category."
                )

        anomalies.append({

            "date": transaction.date.isoformat(),

            "description": transaction.description,

            "amount": transaction.amount,

            "category": transaction.category,

            "anomaly_status": anomaly_status,

            "severity": severity,

            "z_score": (
                round(z_score, 2)
                if z_score is not None
                else None
            ),

            "reason": reason
        })

    # TREND SUMMARY
    trend_summary = (
        "Historical data is not yet available. "
        "More monthly records are required to identify trends."
    )

    # FINAL RESPONSE
    return {

        "total_expenses": round(total_expenses, 2),

        "expense_count": expense_count,

        "category_breakdown": category_breakdown,

        "highest_spending_category": highest_spending_category,

        "average_expense": round(average_expense, 2),

        "daily_spending": daily_spending,

        "remaining_income": remaining_income,

        "trend_summary": trend_summary,

        "anomalies": anomalies

    }


# --------------------------------------------------
# 10. USER REGISTRATION
# --------------------------------------------------

@app.post(
    "/api/auth/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    user_data: UserRegister,
    db: Session = Depends(get_db)
):

    existing_user = db.query(User).filter(
        User.email == user_data.email
    ).first()

    if existing_user:

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered."
        )

    hashed_password = password_hash.hash(user_data.password)

    new_user = User(
        name=user_data.name,
        email=user_data.email,
        password_hash=hashed_password
    )

    try:

        db.add(new_user)
        db.commit()
        db.refresh(new_user)

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered."
        )

    return new_user


# --------------------------------------------------
# 11. USER LOGIN
# --------------------------------------------------

@app.post(
    "/api/auth/login",
    response_model=TokenResponse
)
def login_user(
    user_data: UserLogin,
    db: Session = Depends(get_db)
):

    user = db.query(User).filter(
        User.email == user_data.email
    ).first()

    if not user or not password_hash.verify(
        user_data.password,
        user.password_hash
    ):

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    expiration_time = (
        datetime.now(timezone.utc)
        + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )

    access_token = jwt.encode(
        {
            "sub": str(user.id),
            "exp": expiration_time
        },
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


# --------------------------------------------------
# 12. GET LOGGED-IN USER
# --------------------------------------------------

@app.get(
    "/api/auth/me",
    response_model=UserResponse
)
def get_logged_in_user(
    current_user: User = Depends(get_current_user)
):

    return current_user
