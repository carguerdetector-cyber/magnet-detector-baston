import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Vibration,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { LineChart } from 'react-native-gifted-charts';
import { useDetectorStore } from '../../store/detectorStore';
import BLEService from '../../services/bleService';
import Colors from '../../constants/Colors';

export default function DetectorScreen() {
  const {
    isConnected,
    isScanning,
    currentReading,
    readings,
    maxReading,
    detectionsCount,
    alertThreshold,
    soundEnabled,
    vibrationEnabled,
    setConnected,
    setScanning,
    addReading,
    clearReadings,
  } = useDetectorStore();

  const [alertSound, setAlertSound] = useState<Audio.Sound | null>(null);
  const [devices, setDevices] = useState<any[]>([]);

  useEffect(() => {
    // Cargar sonido de alerta
    loadAlertSound();
    
    return () => {
      if (alertSound) {
        alertSound.unloadAsync();
      }
    };
  }, []);

  useEffect(() => {
    // Verificar si se debe activar alerta
    if (isScanning && currentReading > alertThreshold) {
      triggerAlert();
    }
  }, [currentReading, isScanning, alertThreshold]);

  const loadAlertSound = async () => {
    try {
      // Configurar modo de audio
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });
      
      // Por ahora, sin archivo de sonido - se puede agregar después
      console.log('Sistema de audio configurado');
    } catch (error) {
      console.log('No se pudo configurar el audio');
    }
  };

  const triggerAlert = () => {
    if (soundEnabled && alertSound) {
      alertSound.replayAsync();
    }
    if (vibrationEnabled) {
      Vibration.vibrate([0, 100, 50, 100]);
    }
  };

  const handleScanDevices = async () => {
    setDevices([]);
    Alert.alert('Buscando dispositivos...', 'Asegúrate de que tu ESP32 esté encendido.');
    
    try {
      await BLEService.scanDevices((device) => {
        setDevices(prev => [...prev, device]);
      });
      
      if (devices.length === 0) {
        Alert.alert('No se encontraron dispositivos', 'Verifica que el Bluetooth esté activado y el ESP32 encendido.');
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo escanear dispositivos BLE');
    }
  };

  const handleConnect = async (deviceId: string, deviceName: string) => {
    try {
      await BLEService.connect(deviceId);
      setConnected(true, deviceId, deviceName);
      Alert.alert('¡Conectado!', `Conectado a ${deviceName}`);
      
      // Iniciar monitoreo de datos
      BLEService.startMonitoring((value) => {
        // Simular posición (en una app real, esto vendría del GPS o un sistema de tracking)
        const x = Math.random() * 100;
        const y = Math.random() * 100;
        addReading(value, x, y);
      });
    } catch (error) {
      Alert.alert('Error', 'No se pudo conectar al dispositivo');
    }
  };

  const handleDisconnect = async () => {
    try {
      await BLEService.disconnect();
      setConnected(false);
      setScanning(false);
      BLEService.stopMonitoring();
      Alert.alert('Desconectado', 'Dispositivo desconectado correctamente');
    } catch (error) {
      Alert.alert('Error', 'No se pudo desconectar');
    }
  };

  const handleStartStop = () => {
    if (!isConnected) {
      Alert.alert('No conectado', 'Primero debes conectar un dispositivo ESP32');
      return;
    }
    
    setScanning(!isScanning);
    
    if (!isScanning) {
      clearReadings();
    }
  };

  const handleCalibrate = async () => {
    if (!isConnected) {
      Alert.alert('No conectado', 'Primero debes conectar un dispositivo');
      return;
    }
    
    try {
      await BLEService.sendCommand('CALIBRATE');
      Alert.alert('¡Calibrado!', 'El sensor ha sido calibrado correctamente');
    } catch (error) {
      Alert.alert('Error', 'No se pudo calibrar el sensor');
    }
  };

  // Calcular intensidad en porcentaje
  const intensity = Math.min((currentReading / 200) * 100, 100);
  
  // Color basado en intensidad
  const getIntensityColor = () => {
    if (currentReading > alertThreshold) return Colors.danger;
    if (currentReading > alertThreshold * 0.7) return Colors.warning;
    return Colors.success;
  };

  // Preparar datos para gráfico
  const chartData = readings.map((value, index) => ({ value, index }));

  return (
    <ScrollView style={styles.container}>
      {/* Estado de conexión */}
      <View style={styles.statusCard}>
        <View style={styles.statusRow}>
          <Ionicons 
            name={isConnected ? 'bluetooth' : 'bluetooth-outline'} 
            size={24} 
            color={isConnected ? Colors.success : Colors.textSecondary} 
          />
          <Text style={styles.statusText}>
            {isConnected ? 'Conectado' : 'Desconectado'}
          </Text>
        </View>
        
        {!isConnected ? (
          <View>
            <TouchableOpacity 
              style={styles.button} 
              onPress={handleScanDevices}
            >
              <Ionicons name="search" size={20} color={Colors.text} />
              <Text style={styles.buttonText}>Buscar Dispositivos</Text>
            </TouchableOpacity>
            
            {devices.map((device) => (
              <TouchableOpacity
                key={device.id}
                style={styles.deviceItem}
                onPress={() => handleConnect(device.id, device.name)}
              >
                <Text style={styles.deviceName}>{device.name}</Text>
                <Text style={styles.deviceId}>{device.id}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <TouchableOpacity 
            style={[styles.button, styles.buttonDanger]} 
            onPress={handleDisconnect}
          >
            <Ionicons name="close-circle" size={20} color={Colors.text} />
            <Text style={styles.buttonText}>Desconectar</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Medidor principal */}
      <View style={styles.meterCard}>
        <Text style={styles.meterLabel}>Campo Magnético</Text>
        <Text style={[styles.meterValue, { color: getIntensityColor() }]}>
          {currentReading.toFixed(2)}
        </Text>
        <Text style={styles.meterUnit}>μT (microTesla)</Text>
        
        {/* Barra de intensidad */}
        <View style={styles.intensityBar}>
          <View 
            style={[
              styles.intensityFill, 
              { width: `${intensity}%`, backgroundColor: getIntensityColor() }
            ]} 
          />
        </View>
        
        <Text style={styles.intensityText}>{intensity.toFixed(0)}% de intensidad</Text>
      </View>

      {/* Controles */}
      <View style={styles.controlsCard}>
        <TouchableOpacity 
          style={[
            styles.bigButton, 
            isScanning && styles.bigButtonActive
          ]} 
          onPress={handleStartStop}
          disabled={!isConnected}
        >
          <Ionicons 
            name={isScanning ? 'stop-circle' : 'play-circle'} 
            size={48} 
            color={Colors.text} 
          />
          <Text style={styles.bigButtonText}>
            {isScanning ? 'Detener' : 'Iniciar'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.smallButton} 
          onPress={handleCalibrate}
          disabled={!isConnected}
        >
          <Ionicons name="git-compare" size={24} color={Colors.text} />
          <Text style={styles.smallButtonText}>Calibrar</Text>
        </TouchableOpacity>
      </View>

      {/* Gráfico en tiempo real */}
      {readings.length > 0 && (
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Lecturas en Tiempo Real</Text>
          <LineChart
            data={chartData}
            height={200}
            width={350}
            color={Colors.primary}
            thickness={2}
            hideDataPoints
            hideRules
            hideYAxisText
            xAxisColor={Colors.border}
            yAxisColor={Colors.border}
            backgroundColor={Colors.surface}
          />
        </View>
      )}

      {/* Estadísticas */}
      <View style={styles.statsCard}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Máximo</Text>
          <Text style={styles.statValue}>{maxReading.toFixed(2)} μT</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Detecciones</Text>
          <Text style={styles.statValue}>{detectionsCount}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  statusCard: {
    backgroundColor: Colors.surface,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusText: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  buttonDanger: {
    backgroundColor: Colors.danger,
  },
  buttonText: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  deviceItem: {
    backgroundColor: Colors.surfaceLight,
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  deviceName: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: 'bold',
  },
  deviceId: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  meterCard: {
    backgroundColor: Colors.surface,
    margin: 16,
    marginTop: 0,
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  meterLabel: {
    color: Colors.textSecondary,
    fontSize: 16,
    marginBottom: 8,
  },
  meterValue: {
    fontSize: 56,
    fontWeight: 'bold',
    marginVertical: 8,
  },
  meterUnit: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  intensityBar: {
    width: '100%',
    height: 12,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 6,
    marginTop: 16,
    overflow: 'hidden',
  },
  intensityFill: {
    height: '100%',
    borderRadius: 6,
  },
  intensityText: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 8,
  },
  controlsCard: {
    flexDirection: 'row',
    margin: 16,
    marginTop: 0,
    gap: 12,
  },
  bigButton: {
    flex: 2,
    backgroundColor: Colors.surface,
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
  },
  bigButtonActive: {
    borderColor: Colors.danger,
    backgroundColor: Colors.surfaceLight,
  },
  bigButtonText: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 8,
  },
  smallButton: {
    flex: 1,
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  smallButtonText: {
    color: Colors.text,
    fontSize: 14,
    marginTop: 4,
  },
  chartCard: {
    backgroundColor: Colors.surface,
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chartTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  statsCard: {
    flexDirection: 'row',
    margin: 16,
    marginTop: 0,
    gap: 12,
    marginBottom: 32,
  },
  statItem: {
    flex: 1,
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statLabel: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  statValue: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 4,
  },
});
