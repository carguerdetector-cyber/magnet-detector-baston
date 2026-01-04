from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============ MODELS ============

class Detection(BaseModel):
    id: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    magnetic_field: float  # Intensidad en microTesla
    x_position: float = 0.0  # Posición X para mapa 2D
    y_position: float = 0.0  # Posición Y para mapa 2D
    depth_estimate: Optional[float] = None  # Profundidad estimada
    metal_type: Optional[str] = None  # Tipo de metal detectado
    notes: Optional[str] = None
    saved: bool = False  # Si el usuario guardó esta detección

class DetectionCreate(BaseModel):
    magnetic_field: float
    x_position: float = 0.0
    y_position: float = 0.0
    depth_estimate: Optional[float] = None
    metal_type: Optional[str] = None
    notes: Optional[str] = None
    saved: bool = False

class DetectionUpdate(BaseModel):
    notes: Optional[str] = None
    metal_type: Optional[str] = None
    saved: Optional[bool] = None

class ScanSession(BaseModel):
    id: Optional[str] = None
    start_time: datetime = Field(default_factory=datetime.utcnow)
    end_time: Optional[datetime] = None
    total_detections: int = 0
    max_reading: float = 0.0
    avg_reading: float = 0.0
    scan_area: str = ""
    notes: Optional[str] = None

class ScanSessionCreate(BaseModel):
    scan_area: str = ""
    notes: Optional[str] = None

class Settings(BaseModel):
    id: Optional[str] = None
    sensitivity: float = 50.0  # 0-100
    alert_threshold: float = 100.0  # microTesla
    sound_enabled: bool = True
    vibration_enabled: bool = True
    save_all_readings: bool = False
    calibration_offset: float = 0.0
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class SettingsUpdate(BaseModel):
    sensitivity: Optional[float] = None
    alert_threshold: Optional[float] = None
    sound_enabled: Optional[bool] = None
    vibration_enabled: Optional[bool] = None
    save_all_readings: Optional[bool] = None
    calibration_offset: Optional[float] = None

# ============ HELPER FUNCTIONS ============

def serialize_doc(doc):
    """Convert MongoDB document to dict with string ID"""
    if doc and '_id' in doc:
        doc['id'] = str(doc['_id'])
        del doc['_id']
    return doc

# ============ ROUTES ============

@api_router.get("/")
async def root():
    return {"message": "Detector de Metales API v1.0", "status": "online"}

# ===== DETECTIONS =====

@api_router.post("/detections", response_model=Detection)
async def create_detection(detection: DetectionCreate):
    """Guardar una nueva detección"""
    detection_dict = detection.dict()
    detection_dict['timestamp'] = datetime.utcnow()
    
    result = await db.detections.insert_one(detection_dict)
    detection_dict['id'] = str(result.inserted_id)
    
    return Detection(**detection_dict)

@api_router.get("/detections", response_model=List[Detection])
async def get_detections(saved_only: bool = False, limit: int = 100):
    """Obtener detecciones guardadas"""
    query = {"saved": True} if saved_only else {}
    
    cursor = db.detections.find(query).sort("timestamp", -1).limit(limit)
    detections = await cursor.to_list(length=limit)
    
    return [Detection(**serialize_doc(d)) for d in detections]

@api_router.get("/detections/{detection_id}", response_model=Detection)
async def get_detection(detection_id: str):
    """Obtener una detección específica"""
    try:
        detection = await db.detections.find_one({"_id": ObjectId(detection_id)})
        if not detection:
            raise HTTPException(status_code=404, detail="Detección no encontrada")
        return Detection(**serialize_doc(detection))
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@api_router.patch("/detections/{detection_id}", response_model=Detection)
async def update_detection(detection_id: str, update: DetectionUpdate):
    """Actualizar una detección"""
    try:
        update_dict = {k: v for k, v in update.dict().items() if v is not None}
        
        if not update_dict:
            raise HTTPException(status_code=400, detail="No hay datos para actualizar")
        
        result = await db.detections.find_one_and_update(
            {"_id": ObjectId(detection_id)},
            {"$set": update_dict},
            return_document=True
        )
        
        if not result:
            raise HTTPException(status_code=404, detail="Detección no encontrada")
        
        return Detection(**serialize_doc(result))
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@api_router.delete("/detections/{detection_id}")
async def delete_detection(detection_id: str):
    """Eliminar una detección"""
    try:
        result = await db.detections.delete_one({"_id": ObjectId(detection_id)})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Detección no encontrada")
        return {"message": "Detección eliminada correctamente"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# ===== SCAN SESSIONS =====

@api_router.post("/sessions", response_model=ScanSession)
async def create_session(session: ScanSessionCreate):
    """Crear una nueva sesión de escaneo"""
    session_dict = session.dict()
    session_dict['start_time'] = datetime.utcnow()
    session_dict['total_detections'] = 0
    session_dict['max_reading'] = 0.0
    session_dict['avg_reading'] = 0.0
    
    result = await db.sessions.insert_one(session_dict)
    session_dict['id'] = str(result.inserted_id)
    
    return ScanSession(**session_dict)

@api_router.get("/sessions", response_model=List[ScanSession])
async def get_sessions(limit: int = 50):
    """Obtener sesiones de escaneo"""
    cursor = db.sessions.find().sort("start_time", -1).limit(limit)
    sessions = await cursor.to_list(length=limit)
    
    return [ScanSession(**serialize_doc(s)) for s in sessions]

@api_router.patch("/sessions/{session_id}")
async def end_session(session_id: str):
    """Finalizar una sesión de escaneo"""
    try:
        # Calcular estadísticas
        detections = await db.detections.find(
            {"timestamp": {"$gte": datetime.utcnow()}}
        ).to_list(1000)
        
        total = len(detections)
        max_reading = max([d['magnetic_field'] for d in detections]) if detections else 0
        avg_reading = sum([d['magnetic_field'] for d in detections]) / total if total > 0 else 0
        
        result = await db.sessions.find_one_and_update(
            {"_id": ObjectId(session_id)},
            {
                "$set": {
                    "end_time": datetime.utcnow(),
                    "total_detections": total,
                    "max_reading": max_reading,
                    "avg_reading": avg_reading
                }
            },
            return_document=True
        )
        
        if not result:
            raise HTTPException(status_code=404, detail="Sesión no encontrada")
        
        return ScanSession(**serialize_doc(result))
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# ===== SETTINGS =====

@api_router.get("/settings", response_model=Settings)
async def get_settings():
    """Obtener configuración actual"""
    settings = await db.settings.find_one()
    
    if not settings:
        # Crear configuración por defecto
        default_settings = Settings().dict()
        await db.settings.insert_one(default_settings)
        return Settings(**default_settings)
    
    return Settings(**serialize_doc(settings))

@api_router.patch("/settings", response_model=Settings)
async def update_settings(update: SettingsUpdate):
    """Actualizar configuración"""
    update_dict = {k: v for k, v in update.dict().items() if v is not None}
    update_dict['updated_at'] = datetime.utcnow()
    
    if not update_dict:
        raise HTTPException(status_code=400, detail="No hay datos para actualizar")
    
    # Buscar configuración existente
    settings = await db.settings.find_one()
    
    if settings:
        result = await db.settings.find_one_and_update(
            {"_id": settings['_id']},
            {"$set": update_dict},
            return_document=True
        )
    else:
        # Crear nueva configuración
        default_settings = Settings().dict()
        default_settings.update(update_dict)
        await db.settings.insert_one(default_settings)
        result = default_settings
    
    return Settings(**serialize_doc(result))

# ===== STATISTICS =====

@api_router.get("/statistics")
async def get_statistics():
    """Obtener estadísticas generales"""
    total_detections = await db.detections.count_documents({})
    saved_detections = await db.detections.count_documents({"saved": True})
    total_sessions = await db.sessions.count_documents({})
    
    # Detección más fuerte
    strongest = await db.detections.find_one(sort=[("magnetic_field", -1)])
    
    # Detecciones recientes
    recent = await db.detections.count_documents({
        "timestamp": {"$gte": datetime.utcnow().replace(hour=0, minute=0, second=0)}
    })
    
    return {
        "total_detections": total_detections,
        "saved_detections": saved_detections,
        "total_sessions": total_sessions,
        "strongest_detection": strongest['magnetic_field'] if strongest else 0,
        "detections_today": recent
    }

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
