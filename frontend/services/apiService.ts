import Constants from 'expo-constants';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL || '';
const API_URL = `${BACKEND_URL}/api`;

interface Detection {
  id?: string;
  timestamp?: Date;
  magnetic_field: number;
  x_position?: number;
  y_position?: number;
  depth_estimate?: number;
  metal_type?: string;
  notes?: string;
  saved?: boolean;
}

interface Settings {
  sensitivity?: number;
  alert_threshold?: number;
  sound_enabled?: boolean;
  vibration_enabled?: boolean;
  save_all_readings?: boolean;
  calibration_offset?: number;
}

class ApiService {
  // ===== DETECTIONS =====
  
  async saveDetection(detection: Detection): Promise<Detection> {
    const response = await fetch(`${API_URL}/detections`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(detection)
    });
    
    if (!response.ok) throw new Error('Error al guardar detección');
    return response.json();
  }
  
  async getDetections(savedOnly: boolean = false): Promise<Detection[]> {
    const url = savedOnly ? `${API_URL}/detections?saved_only=true` : `${API_URL}/detections`;
    const response = await fetch(url);
    
    if (!response.ok) throw new Error('Error al obtener detecciones');
    return response.json();
  }
  
  async updateDetection(id: string, data: Partial<Detection>): Promise<Detection> {
    const response = await fetch(`${API_URL}/detections/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (!response.ok) throw new Error('Error al actualizar detección');
    return response.json();
  }
  
  async deleteDetection(id: string): Promise<void> {
    const response = await fetch(`${API_URL}/detections/${id}`, {
      method: 'DELETE'
    });
    
    if (!response.ok) throw new Error('Error al eliminar detección');
  }
  
  // ===== SETTINGS =====
  
  async getSettings(): Promise<Settings> {
    const response = await fetch(`${API_URL}/settings`);
    
    if (!response.ok) throw new Error('Error al obtener configuración');
    return response.json();
  }
  
  async updateSettings(settings: Settings): Promise<Settings> {
    const response = await fetch(`${API_URL}/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });
    
    if (!response.ok) throw new Error('Error al actualizar configuración');
    return response.json();
  }
  
  // ===== STATISTICS =====
  
  async getStatistics(): Promise<any> {
    const response = await fetch(`${API_URL}/statistics`);
    
    if (!response.ok) throw new Error('Error al obtener estadísticas');
    return response.json();
  }
}

export default new ApiService();
