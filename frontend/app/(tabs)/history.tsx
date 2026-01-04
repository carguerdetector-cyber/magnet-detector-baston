import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  TextInput,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import ApiService from '../../services/apiService';
import Colors from '../../constants/Colors';

interface Detection {
  id: string;
  timestamp: string;
  magnetic_field: number;
  x_position: number;
  y_position: number;
  depth_estimate?: number;
  metal_type?: string;
  notes?: string;
  saved: boolean;
}

export default function HistoryScreen() {
  const [detections, setDetections] = useState<Detection[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedDetection, setSelectedDetection] = useState<Detection | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editNotes, setEditNotes] = useState('');
  const [editMetalType, setEditMetalType] = useState('');

  useEffect(() => {
    loadDetections();
  }, []);

  const loadDetections = async () => {
    setLoading(true);
    try {
      const data = await ApiService.getDetections(true);
      setDetections(data);
    } catch (error) {
      Alert.alert('Error', 'No se pudieron cargar las detecciones');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert(
      'Eliminar detección',
      '¿Estás seguro de que quieres eliminar esta detección?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await ApiService.deleteDetection(id);
              setDetections(detections.filter(d => d.id !== id));
              Alert.alert('Éxito', 'Detección eliminada');
            } catch (error) {
              Alert.alert('Error', 'No se pudo eliminar la detección');
            }
          },
        },
      ]
    );
  };

  const handleEdit = (detection: Detection) => {
    setSelectedDetection(detection);
    setEditNotes(detection.notes || '');
    setEditMetalType(detection.metal_type || '');
    setModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedDetection) return;

    try {
      await ApiService.updateDetection(selectedDetection.id, {
        notes: editNotes,
        metal_type: editMetalType,
      });

      setDetections(
        detections.map(d =>
          d.id === selectedDetection.id
            ? { ...d, notes: editNotes, metal_type: editMetalType }
            : d
        )
      );

      setModalVisible(false);
      Alert.alert('Éxito', 'Detección actualizada');
    } catch (error) {
      Alert.alert('Error', 'No se pudo actualizar la detección');
    }
  };

  const getIntensityColor = (value: number) => {
    if (value > 100) return Colors.danger;
    if (value > 70) return Colors.warning;
    if (value > 40) return Colors.primary;
    return Colors.success;
  };

  const renderDetection = ({ item }: { item: Detection }) => {
    const date = new Date(item.timestamp);
    const formattedDate = format(date, "d 'de' MMMM, yyyy", { locale: es });
    const formattedTime = format(date, 'HH:mm:ss');

    return (
      <View style={styles.detectionCard}>
        <View style={styles.detectionHeader}>
          <View style={styles.detectionInfo}>
            <View
              style={[
                styles.intensityBadge,
                { backgroundColor: getIntensityColor(item.magnetic_field) },
              ]}
            >
              <Text style={styles.intensityText}>{item.magnetic_field.toFixed(1)} μT</Text>
            </View>
            <View style={styles.detectionDates}>
              <Text style={styles.detectionDate}>{formattedDate}</Text>
              <Text style={styles.detectionTime}>{formattedTime}</Text>
            </View>
          </View>
          <View style={styles.detectionActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleEdit(item)}
            >
              <Ionicons name="create-outline" size={24} color={Colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleDelete(item.id)}
            >
              <Ionicons name="trash-outline" size={24} color={Colors.danger} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.detectionDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="location" size={16} color={Colors.textSecondary} />
            <Text style={styles.detailText}>
              Posición: ({item.x_position.toFixed(1)}, {item.y_position.toFixed(1)})
            </Text>
          </View>

          {item.depth_estimate && (
            <View style={styles.detailRow}>
              <Ionicons name="arrow-down" size={16} color={Colors.textSecondary} />
              <Text style={styles.detailText}>
                Profundidad est.: {item.depth_estimate.toFixed(1)} cm
              </Text>
            </View>
          )}

          {item.metal_type && (
            <View style={styles.detailRow}>
              <Ionicons name="medal" size={16} color={Colors.textSecondary} />
              <Text style={styles.detailText}>Tipo: {item.metal_type}</Text>
            </View>
          )}

          {item.notes && (
            <View style={[styles.detailRow, styles.notesRow]}>
              <Ionicons name="document-text" size={16} color={Colors.textSecondary} />
              <Text style={styles.notesText}>{item.notes}</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Historial de Detecciones</Text>
        <Text style={styles.subtitle}>{detections.length} detecciones guardadas</Text>
      </View>

      {detections.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="archive-outline" size={64} color={Colors.textSecondary} />
          <Text style={styles.emptyText}>No hay detecciones guardadas</Text>
          <Text style={styles.emptySubtext}>
            Las detecciones aparecerán aquí cuando las guardes desde la pantalla principal
          </Text>
        </View>
      ) : (
        <FlatList
          data={detections}
          renderItem={renderDetection}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadDetections}
              tintColor={Colors.primary}
            />
          }
        />
      )}

      {/* Modal de edición */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Editar Detección</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={28} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Tipo de Metal</Text>
            <TextInput
              style={styles.input}
              value={editMetalType}
              onChangeText={setEditMetalType}
              placeholder="Ej: Hierro, Oro, Plata..."
              placeholderTextColor={Colors.textSecondary}
            />

            <Text style={styles.inputLabel}>Notas</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={editNotes}
              onChangeText={setEditNotes}
              placeholder="Agrega tus notas aquí..."
              placeholderTextColor={Colors.textSecondary}
              multiline
              numberOfLines={4}
            />

            <TouchableOpacity style={styles.saveButton} onPress={handleSaveEdit}>
              <Ionicons name="checkmark-circle" size={24} color={Colors.text} />
              <Text style={styles.saveButtonText}>Guardar Cambios</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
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
  listContent: {
    padding: 16,
  },
  detectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  detectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detectionInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  intensityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 12,
  },
  intensityText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: 'bold',
  },
  detectionDates: {},
  detectionDate: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  detectionTime: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  detectionActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surfaceLight,
    borderRadius: 8,
  },
  detectionDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  notesRow: {
    alignItems: 'flex-start',
    marginTop: 4,
  },
  notesText: {
    color: Colors.text,
    fontSize: 14,
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
  },
  emptySubtext: {
    color: Colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    minHeight: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: 'bold',
  },
  inputLabel: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 8,
    padding: 12,
    color: Colors.text,
    fontSize: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  saveButtonText: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: 'bold',
  },
});
