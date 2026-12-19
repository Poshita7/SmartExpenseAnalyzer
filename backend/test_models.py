
from models import User, Transaction, Budget, AnalysisHistory

print("Models imported successfully!")

print("Users table:", User.__tablename__)
print("Transactions table:", Transaction.__tablename__)
print("Budgets table:", Budget.__tablename__)
print("Analysis History table:", AnalysisHistory.__tablename__)
