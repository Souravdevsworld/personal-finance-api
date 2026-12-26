from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.database import get_db
from app.db.models import RecurringTransaction, User
from app.schemas.recurring import (
    RecurringCreate,
    RecurringResponse,
    RecurringUpdate,
)
from app.schemas.transaction import TransactionResponse
from app.services.recurring_service import (
    create_recurring,
    delete_recurring,
    get_user_recurring,
    get_user_recurring_list,
    post_recurring_transaction,
    update_recurring,
)

router = APIRouter(prefix="/api/recurring", tags=["Recurring Transactions"])

RECURRING_NOT_FOUND = "Recurring transaction not found"


@router.post(
    "/",
    response_model=RecurringResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_recurring_endpoint(
    data: RecurringCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> RecurringTransaction:
    return create_recurring(db, data, current_user)


@router.get("/", response_model=list[RecurringResponse])
def list_recurring_endpoint(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> list[RecurringTransaction]:
    return list(get_user_recurring_list(db, current_user))


@router.get("/{recurring_id}", response_model=RecurringResponse)
def get_recurring_endpoint(
    recurring_id: Annotated[int, Path(ge=1, le=9223372036854775807)],
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> RecurringTransaction:
    item = get_user_recurring(db, recurring_id, current_user)
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=RECURRING_NOT_FOUND,
        )
    return item


@router.put("/{recurring_id}", response_model=RecurringResponse)
def update_recurring_endpoint(
    recurring_id: Annotated[int, Path(ge=1, le=9223372036854775807)],
    update_data: RecurringUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> RecurringTransaction:
    item = update_recurring(db, recurring_id, update_data, current_user)
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=RECURRING_NOT_FOUND,
        )
    return item


@router.post(
    "/{recurring_id}/post",
    response_model=TransactionResponse,
    status_code=status.HTTP_201_CREATED,
)
def post_recurring_endpoint(
    recurring_id: Annotated[int, Path(ge=1, le=9223372036854775807)],
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    result = post_recurring_transaction(db, recurring_id, current_user)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=RECURRING_NOT_FOUND,
        )
    tx, _ = result
    return tx


@router.delete("/{recurring_id}")
def delete_recurring_endpoint(
    recurring_id: Annotated[int, Path(ge=1, le=9223372036854775807)],
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> dict[str, str]:
    deleted = delete_recurring(db, recurring_id, current_user)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=RECURRING_NOT_FOUND,
        )
    return {"message": "Recurring transaction deleted successfully"}
