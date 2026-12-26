from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import SavingsGoal, User
from app.schemas.savings_goal import (
    SavingsGoalContribution,
    SavingsGoalCreate,
    SavingsGoalUpdate,
)


def create_savings_goal(
    db: Session,
    goal_data: SavingsGoalCreate,
    current_user: User,
) -> SavingsGoal:
    goal = SavingsGoal(**goal_data.model_dump(), user_id=current_user.id)
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


def get_user_savings_goals(
    db: Session,
    current_user: User,
) -> Sequence[SavingsGoal]:
    statement = (
        select(SavingsGoal)
        .where(SavingsGoal.user_id == current_user.id)
        .order_by(SavingsGoal.created_at.desc(), SavingsGoal.id.desc())
    )
    return db.execute(statement).scalars().all()


def get_user_savings_goal(
    db: Session,
    goal_id: int,
    current_user: User,
) -> SavingsGoal | None:
    statement = select(SavingsGoal).where(
        SavingsGoal.id == goal_id,
        SavingsGoal.user_id == current_user.id,
    )
    return db.execute(statement).scalar_one_or_none()


def update_savings_goal(
    db: Session,
    goal_id: int,
    update_data: SavingsGoalUpdate,
    current_user: User,
) -> SavingsGoal | None:
    goal = get_user_savings_goal(db, goal_id, current_user)
    if goal is None:
        return None
    for field, value in update_data.model_dump(exclude_unset=True).items():
        setattr(goal, field, value)
    db.commit()
    db.refresh(goal)
    return goal


def contribute_to_savings_goal(
    db: Session,
    goal_id: int,
    contribution: SavingsGoalContribution,
    current_user: User,
) -> SavingsGoal | None:
    goal = get_user_savings_goal(db, goal_id, current_user)
    if goal is None:
        return None
    goal.current_amount = goal.current_amount + contribution.amount
    db.commit()
    db.refresh(goal)
    return goal


def delete_savings_goal(
    db: Session,
    goal_id: int,
    current_user: User,
) -> bool:
    goal = get_user_savings_goal(db, goal_id, current_user)
    if goal is None:
        return False
    db.delete(goal)
    db.commit()
    return True
