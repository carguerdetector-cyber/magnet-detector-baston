// ============================================
// CÓDIGO ESP32 PARA MAGNETÓMETRO
// Detector de Metales BLE
// ============================================

#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

// ============================================
// CONFIGURACIÓN DE UUIDs
// IMPORTANTE: Estos UUIDs deben coincidir con los de la app móvil
// ============================================
#define SERVICE_UUID        "4fafc201-1fb5-459e-8fcc-c5c9c331914b"
#define CHARACTERISTIC_UUID "beb5483e-36e1-4688-b7f5-ea07361b26a8"

// ============================================
// NOMBRE DEL DISPOSITIVO BLE
// La app busca dispositivos con "ESP32" o "Detector" en el nombre
// ============================================
#define DEVICE_NAME "Detector-ESP32"

// ============================================
// VARIABLES GLOBALES
// ============================================
BLEServer *pServer = NULL;
BLECharacteristic *pCharacteristic = NULL;
bool deviceConnected = false;
bool oldDeviceConnected = false;

// Variables de configuración
float sensitivityFactor = 1.0;  // Factor de sensibilidad (0-2)
float calibrationOffset = 0.0;   // Offset de calibración
bool isScanning = true;          // Estado de escaneo

// ============================================
// CALLBACKS BLE
// ============================================
class MyServerCallbacks: public BLEServerCallbacks {
    void onConnect(BLEServer* pServer) {
      deviceConnected = true;
      Serial.println("Cliente conectado");
    };

    void onDisconnect(BLEServer* pServer) {
      deviceConnected = false;
      Serial.println("Cliente desconectado");
    }
};

// Callback para recibir comandos de la app
class MyCallbacks: public BLECharacteristicCallbacks {
    void onWrite(BLECharacteristic *pCharacteristic) {
      std::string value = pCharacteristic->getValue();

      if (value.length() > 0) {
        Serial.print("Comando recibido: ");
        String command = "";
        for (int i = 0; i < value.length(); i++) {
          command += value[i];
        }
        Serial.println(command);
        
        // Procesar comandos
        if (command == "CALIBRATE") {
          handleCalibrate();
        }
        else if (command == "START") {
          isScanning = true;
          Serial.println("Escaneo iniciado");
        }
        else if (command == "STOP") {
          isScanning = false;
          Serial.println("Escaneo detenido");
        }
        else if (command.startsWith("SENSITIVITY:")) {
          int sensitivity = command.substring(12).toInt();
          sensitivityFactor = sensitivity / 50.0; // Convertir 0-100 a 0-2
          Serial.print("Sensibilidad ajustada a: ");
          Serial.println(sensitivityFactor);
        }
      }
    }
};

// ============================================
// FUNCIONES DE MAGNETÓMETRO
// IMPORTANTE: Reemplaza estas funciones con tu código real del magnetómetro
// ============================================

// Inicializar magnetómetro (ejemplo)
void initMagnetometer() {
  // TODO: Inicializa tu magnetómetro aquí
  // Ejemplo para diferentes sensores:
  // - HMC5883L
  // - QMC5883L
  // - LSM303
  // - Etc.
  
  Serial.println("Inicializando magnetómetro...");
  // Wire.begin();
  // Tu código de inicialización aquí
  Serial.println("Magnetómetro inicializado");
}

// Leer magnetómetro (ejemplo)
float readMagnetometer() {
  // TODO: Reemplaza con tu código real de lectura del magnetómetro
  // Esta función debe devolver el valor en microTesla (μT)
  
  // EJEMPLO DE SIMULACIÓN (BORRAR EN PRODUCCIÓN):
  // Simula lecturas aleatorias para pruebas
  float baseValue = 50.0;  // Valor base del campo magnético terrestre
  float noise = (random(-100, 100) / 100.0) * 5.0;  // Ruido aleatorio
  float reading = baseValue + noise;
  
  // Aplicar sensibilidad y calibración
  reading = (reading * sensitivityFactor) - calibrationOffset;
  
  return reading;
  
  // EJEMPLO REAL PARA HMC5883L:
  // Wire.beginTransmission(0x1E); // Dirección I2C del HMC5883L
  // Wire.write(0x03);
  // Wire.endTransmission();
  // Wire.requestFrom(0x1E, 6);
  // int16_t x = (Wire.read() << 8) | Wire.read();
  // int16_t y = (Wire.read() << 8) | Wire.read();
  // int16_t z = (Wire.read() << 8) | Wire.read();
  // float magnitude = sqrt(x*x + y*y + z*z);
  // return magnitude * 0.092; // Convertir a μT
}

// Calibrar magnetómetro
void handleCalibrate() {
  Serial.println("Iniciando calibración...");
  
  // Tomar múltiples lecturas para calcular el offset
  float sum = 0;
  int samples = 50;
  
  for(int i = 0; i < samples; i++) {
    sum += readMagnetometer();
    delay(20);
  }
  
  calibrationOffset = sum / samples;
  Serial.print("Calibración completada. Offset: ");
  Serial.println(calibrationOffset);
}

// ============================================
// ENVIAR DATOS POR BLE
// ============================================
void sendMagneticReading(float value) {
  if (deviceConnected && isScanning) {
    // Convertir el valor float a string
    char buffer[20];
    dtostrf(value, 6, 2, buffer); // 6 caracteres totales, 2 decimales
    
    // Enviar el valor como string
    pCharacteristic->setValue(buffer);
    pCharacteristic->notify();
    
    // Debug en Serial
    Serial.print("Enviado: ");
    Serial.print(buffer);
    Serial.println(" μT");
  }
}

// ============================================
// SETUP
// ============================================
void setup() {
  Serial.begin(115200);
  Serial.println("Iniciando Detector de Metales ESP32...");

  // Inicializar magnetómetro
  initMagnetometer();
  
  // Crear dispositivo BLE
  BLEDevice::init(DEVICE_NAME);

  // Crear servidor BLE
  pServer = BLEDevice::createServer();
  pServer->setCallbacks(new MyServerCallbacks());

  // Crear servicio BLE
  BLEService *pService = pServer->createService(SERVICE_UUID);

  // Crear característica BLE
  pCharacteristic = pService->createCharacteristic(
                      CHARACTERISTIC_UUID,
                      BLECharacteristic::PROPERTY_READ   |
                      BLECharacteristic::PROPERTY_WRITE  |
                      BLECharacteristic::PROPERTY_NOTIFY |
                      BLECharacteristic::PROPERTY_INDICATE
                    );

  // Crear descriptor
  pCharacteristic->addDescriptor(new BLE2902());
  pCharacteristic->setCallbacks(new MyCallbacks());

  // Iniciar servicio
  pService->start();

  // Iniciar advertising
  BLEAdvertising *pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->addServiceUUID(SERVICE_UUID);
  pAdvertising->setScanResponse(false);
  pAdvertising->setMinPreferred(0x0);
  BLEDevice::startAdvertising();
  
  Serial.println("Dispositivo BLE listo. Esperando conexión...");
  Serial.print("Nombre: ");
  Serial.println(DEVICE_NAME);
}

// ============================================
// LOOP
// ============================================
void loop() {
  // Manejar reconexión
  if (!deviceConnected && oldDeviceConnected) {
    delay(500); // Dar tiempo al stack BLE
    pServer->startAdvertising();
    Serial.println("Reiniciando advertising...");
    oldDeviceConnected = deviceConnected;
  }
  
  // Manejar nueva conexión
  if (deviceConnected && !oldDeviceConnected) {
    oldDeviceConnected = deviceConnected;
  }

  // Leer y enviar datos del magnetómetro
  if (deviceConnected && isScanning) {
    float magneticField = readMagnetometer();
    sendMagneticReading(magneticField);
    
    // Frecuencia de envío: 10 Hz (100ms)
    // Puedes ajustar este delay según tus necesidades
    delay(100);
  } else {
    // Si no está conectado o no está escaneando, esperar más tiempo
    delay(500);
  }
}

// ============================================
// NOTAS DE IMPLEMENTACIÓN
// ============================================

/*
 * INTEGRACIÓN CON MAGNETÓMETROS POPULARES:
 * 
 * 1. HMC5883L:
 *    - Librería: Adafruit_HMC5883_U
 *    - Conexión: I2C (SDA/SCL)
 *    - Rango: ±8 Gauss
 * 
 * 2. QMC5883L:
 *    - Librería: QMC5883LCompass
 *    - Conexión: I2C (SDA/SCL)
 *    - Rango: ±8 Gauss
 * 
 * 3. LSM303:
 *    - Librería: Adafruit_LSM303
 *    - Conexión: I2C (SDA/SCL)
 *    - Incluye acelerómetro
 * 
 * 4. MLX90393:
 *    - Librería: Adafruit_MLX90393
 *    - Conexión: I2C o SPI
 *    - Alta precisión
 * 
 * CONVERSIONES ÚTILES:
 * - 1 Gauss = 100 microTesla (μT)
 * - Campo magnético terrestre: ~25-65 μT
 * - Detección de metal: incremento >50 μT
 * 
 * OPTIMIZACIONES:
 * - Usar filtro promedio móvil para suavizar lecturas
 * - Implementar detección de picos para alarmas
 * - Ajustar frecuencia de muestreo según necesidad
 * - Usar modo de bajo consumo cuando no esté conectado
 */
