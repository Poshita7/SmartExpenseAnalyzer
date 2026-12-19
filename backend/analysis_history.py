
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from database import get_db
from models import AnalysisHistory, User
from schemas import AnalysisHistoryCreate, AnalysisHistoryResponse
from auth import get_current_user


router = APIRouter(
    prefix="/api/analysis-history",
    tags=["Analysis History"]
)


# Save a new analysis result
@router.post(
    "",
    response_model=AnalysisHistoryResponse,
    status_code=status.HTTP_201_CREATED
)
def save_analysis(
    history_data: AnalysisHistoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_history = AnalysisHistory(
        user_id=current_user.id,
        total_expenses=history_data.total_expenses,
        analysis_result=history_data.analysis_result
    )

    try:
        db.add(new_history)
        db.commit()
        db.refresh(new_history)

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save analysis history."
        )

    return new_history


# Get all analysis records belonging to the logged-in user
@router.get(
    "",
    response_model=List[AnalysisHistoryResponse]
)
def get_analysis_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return (
        db.query(AnalysisHistory)
        .filter(
            AnalysisHistory.user_id == current_user.id
        )
        .order_by(AnalysisHistory.created_at.desc())
        .all()
    )


# Get one specific analysis record
@router.get(
    "/{history_id}",
    response_model=AnalysisHistoryResponse
)
def get_analysis_by_id(
    history_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    history = (
        db.query(AnalysisHistory)
        .filter(
            AnalysisHistory.id == history_id,
            AnalysisHistory.user_id == current_user.id
        )
        .first()
    )

    if history is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis history not found."
        )

    return history
