import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Svg, { Circle, Line, G, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useDetectorStore } from '../../store/detectorStore';
import Colors from '../../constants/Colors';

const { width } = Dimensions.get('window');
const CANVAS_SIZE = width - 32;

export default function View3DScreen() {
  const { detections3D, isScanning, alertThreshold } = useDetectorStore();
  const [rotationY, setRotationY] = useState(30);
  const [rotationX, setRotationX] = useState(30);
  const [zoom, setZoom] = useState(1);

  // Proyección 3D a 2D (isometric projection)
  const project3D = (x: number, y: number, z: number) => {
    // Normalizar coordenadas (0-100 -> -50 a 50)
    const nx = x - 50;
    const ny = y - 50;
    const nz = z - 50;

    // Rotación Y
    const cosY = Math.cos((rotationY * Math.PI) / 180);
    const sinY = Math.sin((rotationY * Math.PI) / 180);
    const x1 = nx * cosY + nz * sinY;
    const z1 = -nx * sinY + nz * cosY;

    // Rotación X
    const cosX = Math.cos((rotationX * Math.PI) / 180);
    const sinX = Math.sin((rotationX * Math.PI) / 180);
    const y1 = ny * cosX - z1 * sinX;
    const z2 = ny * sinX + z1 * cosX;

    // Proyección isometric
    const scale = zoom * 3;
    const screenX = CANVAS_SIZE / 2 + x1 * scale;
    const screenY = CANVAS_SIZE / 2 - y1 * scale + z2 * scale * 0.5;

    return { x: screenX, y: screenY, z: z2 };
  };

  // Obtener color basado en intensidad
  const getColor = (value: number) => {
    if (value > alertThreshold) return Colors.danger;
    if (value > alertThreshold * 0.7) return Colors.warning;
    if (value > alertThreshold * 0.4) return Colors.primary;
    return Colors.success;
  };

  // Obtener tamaño basado en intensidad
  const getSize = (value: number) => {
    const normalized = Math.min(value / 200, 1);
    return 3 + normalized * 12;
  };

  // Ordenar detecciones por profundidad (z) para correcto rendering
  const sortedDetections = [...detections3D].sort((a, b) => {
    const aProj = project3D(a.x, a.y, a.z);
    const bProj = project3D(b.x, b.y, b.z);
    return aProj.z - bProj.z;
  });

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Visualización 3D</Text>
        <Text style={styles.subtitle}>
          {isScanning ? 'Escaneando...' : 'Escaneo detenido'}
        </Text>
      </View>

      <View style={styles.canvasContainer}>
        {detections3D.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="cube-outline" size={64} color={Colors.textSecondary} />
            <Text style={styles.emptyText}>
              Inicia el escaneo para ver la visualización 3D
            </Text>
          </View>
        ) : (
          <Svg width={CANVAS_SIZE} height={CANVAS_SIZE} style={styles.canvas}>
            {/* Ejes de referencia */}
            <G>
              {/* Eje X */}
              <Line
                x1={project3D(0, 50, 50).x}
                y1={project3D(0, 50, 50).y}
                x2={project3D(100, 50, 50).x}
                y2={project3D(100, 50, 50).y}
                stroke={Colors.border}
                strokeWidth="1"
                opacity={0.3}
              />
              {/* Eje Y */}
              <Line
                x1={project3D(50, 0, 50).x}
                y1={project3D(50, 0, 50).y}
                x2={project3D(50, 100, 50).x}
                y2={project3D(50, 100, 50).y}
                stroke={Colors.border}
                strokeWidth="1"
                opacity={0.3}
              />
              {/* Eje Z */}
              <Line
                x1={project3D(50, 50, 0).x}
                y1={project3D(50, 50, 0).y}
                x2={project3D(50, 50, 100).x}
                y2={project3D(50, 50, 100).y}
                stroke={Colors.border}
                strokeWidth="1"
                opacity={0.3}
              />
            </G>

            {/* Cubo de referencia */}
            <G opacity={0.2}>
              {[
                [[0, 0, 0], [100, 0, 0]],
                [[0, 0, 0], [0, 100, 0]],
                [[0, 0, 0], [0, 0, 100]],
                [[100, 100, 100], [0, 100, 100]],
                [[100, 100, 100], [100, 0, 100]],
                [[100, 100, 100], [100, 100, 0]],
              ].map((line, i) => {
                const start = project3D(line[0][0], line[0][1], line[0][2]);
                const end = project3D(line[1][0], line[1][1], line[1][2]);
                return (
                  <Line
                    key={`cube-${i}`}
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    stroke={Colors.border}
                    strokeWidth="1"
                  />
                );
              })}
            </G>

            {/* Detecciones */}
            {sortedDetections.map((detection, index) => {
              const pos = project3D(detection.x, detection.y, detection.z);
              const size = getSize(detection.value);
              const color = getColor(detection.value);

              return (
                <G key={`detection-3d-${index}`}>
                  {/* Sombra/proyección en el suelo */}
                  <Circle
                    cx={project3D(detection.x, detection.y, 0).x}
                    cy={project3D(detection.x, detection.y, 0).y}
                    r={size * 0.5}
                    fill={Colors.border}
                    opacity={0.2}
                  />
                  {/* Línea al suelo */}
                  <Line
                    x1={pos.x}
                    y1={pos.y}
                    x2={project3D(detection.x, detection.y, 0).x}
                    y2={project3D(detection.x, detection.y, 0).y}
                    stroke={color}
                    strokeWidth="0.5"
                    opacity={0.3}
                    strokeDasharray="2,2"
                  />
                  {/* Punto 3D */}
                  <Circle
                    cx={pos.x}
                    cy={pos.y}
                    r={size}
                    fill={color}
                    opacity={0.8}
                  />
                </G>
              );
            })}
          </Svg>
        )}
      </View>

      {/* Controles de visualización */}
      <View style={styles.controls}>
        <View style={styles.controlRow}>
          <Text style={styles.controlLabel}>Rotación Y</Text>
          <View style={styles.controlButtons}>
            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => setRotationY(rotationY - 15)}
            >
              <Ionicons name="remove" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.controlValue}>{rotationY}°</Text>
            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => setRotationY(rotationY + 15)}
            >
              <Ionicons name="add" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.controlRow}>
          <Text style={styles.controlLabel}>Rotación X</Text>
          <View style={styles.controlButtons}>
            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => setRotationX(rotationX - 15)}
            >
              <Ionicons name="remove" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.controlValue}>{rotationX}°</Text>
            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => setRotationX(rotationX + 15)}
            >
              <Ionicons name="add" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.controlRow}>
          <Text style={styles.controlLabel}>Zoom</Text>
          <View style={styles.controlButtons}>
            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => setZoom(Math.max(0.5, zoom - 0.2))}
            >
              <Ionicons name="remove" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.controlValue}>{zoom.toFixed(1)}x</Text>
            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => setZoom(Math.min(2, zoom + 0.2))}
            >
              <Ionicons name="add" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={styles.resetButton}
          onPress={() => {
            setRotationY(30);
            setRotationX(30);
            setZoom(1);
          }}
        >
          <Ionicons name="refresh" size={20} color={Colors.text} />
          <Text style={styles.resetButtonText}>Resetear Vista</Text>
        </TouchableOpacity>
      </View>

      {/* Información */}
      <View style={styles.info}>
        <Text style={styles.infoTitle}>Interpretación 3D</Text>
        <Text style={styles.infoText}>
          • Los puntos representan detecciones magnéticas{"\n"}
          • La altura indica la profundidad estimada{"\n"}
          • El color indica la intensidad del campo{"\n"}
          • Las líneas punteadas conectan con el suelo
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
  canvasContainer: {
    margin: 16,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  canvas: {
    backgroundColor: Colors.surfaceLight,
  },
  emptyState: {
    height: CANVAS_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
  },
  controls: {
    margin: 16,
    marginTop: 0,
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  controlLabel: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  controlButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  controlButton: {
    width: 40,
    height: 40,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlValue: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    minWidth: 60,
    textAlign: 'center',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    gap: 8,
  },
  resetButtonText: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: 'bold',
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
  infoTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  infoText: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
});
