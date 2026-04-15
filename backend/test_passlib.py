
from passlib.context import CryptContext
print("Imported CryptContext")
try:
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    print("Created CryptContext")
    hash = pwd_context.hash("test")
    print(f"Hash created: {hash}")
    print("Success")
except Exception as e:
    print(f"Error: {e}")
