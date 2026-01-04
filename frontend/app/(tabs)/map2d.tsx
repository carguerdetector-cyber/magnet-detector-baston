import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import Svg, { Circle, Rect, G } from 'react-native-svg';
import { useDetectorStore } from '../../store/detectorStore';
import Colors from '../../constants/Colors';

const { width } = Dimensions.get('window');
const MAP_SIZE = width - 32;

export default function Map2DScreen() {
  const { detections2D, isScanning, alertThreshold } = useDetectorStore();

  // Normalizar coordenadas al tamaño del mapa
  const normalizeCoord = (value: number, max: number = 100) => {
    return (value / max) * MAP_SIZE;
  };

  // Obtener color basado en intensidad
  const getColor = (value: number) => {
    if (value > alertThreshold) return Colors.danger;
    if (value > alertThreshold * 0.7) return Colors.warning;
    if (value > alertThreshold * 0.4) return Colors.primary;
    return Colors.success;
  };

  // Obtener radio basado en intensidad
  const getRadius = (value: number) => {
    const normalized = Math.min(value / 200, 1);
    return 4 + normalized * 16; // Radio entre 4 y 20
  };

  // Obtener opacidad basada en intensidad
  const getOpacity = (value: number) => {
    const normalized = Math.min(value / 200, 1);
    return 0.3 + normalized * 0.7; // Opacidad entre 0.3 y 1
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mapa de Calor 2D</Text>
        <Text style={styles.subtitle}>
          {isScanning ? 'Escaneando...' : 'Escaneo detenido'}
        </Text>
      </View>

      <View style={styles.mapContainer}>
        {detections2D.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              Inicia el escaneo para ver el mapa de calor
            </Text>
          </View>
        ) : (
          <Svg width={MAP_SIZE} height={MAP_SIZE} style={styles.map}>
            {/* Fondo de cuadrícula */}
            <G>
              {[0, 1, 2, 3, 4].map((i) => (
                <React.Fragment key={`grid-${i}`}>
                  <Rect
                    x={0}
                    y={(MAP_SIZE / 4) * i}
                    width={MAP_SIZE}
                    height={1}
                    fill={Colors.border}
                    opacity={0.3}
                  />
                  <Rect
                    x={(MAP_SIZE / 4) * i}
                    y={0}
                    width={1}
                    height={MAP_SIZE}
                    fill={Colors.border}
                    opacity={0.3}
                  />
                </React.Fragment>
              ))}
            </G>

            {/* Detecciones */}
            {detections2D.map((detection, index) => {
              const x = normalizeCoord(detection.x);
              const y = normalizeCoord(detection.y);
              const radius = getRadius(detection.value);
              const color = getColor(detection.value);
              const opacity = getOpacity(detection.value);

              return (
                <G key={`detection-${index}`}>
                  {/* Halo exterior */}
                  <Circle
                    cx={x}
                    cy={y}
                    r={radius * 2}
                    fill={color}
                    opacity={opacity * 0.2}
                  />
                  {/* Círculo principal */}
                  <Circle
                    cx={x}
                    cy={y}
                    r={radius}
                    fill={color}
                    opacity={opacity}
                  />
                </G>
              );
            })}
          </Svg>
        )}
      </View>

      {/* Leyenda */}
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>Intensidad</Text>
        <View style={styles.legendItems}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: Colors.success }]} />
            <Text style={styles.legendText}>Baja</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: Colors.primary }]} />
            <Text style={styles.legendText}>Media</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: Colors.warning }]} />
            <Text style={styles.legendText}>Alta</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: Colors.danger }]} />
            <Text style={styles.legendText}>Muy Alta</Text>
          </View>
        </View>
      </View>

      {/* Estadísticas */}
      <View style={styles.stats}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Puntos Mapeados</Text>
          <Text style={styles.statValue}>{detections2D.length}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Área Cubierta</Text>
          <Text style={styles.statValue}>
            {((detections2D.length / 500) * 100).toFixed(1)}%
          </Text>
        </View>
      </View>

      <View style={styles.info}>
        <Text style={styles.infoText}>
          💡 Consejo: Mueve el detector lentamente sobre el área para crear un
          mapa más detallado
        </Text>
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
  mapContainer: {
    margin: 16,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  map: {
    backgroundColor: Colors.surfaceLight,
  },
  emptyState: {
    height: MAP_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 16,
    textAlign: 'center',
  },
  legend: {
    margin: 16,
    marginTop: 0,
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  legendTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  legendItems: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legendItem: {
    alignItems: 'center',
  },
  legendColor: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginBottom: 4,
  },
  legendText: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  stats: {
    flexDirection: 'row',
    margin: 16,
    marginTop: 0,
    gap: 12,
  },
  statCard: {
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
  info: {
    margin: 16,
    marginTop: 0,
    marginBottom: 32,
    backgroundColor: Colors.surfaceLight,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  infoText: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
});
