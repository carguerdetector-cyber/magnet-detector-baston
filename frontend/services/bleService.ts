import { BleManager, Device, Characteristic } from 'react-native-ble-plx';
import { Platform } from 'react-native';

class BLEService {
  private manager: BleManager;
  private device: Device | null = null;
  
  // UUIDs - DEBES CONFIGURAR ESTOS CON LOS DE TU ESP32
  private SERVICE_UUID = '4fafc201-1fb5-459e-8fcc-c5c9c331914b'; // UUID del servicio
  private CHARACTERISTIC_UUID = 'beb5483e-36e1-4688-b7f5-ea07361b26a8'; // UUID de característica
  
  constructor() {
    this.manager = new BleManager();
  }
  
  // Escanear dispositivos BLE
  async scanDevices(onDeviceFound: (device: Device) => void, timeout: number = 10000) {
    console.log('Iniciando escaneo BLE...');
    
    // Verificar permisos primero
    if (Platform.OS === 'android') {
      // En Android necesitamos permisos de ubicación para BLE
      console.log('Solicitando permisos BLE...');
    }
    
    return new Promise<void>((resolve, reject) => {
      const devices = new Map<string, Device>();
      
      this.manager.startDeviceScan(null, null, (error, device) => {
        if (error) {
          console.error('Error en escaneo:', error);
          reject(error);
          return;
        }
        
        if (device && device.name) {
          // Filtrar dispositivos relevantes (puedes ajustar el filtro)
          if (device.name.includes('ESP32') || device.name.includes('Detector')) {
            if (!devices.has(device.id)) {
              devices.set(device.id, device);
              onDeviceFound(device);
            }
          }
        }
      });
      
      // Detener escaneo después del timeout
      setTimeout(() => {
        this.manager.stopDeviceScan();
        console.log(`Escaneo completado. Encontrados ${devices.size} dispositivos`);
        resolve();
      }, timeout);
    });
  }
  
  // Conectar a un dispositivo
  async connect(deviceId: string): Promise<Device> {
    console.log('Conectando a dispositivo:', deviceId);
    
    try {
      const device = await this.manager.connectToDevice(deviceId);
      await device.discoverAllServicesAndCharacteristics();
      this.device = device;
      
      console.log('Conectado exitosamente');
      return device;
    } catch (error) {
      console.error('Error al conectar:', error);
      throw error;
    }
  }
  
  // Desconectar
  async disconnect() {
    if (this.device) {
      try {
        await this.manager.cancelDeviceConnection(this.device.id);
        console.log('Desconectado');
      } catch (error) {
        console.error('Error al desconectar:', error);
      }
      this.device = null;
    }
  }
  
  // Leer datos del magnetómetro
  async startMonitoring(onDataReceived: (value: number) => void) {
    if (!this.device) {
      throw new Error('No hay dispositivo conectado');
    }
    
    console.log('Iniciando monitoreo de datos...');
    
    try {
      // Suscribirse a notificaciones
      this.device.monitorCharacteristicForService(
        this.SERVICE_UUID,
        this.CHARACTERISTIC_UUID,
        (error, characteristic) => {
          if (error) {
            console.error('Error al leer característica:', error);
            return;
          }
          
          if (characteristic?.value) {
            // Decodificar el valor base64
            const decodedValue = this.decodeValue(characteristic.value);
            onDataReceived(decodedValue);
          }
        }
      );
    } catch (error) {
      console.error('Error al iniciar monitoreo:', error);
      throw error;
    }
  }
  
  // Enviar comando al ESP32
  async sendCommand(command: string) {
    if (!this.device) {
      throw new Error('No hay dispositivo conectado');
    }
    
    try {
      // Convertir comando a base64
      const base64Command = Buffer.from(command).toString('base64');
      
      await this.device.writeCharacteristicWithResponseForService(
        this.SERVICE_UUID,
        this.CHARACTERISTIC_UUID,
        base64Command
      );
      
      console.log('Comando enviado:', command);
    } catch (error) {
      console.error('Error al enviar comando:', error);
      throw error;
    }
  }
  
  // Decodificar valor del sensor
  private decodeValue(base64Value: string): number {
    try {
      // Decodificar base64 a string
      const decoded = Buffer.from(base64Value, 'base64').toString('utf-8');
      // Convertir a número (asumiendo que el ESP32 envía el valor como string)
      const value = parseFloat(decoded);
      return isNaN(value) ? 0 : value;
    } catch (error) {
      console.error('Error al decodificar valor:', error);
      return 0;
    }
  }
  
  // Detener monitoreo
  stopMonitoring() {
    // Las suscripciones se cancelan automáticamente al desconectar
    console.log('Monitoreo detenido');
  }
  
  // Verificar estado del bluetooth
  async checkBluetoothState(): Promise<string> {
    const state = await this.manager.state();
    return state;
  }
  
  // Destruir manager
  destroy() {
    this.manager.destroy();
  }
}

export default new BLEService();
