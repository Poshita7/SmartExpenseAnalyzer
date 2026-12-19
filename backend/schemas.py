
from datetime import date, datetime
from decimal import Decimal
from typing import Any, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator
)


# ---------------- USER SCHEMAS ----------------

class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Name must contain at least 2 characters.")

        return value


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    created_at: datetime


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str


# ---------------- TRANSACTION SCHEMAS ----------------

class TransactionCreate(BaseModel):
    transaction_date: date
    description: str = Field(min_length=1, max_length=255)
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    transaction_type: Literal["expense", "income", "refund"]
    category: str = Field(min_length=1, max_length=100)

    @field_validator("description", "category")
    @classmethod
    def validate_text_fields(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty.")

        return value


class TransactionUpdate(BaseModel):
    transaction_date: date | None = None
    description: str | None = Field(
        default=None, min_length=1, max_length=255
    )
    amount: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=12,
        decimal_places=2
    )
    transaction_type: Literal["expense", "income", "refund"] | None = None
    category: str | None = Field(
        default=None, min_length=1, max_length=100
    )

    @field_validator("description", "category")
    @classmethod
    def validate_text_fields(cls, value):
        if value is None:
            return value

        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty.")

        return value


class TransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    transaction_date: date
    description: str
    amount: Decimal
    transaction_type: str
    category: str


# ---------------- BUDGET SCHEMAS ----------------

class BudgetCreate(BaseModel):
    category: str = Field(min_length=1, max_length=100)
    monthly_budget: Decimal = Field(
        gt=0,
        max_digits=12,
        decimal_places=2
    )

    @field_validator("category")
    @classmethod
    def validate_category(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Category cannot be empty.")

        return value


class BudgetUpdate(BaseModel):
    category: str | None = Field(
        default=None,
        min_length=1,
        max_length=100
    )
    monthly_budget: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=12,
        decimal_places=2
    )

    @field_validator("category")
    @classmethod
    def validate_category(cls, value):
        if value is None:
            return value

        value = value.strip()

        if not value:
            raise ValueError("Category cannot be empty.")

        return value


class BudgetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    category: str
    monthly_budget: Decimal


# ---------------- ANALYSIS HISTORY SCHEMAS ----------------

class AnalysisHistoryCreate(BaseModel):
    total_expenses: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2
    )
    analysis_result: dict[str, Any] = Field(min_length=1)


class AnalysisHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    total_expenses: Decimal | None
    analysis_result: dict[str, Any]
    created_at: datetime
