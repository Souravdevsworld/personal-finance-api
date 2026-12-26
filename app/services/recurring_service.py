import calendar
from collections.abc import Sequence
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import RecurringTransaction, Transaction, User
from app.schemas.recurring import RecurringCreate, RecurringUpdate


def advance_due_date(current: date, frequency: str) -> date:
    """Compute the next due date for a recurring transaction."""
    if frequency == "daily":
        return current + timedelta(days=1)
    if frequency == "weekly":
        return current + timedelta(weeks=1)
    if frequency == "monthly":
        month = current.month + 1
        year = current.year
        if month > 12:
            month = 1
            year += 1
        day = min(current.day, calendar.monthrange(year, month)[1])
        return date(year, month, day)
    if frequency == "yearly":
        year = current.year + 1
        day = min(current.day, calendar.monthrange(year, current.month)[1])
        return date(year, current.month, day)
    raise ValueError(f"Unsupported frequency: {frequency}")


def create_recurring(
    db: Session,
    data: RecurringCreate,
    current_user: User,
) -> RecurringTransaction:
    item = RecurringTransaction(**data.model_dump(), user_id=current_user.id)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def get_user_recurring_list(
    db: Session,
    current_user: User,
) -> Sequence[RecurringTransaction]:
    statement = (
        select(RecurringTransaction)
        .where(RecurringTransaction.user_id == current_user.id)
        .order_by(RecurringTransaction.next_due_date.asc(), RecurringTransaction.id.desc())
    )
    return db.execute(statement).scalars().all()


def get_user_recurring(
    db: Session,
    recurring_id: int,
    current_user: User,
) -> RecurringTransaction | None:
    statement = select(RecurringTransaction).where(
        RecurringTransaction.id == recurring_id,
        RecurringTransaction.user_id == current_user.id,
    )
    return db.execute(statement).scalar_one_or_none()


def update_recurring(
    db: Session,
    recurring_id: int,
    update_data: RecurringUpdate,
    current_user: User,
) -> RecurringTransaction | None:
    item = get_user_recurring(db, recurring_id, current_user)
    if item is None:
        return None
    for field, value in update_data.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    db.commit()
    db.refresh(item)
    return item


def delete_recurring(
    db: Session,
    recurring_id: int,
    current_user: User,
) -> bool:
    item = get_user_recurring(db, recurring_id, current_user)
    if item is None:
        return False
    db.delete(item)
    db.commit()
    return True


def post_recurring_transaction(
    db: Session,
    recurring_id: int,
    current_user: User,
) -> tuple[Transaction, RecurringTransaction] | None:
    """Record a concrete transaction from a recurring rule and advance its next due date."""
    item = get_user_recurring(db, recurring_id, current_user)
    if item is None:
        return None

    tx = Transaction(
        user_id=current_user.id,
        amount=item.amount,
        transaction_type=item.transaction_type,
        category=item.category,
        description=item.description or f"Recurring ({item.frequency}): {item.category}",
        transaction_date=item.next_due_date,
    )
    item.next_due_date = advance_due_date(item.next_due_date, item.frequency)
    db.add(tx)
    db.commit()
    db.refresh(tx)
    db.refresh(item)
    return tx, item
