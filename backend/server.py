from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import httpx
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta, timezone
import jwt
import bcrypt
from passlib.context import CryptContext
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security setup
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer(auto_error=False)
JWT_SECRET = os.environ.get('JWT_SECRET')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRATION_HOURS = int(os.environ.get('JWT_EXPIRATION_HOURS', 24))

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    picture: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_active: bool = True

class UserSignUp(BaseModel):
    name: str
    email: EmailStr
    password: str
    gender: Optional[str] = None
    date_of_birth: Optional[str] = None

class UserSignIn(BaseModel):
    email: EmailStr
    password: str

class SessionData(BaseModel):
    id: str
    email: str
    name: str
    picture: Optional[str] = None
    session_token: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    picture: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[str] = None
    created_at: datetime

# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_jwt_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return encoded_jwt

def verify_jwt_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.JWTError:
        return None

def validate_password_strength(password: str) -> Dict[str, Any]:
    """Validate password strength and return detailed feedback"""
    score = 0
    feedback = []
    
    if len(password) >= 8:
        score += 1
    else:
        feedback.append("Password must be at least 8 characters long")
    
    if re.search(r"[a-z]", password):
        score += 1
    else:
        feedback.append("Password must contain at least one lowercase letter")
    
    if re.search(r"[A-Z]", password):
        score += 1
    else:
        feedback.append("Password must contain at least one uppercase letter")
    
    if re.search(r"\d", password):
        score += 1
    else:
        feedback.append("Password must contain at least one number")
    
    if re.search(r"[!@#$%^&*(),.?\":{}|<>]", password):
        score += 1
    else:
        feedback.append("Password must contain at least one special character")
    
    strength_levels = ["Very Weak", "Weak", "Fair", "Good", "Strong"]
    strength = strength_levels[min(score, 4)]
    
    return {
        "score": score,
        "strength": strength,
        "feedback": feedback,
        "is_valid": score >= 4
    }

async def get_current_user(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)) -> Optional[dict]:
    """Get current user from JWT token or session cookie"""
    token = None
    
    # Try to get token from Authorization header
    if credentials:
        token = credentials.credentials
    
    # If no bearer token, try to get from cookie
    if not token:
        token = request.cookies.get("session_token")
    
    if not token:
        return None
    
    # First try to verify as JWT token (for regular auth)
    payload = verify_jwt_token(token)
    if payload:
        user_id = payload.get("sub")
        if user_id:
            user = await db.users.find_one({"id": user_id})
            if user:
                return user
    
    # If JWT fails, try as session token (for Google OAuth)
    session = await db.sessions.find_one({"session_token": token})
    if session:
        # Check if session is expired (7 days)
        if session.get("expires_at") and session["expires_at"] > datetime.now(timezone.utc):
            user = await db.users.find_one({"id": session["user_id"]})
            if user:
                return user
    
    return None

# Auth routes
@api_router.post("/auth/signup")
async def signup(response: Response, user_data: UserSignUp):
    """Register a new user"""
    try:
        # Check if user already exists
        existing_user = await db.users.find_one({"email": user_data.email})
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="User with this email already exists"
            )
        
        # Validate password strength
        password_validation = validate_password_strength(user_data.password)
        if not password_validation["is_valid"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "message": "Password does not meet requirements",
                    "validation": password_validation
                }
            )
        
        # Hash password
        hashed_password = hash_password(user_data.password)
        
        # Create user
        user = User(
            email=user_data.email,
            name=user_data.name,
            gender=user_data.gender,
            date_of_birth=user_data.date_of_birth
        )
        
        # Prepare user data for MongoDB
        user_dict = user.dict()
        user_dict["password"] = hashed_password
        
        # Insert user into database
        await db.users.insert_one(user_dict)
        
        # Create JWT token
        token = create_jwt_token({"sub": user.id, "email": user.email})
        
        # Set secure cookie
        response.set_cookie(
            key="session_token",
            value=token,
            max_age=JWT_EXPIRATION_HOURS * 3600,
            httponly=True,
            secure=True,
            samesite="none"
        )
        
        return {
            "message": "User created successfully",
            "user": UserResponse(**user_dict),
            "token": token
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Signup error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )

@api_router.post("/auth/login")
async def login(response: Response, user_data: UserSignIn):
    """Authenticate user"""
    try:
        # Find user by email
        user = await db.users.find_one({"email": user_data.email})
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )
        
        # Verify password
        if not verify_password(user_data.password, user["password"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )
        
        # Create JWT token
        token = create_jwt_token({"sub": user["id"], "email": user["email"]})
        
        # Set secure cookie
        response.set_cookie(
            key="session_token",
            value=token,
            max_age=JWT_EXPIRATION_HOURS * 3600,
            httponly=True,
            secure=True,
            samesite="none"
        )
        
        return {
            "message": "Login successful",
            "user": UserResponse(**user),
            "token": token
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Login error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )

@api_router.post("/auth/google")
async def google_auth(request: Request, response: Response):
    """Handle Google OAuth authentication via Emergent Auth"""
    try:
        body = await request.json()
        session_id = body.get("session_id")
        
        if not session_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Session ID is required"
            )
        
        # Call Emergent Auth API to get session data
        async with httpx.AsyncClient() as client:
            auth_response = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            
            if auth_response.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid session ID"
                )
            
            session_data = auth_response.json()
        
        # Check if user already exists
        existing_user = await db.users.find_one({"email": session_data["email"]})
        
        if existing_user:
            user = existing_user
        else:
            # Create new user
            user = User(
                email=session_data["email"],
                name=session_data["name"],
                picture=session_data.get("picture")
            )
            user_dict = user.dict()
            await db.users.insert_one(user_dict)
            user = user_dict
        
        # Store session data with expiration (7 days)
        session_doc = {
            "session_token": session_data["session_token"],
            "user_id": user["id"],
            "created_at": datetime.now(timezone.utc),
            "expires_at": datetime.now(timezone.utc) + timedelta(days=7)
        }
        await db.sessions.insert_one(session_doc)
        
        # Set secure cookie
        response.set_cookie(
            key="session_token",
            value=session_data["session_token"],
            max_age=7 * 24 * 3600,  # 7 days
            httponly=True,
            secure=True,
            samesite="none"
        )
        
        return {
            "message": "Google authentication successful",
            "user": UserResponse(**user),
            "token": session_data["session_token"]
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Google auth error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    """Logout user"""
    try:
        # Clear cookie
        response.delete_cookie(
            key="session_token",
            httponly=True,
            secure=True,
            samesite="none"
        )
        
        # If session token exists, remove from sessions table
        token = request.cookies.get("session_token")
        if token:
            await db.sessions.delete_one({"session_token": token})
        
        return {"message": "Logout successful"}
        
    except Exception as e:
        logging.error(f"Logout error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )

@api_router.get("/auth/me")
async def get_current_user_info(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current user information"""
    user = await get_current_user(request, credentials)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated"
        )
    
    return UserResponse(**user)

@api_router.post("/auth/validate-password")
async def validate_password(request: Request):
    """Validate password strength"""
    try:
        body = await request.json()
        password = body.get("password", "")
        
        validation = validate_password_strength(password)
        return validation
        
    except Exception as e:
        logging.error(f"Password validation error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )

# Basic routes
@api_router.get("/")
async def root():
    return {"message": "Authentication API is running"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc)}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()