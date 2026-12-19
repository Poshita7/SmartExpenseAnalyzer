
import asyncio
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import Transaction, Budget, AnalysisHistory, User
from auth import get_current_user

from lyzr_service import (
    start_expense_analysis,
    get_expense_analysis_status
)


router = APIRouter(
    prefix="/api/analysis",
    tags=["Expense Analysis"]
)


def verify_execution_owner(result, current_user):
    """
    Verifies that the Lyzr execution belongs to the logged-in user.
    """

    node_outputs = result.get("node_outputs") or {}

    agent_one_records = (
        node_outputs.get("AI Agent 1", {}).get("0", [])
    )

    if not agent_one_records:
        raise HTTPException(
            status_code=403,
            detail="Unable to verify ownership of this analysis."
        )

    execution_user_id = agent_one_records[0].get("user_id")

    if execution_user_id is None:
        raise HTTPException(
            status_code=403,
            detail="Execution does not contain verified user information."
        )

    if str(execution_user_id) != str(current_user.id):
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to access this analysis."
        )


def save_analysis_to_history(
    db,
    current_user,
    result,
    total_income,
    total_expenses
):
    """
    Extracts the final Lyzr output and saves it to analysis history.
    """

    # Verify ownership before processing or saving the result.
    verify_execution_owner(result, current_user)

    execution_id = result.get("execution_id")

    if not execution_id:
        raise HTTPException(
            status_code=502,
            detail="The analysis execution ID is missing."
        )

    # Prevent saving the same execution more than once.
    existing_histories = (
        db.query(AnalysisHistory)
        .filter(
            AnalysisHistory.user_id == current_user.id
        )
        .all()
    )

    for history in existing_histories:
        saved_execution_id = (
            history.analysis_result or {}
        ).get("execution_id")

        if saved_execution_id == execution_id:
            raise HTTPException(
                status_code=409,
                detail="This analysis has already been saved."
            )

    outputs = result.get("outputs") or {}
    node_outputs = result.get("node_outputs") or {}

    # Final Agent 4 output
    final_agent_records = (
        outputs.get("AI Agent 4", {}).get("0", [])
    )

    if not final_agent_records:
        raise HTTPException(
            status_code=502,
            detail="The final analysis output is unavailable."
        )

    final_agent = final_agent_records[0]

    analytics = final_agent.get("body") or {}
    recommendations = final_agent.get("output") or {}

    if not analytics or not recommendations:
        raise HTTPException(
            status_code=502,
            detail="The final analysis or recommendations are incomplete."
        )

    # Agent 1 classification output
    agent_one_records = (
        node_outputs.get("AI Agent 1", {}).get("0", [])
    )

    classification = (
        agent_one_records[0].get("output", {})
        if agent_one_records
        else {}
    )

    analysis_result = {
        "execution_id": execution_id,
        "workflow_status": result.get("status"),
        "classification": classification,
        "analytics": analytics,
        "anomalies": analytics.get("anomalies", []),
        "budget_recommendations": recommendations.get(
            "budget_recommendations", []
        ),
        "general_recommendations": recommendations.get(
            "general_recommendations", []
        ),
        "information_gaps": recommendations.get(
            "information_gaps", []
        ),
        "overall_savings_summary": recommendations.get(
            "overall_savings_summary", ""
        )
    }

    history = AnalysisHistory(
        user_id=current_user.id,
        total_expenses=total_expenses,
        analysis_result=analysis_result
    )

    try:
        db.add(history)
        db.commit()
        db.refresh(history)

    except Exception:
        db.rollback()
        raise

    return {
        "message": "Expense analysis saved successfully.",
        "history_id": history.id,
        "total_income": float(total_income),
        "total_expenses": float(total_expenses),
        "remaining_income": float(
            total_income - total_expenses
        ),
        "analysis_result": analysis_result
    }


def get_user_financial_totals(db, user_id):
    """
    Fetches the logged-in user's transactions and calculates totals.
    """

    transactions = (
        db.query(Transaction)
        .filter(Transaction.user_id == user_id)
        .all()
    )

    total_income = sum(
        (
            item.amount
            for item in transactions
            if item.transaction_type == "income"
        ),
        Decimal("0")
    )

    total_expenses = sum(
        (
            item.amount
            for item in transactions
            if item.transaction_type == "expense"
        ),
        Decimal("0")
    )

    return transactions, total_income, total_expenses


@router.post("/save-completed/{execution_id}")
async def save_completed_analysis(
    execution_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Saves an already completed Lyzr execution.
    Does not start a new workflow execution.
    """

    try:
        result = await get_expense_analysis_status(
            execution_id
        )

        execution_status = str(
            result.get("status", "")
        ).lower()

        if execution_status not in ["success", "completed"]:
            raise HTTPException(
                status_code=400,
                detail=(
                    "This execution is not successful. "
                    f"Current status: {execution_status}"
                )
            )

        # Confirm the returned execution matches the requested ID.
        if result.get("execution_id") != execution_id:
            raise HTTPException(
                status_code=400,
                detail="The returned execution ID does not match."
            )

        _, total_income, total_expenses = (
            get_user_financial_totals(
                db,
                current_user.id
            )
        )

        return save_analysis_to_history(
            db,
            current_user,
            result,
            total_income,
            total_expenses
        )

    except HTTPException:
        raise

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=502,
            detail="Could not retrieve or save the completed analysis."
        )


@router.post("/run")
async def run_expense_analysis(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Starts the existing Lyzr workflow, waits for completion,
    and saves the final analysis to history.
    """

    transactions, monthly_income, total_expenses = (
        get_user_financial_totals(
            db,
            current_user.id
        )
    )

    if not transactions:
        raise HTTPException(
            status_code=400,
            detail="Add transactions before running an analysis."
        )

    if monthly_income <= 0:
        raise HTTPException(
            status_code=400,
            detail=(
                "No income found. Add an income transaction "
                "before analysis."
            )
        )

    # Prepare transaction data for the existing Lyzr workflow.
    transaction_data = [
        {
            "date": item.transaction_date.isoformat(),
            "description": item.description,
            "amount": float(item.amount),
            "transaction_type": item.transaction_type,
            "category": item.category
        }
        for item in transactions
    ]

    # Fetch the user's existing budgets.
    budgets = (
        db.query(Budget)
        .filter(Budget.user_id == current_user.id)
        .all()
    )

    existing_budgets = {
        item.category: float(item.monthly_budget)
        for item in budgets
    }

    try:
        # Start the existing Lyzr workflow.
        execution = await start_expense_analysis(
            transactions={
                "transactions": transaction_data
            },
            monthly_income=float(monthly_income),
            existing_budgets=existing_budgets,
            user_id=current_user.id
        )

        execution_id = execution.get("execution_id")

        if not execution_id:
            raise RuntimeError(
                "Lyzr did not return an execution ID."
            )

        result = None

        # Poll the existing execution.
        # Maximum wait: 60 attempts x 2 seconds = 120 seconds.
        for attempt in range(60):

            await asyncio.sleep(2)

            result = await get_expense_analysis_status(
                execution_id
            )

            execution_status = str(
                result.get("status", "")
            ).lower()

            if execution_status in ["success", "completed"]:
                break

            if execution_status in ["failed", "cancelled"]:
                raise RuntimeError(
                    "The Lyzr workflow did not complete successfully."
                )

        else:
            raise HTTPException(
                status_code=504,
                detail={
                    "message": (
                        "The analysis is still processing. "
                        "Use the execution ID to check its status. "
                        "Do not start another execution yet."
                    ),
                    "execution_id": execution_id
                }
            )

        # Confirm that the returned execution belongs to this user.
        if result.get("execution_id") != execution_id:
            raise HTTPException(
                status_code=502,
                detail="The returned execution ID does not match."
            )

        # Save the completed result.
        return save_analysis_to_history(
            db,
            current_user,
            result,
            monthly_income,
            total_expenses
        )

    except HTTPException:
        raise

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=502,
            detail="Expense analysis could not be completed or saved."
        )
