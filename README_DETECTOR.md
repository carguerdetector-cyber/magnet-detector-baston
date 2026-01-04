# 🔍 Detector de Metales con ESP32 - Aplicación Móvil

Una aplicación móvil profesional para controlar y visualizar datos de un magnetómetro ESP32, funcionando como un detector de metales avanzado similar a OKM.

## 📱 Características Principales

### 🎯 Detección en Tiempo Real
- **Conexión Bluetooth Low Energy (BLE)** con ESP32
- **Medidor en tiempo real** del campo magnético en microTesla (μT)
- **Gráfico temporal** de lecturas continuas
- **Alertas visuales y por vibración** cuando se detecta metal
- **Indicador de intensidad** con barra de progreso colorizada

### 🗺️ Visualización 2D
- **Mapa de calor** del área escaneada
- **Marcadores de intensidad** con colores según el nivel
- **Cuadrícula de referencia** para ubicación precisa
- **Leyenda de intensidades** (Baja, Media, Alta, Muy Alta)
- **Estadísticas del mapa** (puntos mapeados, área cubierta)

### 🎲 Visualización 3D
- **Representación tridimensional** del campo magnético
- **Proyección isométrica** interactiva
- **Rotación en ejes X e Y** para exploración completa
- **Control de zoom** (0.5x a 2x)
- **Indicadores de profundidad** estimada de objetos
- **Líneas de conexión** al plano base para referencia
- **Cubo de referencia** con ejes 3D

### 📊 Historial de Detecciones
- **Guardar detecciones importantes** con timestamp
- **Editar notas** de cada detección
- **Especificar tipo de metal** detectado
- **Ver coordenadas** de posición (X, Y)
- **Profundidad estimada** del objeto
- **Eliminar detecciones** individuales
- **Formato de fecha** en español

### ⚙️ Ajustes y Calibración
- **Ajuste de sensibilidad** (0-100)
- **Umbral de alerta** personalizable
- **Activar/desactivar sonido** de alertas
- **Activar/desactivar vibración**
- **Offset de calibración** para compensar lecturas
- **Guardar configuración** en base de datos
- **Resetear aplicación** a valores por defecto

## 🏗️ Arquitectura Técnica

### Frontend (Expo/React Native)
```
frontend/
├── app/
│   ├── (tabs)/
│   │   ├── _layout.tsx        # Navegación por pestañas
│   │   ├── index.tsx           # Detector principal
│   │   ├── map2d.tsx           # Vista 2D
│   │   ├── view3d.tsx          # Vista 3D
│   │   ├── history.tsx         # Historial
│   │   └── settings.tsx        # Ajustes
│   └── index.tsx               # Redirección inicial
├── components/                 # Componentes reutilizables
├── services/
│   ├── bleService.ts          # Servicio Bluetooth LE
│   └── apiService.ts          # Cliente API REST
├── store/
│   └── detectorStore.ts       # Estado global (Zustand)
└── constants/
    └── Colors.ts              # Paleta de colores
```

### Backend (FastAPI/Python)
```
backend/
└── server.py                  # API REST con MongoDB
    ├── /api/detections       # CRUD de detecciones
    ├── /api/sessions         # Sesiones de escaneo
    ├── /api/settings         # Configuración
    └── /api/statistics       # Estadísticas
```

## 🔧 Configuración del ESP32

### UUIDs de Bluetooth (IMPORTANTE)
Debes configurar estos UUIDs en tu código ESP32:

```cpp
// En bleService.ts líneas 9-10
private SERVICE_UUID = '4fafc201-1fb5-459e-8fcc-c5c9c331914b';
private CHARACTERISTIC_UUID = 'beb5483e-36e1-4688-b7f5-ea07361b26a8';
```

### Formato de Datos
El ESP32 debe enviar datos por BLE en este formato:
- **Tipo**: String codificado en Base64
- **Contenido**: Valor del magnetómetro como número float
- **Ejemplo**: "125.45" → "MTI1LjQ1" (base64)

### Comandos que Acepta
La app puede enviar estos comandos al ESP32:
- `CALIBRATE` - Para calibrar el sensor
- `START` - Iniciar escaneo
- `STOP` - Detener escaneo
- `SENSITIVITY:XX` - Ajustar sensibilidad (XX = 0-100)

### Código de Ejemplo ESP32
```cpp
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

// UUIDs (usar los mismos de la app)
#define SERVICE_UUID        "4fafc201-1fb5-459e-8fcc-c5c9c331914b"
#define CHARACTERISTIC_UUID "beb5483e-36e1-4688-b7f5-ea07361b26a8"

BLECharacteristic *pCharacteristic;
bool deviceConnected = false;

// Leer magnetómetro y enviar por BLE
void sendMagneticReading(float value) {
  if (deviceConnected) {
    String valueStr = String(value, 2);
    pCharacteristic->setValue(valueStr.c_str());
    pCharacteristic->notify();
  }
}

void loop() {
  float magneticField = readMagnetometer(); // Tu función
  sendMagneticReading(magneticField);
  delay(100); // 10 lecturas por segundo
}
```

## 📚 Librerías Utilizadas

### Producción
- **react-native-ble-plx** (3.5.0) - Bluetooth Low Energy
- **zustand** (5.0.9) - Gestión de estado
- **expo-av** (16.0.8) - Audio y vibración
- **react-native-svg** (15.15.1) - Gráficos vectoriales
- **react-native-gifted-charts** (1.4.70) - Gráficos de líneas
- **date-fns** (4.1.0) - Manipulación de fechas
- **expo-sensors** (15.0.8) - Acceso a sensores

### Backend
- **FastAPI** - Framework web asíncrono
- **Motor** - Driver MongoDB async
- **Pydantic** - Validación de datos

## 🚀 Instalación y Uso

### 1. Requisitos Previos
- Node.js 20+
- Python 3.8+
- MongoDB
- Expo Go app en tu móvil
- ESP32 con código del magnetómetro

### 2. Iniciar Backend
```bash
cd backend
pip install -r requirements.txt
python server.py
```

### 3. Iniciar Frontend
```bash
cd frontend
yarn install
yarn start
```

### 4. Conectar la App
1. Escanea el código QR con Expo Go
2. Enciende tu ESP32
3. En la app, toca "Buscar Dispositivos"
4. Selecciona tu ESP32 de la lista
5. ¡Comienza a detectar metales!

## 🎨 Paleta de Colores

```typescript
primary: '#00D9FF'      // Cyan brillante
secondary: '#FF6B35'    // Naranja
background: '#0A0E27'   // Azul oscuro
surface: '#1A1F3A'      // Azul medio
success: '#00FF88'      // Verde
warning: '#FFB800'      // Amarillo
danger: '#FF4757'       // Rojo
```

## 📱 Navegación

La app utiliza **Tab Navigation** con 5 pantallas:

1. **🔍 Detector** - Pantalla principal de escaneo
2. **🗺️ Mapa 2D** - Visualización de mapa de calor
3. **🎲 Vista 3D** - Representación tridimensional
4. **📊 Historial** - Detecciones guardadas
5. **⚙️ Ajustes** - Configuración y calibración

## 🔐 Permisos Requeridos

### Android
- BLUETOOTH
- BLUETOOTH_ADMIN
- BLUETOOTH_CONNECT
- BLUETOOTH_SCAN
- ACCESS_FINE_LOCATION
- ACCESS_COARSE_LOCATION
- VIBRATE

### iOS
- NSBluetoothAlwaysUsageDescription
- NSBluetoothPeripheralUsageDescription

## 💾 Base de Datos

### Colecciones MongoDB

#### detections
```javascript
{
  timestamp: Date,
  magnetic_field: Number,  // μT
  x_position: Number,      // 0-100
  y_position: Number,      // 0-100
  depth_estimate: Number,  // cm
  metal_type: String,
  notes: String,
  saved: Boolean
}
```

#### settings
```javascript
{
  sensitivity: Number,        // 0-100
  alert_threshold: Number,    // μT
  sound_enabled: Boolean,
  vibration_enabled: Boolean,
  calibration_offset: Number  // μT
}
```

## 🎯 Flujo de Trabajo Típico

1. **Preparación**
   - Enciende el ESP32
   - Abre la app móvil
   - Ve a "Ajustes" y configura sensibilidad

2. **Conexión**
   - En pantalla "Detector"
   - Toca "Buscar Dispositivos"
   - Selecciona tu ESP32
   - Espera confirmación de conexión

3. **Calibración**
   - Coloca el detector lejos de metales
   - Toca botón "Calibrar"
   - El sistema ajusta el offset

4. **Escaneo**
   - Toca "Iniciar" en pantalla principal
   - Mueve el detector sobre el área
   - Observa lecturas en tiempo real
   - Gráfico muestra tendencias
   - Alertas cuando detecta metal

5. **Visualización**
   - Ve a "Mapa 2D" para ver mapa de calor
   - Ve a "Vista 3D" para análisis profundo
   - Rota y explora los datos

6. **Guardar**
   - Cuando encuentres algo interesante
   - Los datos se guardan automáticamente
   - Edita notas en "Historial"

## 🐛 Solución de Problemas

### No encuentra el ESP32
- Verifica que Bluetooth está activado
- Asegúrate que el ESP32 está encendido
- Verifica los permisos de ubicación (Android)
- El nombre debe contener "ESP32" o "Detector"

### No recibe datos
- Verifica los UUIDs en ambos códigos
- Comprueba que el ESP32 envía notificaciones
- Revisa el formato de datos (base64)

### Alertas no funcionan
- Ve a Ajustes → Alertas
- Activa sonido y vibración
- Ajusta el umbral de alerta
- Verifica permisos de vibración

## 📈 Próximas Mejoras

- [ ] Exportar datos a CSV/PDF
- [ ] Compartir detecciones
- [ ] Modo GPS para mapeo outdoor
- [ ] Múltiples perfiles de detector
- [ ] Detección de tipo de metal por firma
- [ ] Grabación de sesiones completas
- [ ] Modo AR para visualización in situ

## 📄 Licencia

Proyecto desarrollado para detección de metales con ESP32.

## 🙏 Créditos

- Interfaz inspirada en detectores profesionales OKM
- Visualización 3D con proyección isométrica
- Paleta de colores optimizada para visibilidad nocturna
