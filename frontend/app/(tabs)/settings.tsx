import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDetectorStore } from '../../store/detectorStore';
import ApiService from '../../services/apiService';
import Colors from '../../constants/Colors';

export default function SettingsScreen() {
  const {
    sensitivity,
    alertThreshold,
    soundEnabled,
    vibrationEnabled,
    calibrationOffset,
    updateSettings,
    reset,
  } = useDetectorStore();

  const [localSensitivity, setLocalSensitivity] = useState(sensitivity);
  const [localThreshold, setLocalThreshold] = useState(alertThreshold);
  const [localSound, setLocalSound] = useState(soundEnabled);
  const [localVibration, setLocalVibration] = useState(vibrationEnabled);
  const [localOffset, setLocalOffset] = useState(calibrationOffset);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const settings = await ApiService.getSettings();
      setLocalSensitivity(settings.sensitivity || 50);
      setLocalThreshold(settings.alert_threshold || 100);
      setLocalSound(settings.sound_enabled !== false);
      setLocalVibration(settings.vibration_enabled !== false);
      setLocalOffset(settings.calibration_offset || 0);
    } catch (error) {
      console.log('No se pudieron cargar ajustes, usando valores por defecto');
    }
  };

  const handleSave = async () => {
    try {
      await ApiService.updateSettings({
        sensitivity: localSensitivity,
        alert_threshold: localThreshold,
        sound_enabled: localSound,
        vibration_enabled: localVibration,
        calibration_offset: localOffset,
      });

      updateSettings({
        sensitivity: localSensitivity,
        alertThreshold: localThreshold,
        soundEnabled: localSound,
        vibrationEnabled: localVibration,
        calibrationOffset: localOffset,
      });

      Alert.alert('Éxito', 'Ajustes guardados correctamente');
    } catch (error) {
      Alert.alert('Error', 'No se pudieron guardar los ajustes');
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Resetear Aplicación',
      '¿Estás seguro? Esto eliminará todas las lecturas actuales y restablecerá los valores por defecto.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Resetear',
          style: 'destructive',
          onPress: () => {
            reset();
            setLocalSensitivity(50);
            setLocalThreshold(100);
            setLocalSound(true);
            setLocalVibration(true);
            setLocalOffset(0);
            Alert.alert('Éxito', 'Aplicación reseteada');
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Ajustes y Configuración</Text>
        <Text style={styles.subtitle}>Personaliza tu detector</Text>
      </View>

      {/* Sección: Detección */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Detección</Text>

        <View style={styles.settingCard}>
          <View style={styles.settingHeader}>
            <Ionicons name="options" size={24} color={Colors.primary} />
            <Text style={styles.settingLabel}>Sensibilidad</Text>
          </View>
          <Text style={styles.settingDescription}>
            Ajusta la sensibilidad del detector (0-100)
          </Text>
          <View style={styles.sliderContainer}>
            <TextInput
              style={styles.numberInput}
              value={localSensitivity.toString()}
              onChangeText={(text) => {
                const num = parseInt(text) || 0;
                setLocalSensitivity(Math.min(100, Math.max(0, num)));
              }}
              keyboardType="numeric"
              maxLength={3}
            />
            <View style={styles.sliderTrack}>
              <View
                style={[
                  styles.sliderFill,
                  { width: `${localSensitivity}%` },
                ]}
              />
            </View>
          </View>
        </View>

        <View style={styles.settingCard}>
          <View style={styles.settingHeader}>
            <Ionicons name="alert-circle" size={24} color={Colors.warning} />
            <Text style={styles.settingLabel}>Umbral de Alerta</Text>
          </View>
          <Text style={styles.settingDescription}>
            Intensidad mínima para activar alertas (μT)
          </Text>
          <TextInput
            style={styles.numberInput}
            value={localThreshold.toString()}
            onChangeText={(text) => {
              const num = parseFloat(text) || 0;
              setLocalThreshold(Math.max(0, num));
            }}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.settingCard}>
          <View style={styles.settingHeader}>
            <Ionicons name="git-compare" size={24} color={Colors.secondary} />
            <Text style={styles.settingLabel}>Offset de Calibración</Text>
          </View>
          <Text style={styles.settingDescription}>
            Compensación para ajustar las lecturas (μT)
          </Text>
          <TextInput
            style={styles.numberInput}
            value={localOffset.toString()}
            onChangeText={(text) => {
              const num = parseFloat(text) || 0;
              setLocalOffset(num);
            }}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Sección: Alertas */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Alertas</Text>

        <View style={styles.settingCard}>
          <View style={styles.settingRow}>
            <View style={styles.settingHeader}>
              <Ionicons
                name="musical-notes"
                size={24}
                color={localSound ? Colors.success : Colors.textSecondary}
              />
              <View>
                <Text style={styles.settingLabel}>Sonido</Text>
                <Text style={styles.settingDescription}>
                  Reproducir sonido al detectar
                </Text>
              </View>
            </View>
            <Switch
              value={localSound}
              onValueChange={setLocalSound}
              trackColor={{ false: Colors.border, true: Colors.success }}
              thumbColor={Colors.text}
            />
          </View>
        </View>

        <View style={styles.settingCard}>
          <View style={styles.settingRow}>
            <View style={styles.settingHeader}>
              <Ionicons
                name="phone-portrait"
                size={24}
                color={localVibration ? Colors.success : Colors.textSecondary}
              />
              <View>
                <Text style={styles.settingLabel}>Vibración</Text>
                <Text style={styles.settingDescription}>
                  Vibrar al detectar metales
                </Text>
              </View>
            </View>
            <Switch
              value={localVibration}
              onValueChange={setLocalVibration}
              trackColor={{ false: Colors.border, true: Colors.success }}
              thumbColor={Colors.text}
            />
          </View>
        </View>
      </View>

      {/* Sección: Conexión BLE */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Conexión Bluetooth</Text>
        
        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={24} color={Colors.primary} />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Configuración del ESP32</Text>
            <Text style={styles.infoText}>
              Asegúrate de que tu ESP32 esté:{"\n"}
              • Encendido y con batería{"\n"}
              • Dentro del rango de Bluetooth (10m){"\n"}
              • Con el firmware correcto instalado{"\n"}
              • Nombre del dispositivo: ESP32 o Detector
            </Text>
          </View>
        </View>
      </View>

      {/* Sección: Información */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Información</Text>
        
        <View style={styles.settingCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Versión de la App</Text>
            <Text style={styles.infoValue}>1.0.0</Text>
          </View>
        </View>
        
        <View style={styles.settingCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Desarrollado con</Text>
            <Text style={styles.infoValue}>React Native + Expo</Text>
          </View>
        </View>
      </View>

      {/* Botones de acción */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Ionicons name="checkmark-circle" size={24} color={Colors.text} />
          <Text style={styles.saveButtonText}>Guardar Ajustes</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
          <Ionicons name="refresh-circle" size={24} color={Colors.text} />
          <Text style={styles.resetButtonText}>Resetear Aplicación</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    padding: 16,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 14,
    marginTop: 4,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  settingCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  settingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingLabel: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '600',
  },
  settingDescription: {
    color: Colors.textSecondary,
    fontSize: 14,
    marginTop: 4,
  },
  sliderContainer: {
    marginTop: 12,
  },
  numberInput: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 8,
    padding: 12,
    color: Colors.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  sliderTrack: {
    height: 8,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 4,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: Colors.primary,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  infoText: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    color: Colors.textSecondary,
    fontSize: 16,
  },
  infoValue: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  actions: {
    padding: 16,
    paddingTop: 0,
    paddingBottom: 32,
    gap: 12,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  saveButtonText: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: 'bold',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.danger,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  resetButtonText: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: 'bold',
  },
});
