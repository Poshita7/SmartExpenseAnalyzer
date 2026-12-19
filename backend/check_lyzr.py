
import asyncio
from lyzr_service import get_expense_analysis_status

async def main():
    execution_id = input("Enter Lyzr execution ID: ").strip()

    try:
        result = await get_expense_analysis_status(execution_id)
        print("\nLyzr execution response:")
        print(result)

    except Exception as error:
        print("\nError:", error)

asyncio.run(main())
