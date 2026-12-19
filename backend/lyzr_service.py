
import os
import httpx
from dotenv import load_dotenv

load_dotenv()

LYZR_WEBHOOK_URL = os.getenv("LYZR_WEBHOOK_URL")
LYZR_WORKFLOW_ID = os.getenv("LYZR_WORKFLOW_ID")
LYZR_WEBHOOK_SECRET = os.getenv("LYZR_WEBHOOK_SECRET")
LYZR_API_KEY = os.getenv("LYZR_API_KEY")


async def start_expense_analysis(
    transactions: dict,
    monthly_income: float,
    existing_budgets: dict,
    user_id: int
):
    """
    Starts the existing Lyzr expense analysis workflow.
    """

    if not all([
        LYZR_WEBHOOK_URL,
        LYZR_WORKFLOW_ID,
        LYZR_WEBHOOK_SECRET
    ]):
        raise RuntimeError(
            "Lyzr webhook configuration is missing."
        )

    payload = {
        "workflow_id": LYZR_WORKFLOW_ID,
        "environment": "test",
        "input": [
            {
                "transactions": transactions,
                "monthly_income": monthly_income,
                "existing_budgets": existing_budgets,
                "user_id": str(user_id)
            }
        ]
    }

    headers = {
        "Content-Type": "application/json",
        "x-webhook-secret": LYZR_WEBHOOK_SECRET
    }

    async with httpx.AsyncClient(timeout=60.0) as client:

        response = await client.post(
            LYZR_WEBHOOK_URL,
            json=payload,
            headers=headers
        )

    if response.status_code != 202:

        raise RuntimeError(
            f"Lyzr execution failed: "
            f"{response.status_code} - {response.text}"
        )

    return response.json()


async def get_expense_analysis_status(execution_id: str):
    """
    Retrieves the status and output of a Lyzr workflow execution.
    """

    if not LYZR_API_KEY:
        raise RuntimeError(
            "LYZR_API_KEY is missing from .env"
        )

    url = (
        "https://inference.studio.lyzr.ai"
        f"/api/executions/{execution_id}"
    )

    headers = {
        "x-api-key": LYZR_API_KEY
    }

    async with httpx.AsyncClient(timeout=30.0) as client:

        response = await client.get(
            url,
            headers=headers
        )

    if response.status_code != 200:

        raise RuntimeError(
            f"Could not retrieve Lyzr execution: "
            f"{response.status_code} - {response.text}"
        )

    return response.json()
