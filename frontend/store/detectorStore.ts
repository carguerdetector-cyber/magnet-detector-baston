import { create } from 'zustand';

interface Detection {
  id?: string;
  timestamp: Date;
  magnetic_field: number;
  x_position: number;
  y_position: number;
  depth_estimate?: number;
  metal_type?: string;
  notes?: string;
  saved: boolean;
}

interface DetectorState {
  // BLE
  isConnected: boolean;
  deviceId: string | null;
  deviceName: string | null;
  
  // Estado del detector
  isScanning: boolean;
  currentReading: number;
  readings: number[];
  detections2D: Array<{x: number, y: number, value: number}>;
  detections3D: Array<{x: number, y: number, z: number, value: number}>;
  
  // Configuración
  sensitivity: number;
  alertThreshold: number;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  calibrationOffset: number;
  
  // Estadísticas
  maxReading: number;
  avgReading: number;
  detectionsCount: number;
  
  // Acciones
  setConnected: (connected: boolean, deviceId?: string, deviceName?: string) => void;
  setScanning: (scanning: boolean) => void;
  addReading: (value: number, x?: number, y?: number) => void;
  clearReadings: () => void;
  updateSettings: (settings: Partial<DetectorState>) => void;
  reset: () => void;
}

const MAX_READINGS = 100;

export const useDetectorStore = create<DetectorState>((set, get) => ({
  // Estado inicial
  isConnected: false,
  deviceId: null,
  deviceName: null,
  isScanning: false,
  currentReading: 0,
  readings: [],
  detections2D: [],
  detections3D: [],
  sensitivity: 50,
  alertThreshold: 100,
  soundEnabled: true,
  vibrationEnabled: true,
  calibrationOffset: 0,
  maxReading: 0,
  avgReading: 0,
  detectionsCount: 0,
  
  // Acciones
  setConnected: (connected, deviceId, deviceName) => 
    set({ 
      isConnected: connected, 
      deviceId: deviceId || null,
      deviceName: deviceName || null
    }),
  
  setScanning: (scanning) => {
    if (!scanning) {
      // Al detener, calcular estadísticas finales
      const readings = get().readings;
      if (readings.length > 0) {
        const max = Math.max(...readings);
        const avg = readings.reduce((a, b) => a + b, 0) / readings.length;
        set({ isScanning: false, maxReading: max, avgReading: avg });
      } else {
        set({ isScanning: false });
      }
    } else {
      set({ isScanning: true });
    }
  },
  
  addReading: (value, x = 0, y = 0) => {
    const state = get();
    const adjustedValue = value - state.calibrationOffset;
    
    // Actualizar lecturas
    const newReadings = [...state.readings, adjustedValue];
    if (newReadings.length > MAX_READINGS) {
      newReadings.shift();
    }
    
    // Actualizar detecciones 2D
    const new2D = [...state.detections2D, { x, y, value: adjustedValue }];
    if (new2D.length > 500) {
      new2D.shift();
    }
    
    // Actualizar detecciones 3D (simulamos profundidad basada en intensidad)
    const estimatedDepth = Math.max(0, 100 - (adjustedValue / 2));
    const new3D = [...state.detections3D, { x, y, z: estimatedDepth, value: adjustedValue }];
    if (new3D.length > 500) {
      new3D.shift();
    }
    
    // Calcular estadísticas
    const max = Math.max(state.maxReading, adjustedValue);
    const count = state.detectionsCount + 1;
    
    set({
      currentReading: adjustedValue,
      readings: newReadings,
      detections2D: new2D,
      detections3D: new3D,
      maxReading: max,
      detectionsCount: count
    });
  },
  
  clearReadings: () => 
    set({ 
      readings: [], 
      detections2D: [], 
      detections3D: [],
      currentReading: 0,
      maxReading: 0,
      avgReading: 0,
      detectionsCount: 0
    }),
  
  updateSettings: (settings) => 
    set(settings),
  
  reset: () => 
    set({
      isConnected: false,
      deviceId: null,
      deviceName: null,
      isScanning: false,
      currentReading: 0,
      readings: [],
      detections2D: [],
      detections3D: [],
      maxReading: 0,
      avgReading: 0,
      detectionsCount: 0
    })
}));
