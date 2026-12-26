from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.database import get_db
from app.db.models import SavingsGoal, User
from app.schemas.savings_goal import (
    SavingsGoalContribution,
    SavingsGoalCreate,
    SavingsGoalResponse,
    SavingsGoalUpdate,
)
from app.services.savings_goal_service import (
    contribute_to_savings_goal,
    create_savings_goal,
    delete_savings_goal,
    get_user_savings_goal,
    get_user_savings_goals,
    update_savings_goal,
)

router = APIRouter(prefix="/api/goals", tags=["Savings Goals"])

GOAL_NOT_FOUND = "Savings goal not found"


@router.post(
    "/",
    response_model=SavingsGoalResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_goal_endpoint(
    goal_data: SavingsGoalCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> SavingsGoal:
    return create_savings_goal(db, goal_data, current_user)


@router.get("/", response_model=list[SavingsGoalResponse])
def list_goals_endpoint(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> list[SavingsGoal]:
    return list(get_user_savings_goals(db, current_user))


@router.get("/{goal_id}", response_model=SavingsGoalResponse)
def get_goal_endpoint(
    goal_id: Annotated[int, Path(ge=1, le=9223372036854775807)],
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> SavingsGoal:
    goal = get_user_savings_goal(db, goal_id, current_user)
    if goal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=GOAL_NOT_FOUND,
        )
    return goal


@router.put("/{goal_id}", response_model=SavingsGoalResponse)
def update_goal_endpoint(
    goal_id: Annotated[int, Path(ge=1, le=9223372036854775807)],
    update_data: SavingsGoalUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> SavingsGoal:
    goal = update_savings_goal(db, goal_id, update_data, current_user)
    if goal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=GOAL_NOT_FOUND,
        )
    return goal


@router.post("/{goal_id}/contribute", response_model=SavingsGoalResponse)
def contribute_goal_endpoint(
    goal_id: Annotated[int, Path(ge=1, le=9223372036854775807)],
    contribution: SavingsGoalContribution,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> SavingsGoal:
    goal = contribute_to_savings_goal(db, goal_id, contribution, current_user)
    if goal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=GOAL_NOT_FOUND,
        )
    return goal


@router.delete("/{goal_id}")
def delete_goal_endpoint(
    goal_id: Annotated[int, Path(ge=1, le=9223372036854775807)],
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> dict[str, str]:
    deleted = delete_savings_goal(db, goal_id, current_user)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=GOAL_NOT_FOUND,
        )
    return {"message": "Savings goal deleted successfully"}
