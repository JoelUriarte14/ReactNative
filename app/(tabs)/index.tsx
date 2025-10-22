import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Dimensions,
  View,
  Text,
  StatusBar,
  TouchableOpacity,
  Modal,
  Button,
  SafeAreaView
} from 'react-native';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';

// --- Configuración del Juego ---
const { width: windowWidth } = Dimensions.get('window');
const GAME_DURATION = 30; // 30 segundos por partida
const MOLE_ICON = '🐰'; // Usaremos un conejo para variar
const HOLE_ICON = '🕳️';

type GameState = 'instructions' | 'playing' | 'gameOver';

export default function HomeScreen() {
  // --- Estados del Juego ---
  const [gameState, setGameState] = useState<GameState>('instructions');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [activeMole, setActiveMole] = useState<number | null>(null);

  // --- Refs para los Timers ---
  const gameTimer = useRef<NodeJS.Timeout>();
  const moleTimer = useRef<NodeJS.Timeout>();

  // --- Lógica del Juego ---

  const startGame = useCallback(() => {
    setScore(0);
    setTimeLeft(GAME_DURATION);
    setActiveMole(null);
    setGameState('playing');
  }, []);

  const handleGameOver = useCallback(() => {
    setGameState('gameOver');
    if (gameTimer.current) clearInterval(gameTimer.current);
    if (moleTimer.current) clearInterval(moleTimer.current);
  }, []);

  const showMole = useCallback(() => {
    const newMoleIndex = Math.floor(Math.random() * 9);
    setActiveMole(newMoleIndex);

    // La dificultad aumenta: el topo se esconde más rápido si el puntaje es alto
    const moleVisibilityTime = score >= 20 ? 500 : (score >= 10 ? 700 : 1000);
    
    moleTimer.current = setTimeout(() => {
      // Solo esconde el topo si sigue siendo el mismo (evita bugs)
      setActiveMole(prev => (prev === newMoleIndex ? null : prev));
    }, moleVisibilityTime);
  }, [score]);

  const handleMoleHit = useCallback((index: number) => {
    if (index === activeMole) {
      setScore(s => s + 1);
      setActiveMole(null); // Desaparece inmediatamente al ser golpeado
      if (moleTimer.current) clearTimeout(moleTimer.current); // Cancela el timer de desaparición
    }
  }, [activeMole]);

  // --- Hooks de Efecto para controlar los timers del juego ---

  // Timer principal del juego (cuenta regresiva)
  useEffect(() => {
    if (gameState === 'playing') {
      gameTimer.current = setInterval(() => {
        setTimeLeft(t => {
          if (t > 1) {
            return t - 1;
          } else {
            handleGameOver();
            return 0;
          }
        });
      }, 1000);
    }
    return () => {
      if (gameTimer.current) clearInterval(gameTimer.current);
    };
  }, [gameState, handleGameOver]);

  // Lógica para hacer aparecer y desaparecer topos
  useEffect(() => {
    // Si estamos jugando y no hay ningún topo activo, haz que aparezca uno nuevo.
    if (gameState === 'playing' && activeMole === null) {
      // El tiempo entre apariciones también disminuye con el puntaje
      const delay = score >= 20 ? 150 : (score >= 10 ? 250 : 350);
      const newMoleTimeout = setTimeout(showMole, delay);
      return () => clearTimeout(newMoleTimeout);
    }
  }, [gameState, activeMole, showMole, score]);


  return (
    <SafeAreaView style={styles.container}>
      <StatusBar hidden />

      {/* Panel de Puntuación y Tiempo */}
      <View style={styles.header}>
        <View style={styles.infoBox}>
          <Text style={styles.infoLabel}>Puntaje</Text>
          <Text style={styles.infoValue}>{score}</Text>
        </View>
        <View style={styles.infoBox}>
          <Text style={styles.infoLabel}>Tiempo</Text>
          <Text style={styles.infoValue}>{timeLeft}</Text>
        </View>
      </View>

      {/* El Terreno de Juego */}
      <View style={styles.gameBoard}>
        {[...Array(9)].map((_, index) => (
          <TouchableOpacity 
            key={index} 
            style={styles.holeContainer} 
            onPress={() => handleMoleHit(index)}
            activeOpacity={0.6}
          >
            <View style={styles.holeBackground}>
              <Text style={styles.moleText}>
                {activeMole === index ? MOLE_ICON : ''}
              </Text>
              <Text style={styles.holeText}>{HOLE_ICON}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      <Modal visible={gameState === 'instructions'} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ThemedText type="title">🐰 Topo Veloz 🔨</ThemedText>
            <ThemedText style={styles.modalText}>¡Golpea al conejo antes de que se esconda!</ThemedText>
            <ThemedText style={styles.modalText}>Tienes {GAME_DURATION} segundos para hacer el mayor puntaje posible.</ThemedText>
            <Button title="¡Empezar a Golpear!" onPress={startGame} />
          </View>
        </View>
      </Modal>

      <Modal visible={gameState === 'gameOver'} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ThemedText type="title">¡Se acabó el tiempo! ⏰</ThemedText>
            <ThemedText style={styles.finalScoreText}>Puntaje Final: {score}</ThemedText>
            <Button title="Jugar de Nuevo" onPress={startGame} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#82ccdd', // Cielo
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    backgroundColor: '#6ab04c', // Pasto
    borderBottomWidth: 10,
    borderColor: '#4d8235',
  },
  infoBox: {
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 18,
    color: '#fff',
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 32,
    color: '#fff',
    fontWeight: 'bold',
  },
  gameBoard: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#b3825f', // Tierra
    padding: 10,
  },
  holeContainer: {
    width: '33%',
    height: '33%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  holeBackground: {
    width: 90,
    height: 90,
    justifyContent: 'center',
    alignItems: 'center',
  },
  holeText: {
    fontSize: 70,
    position: 'absolute',
  },
  moleText: {
    fontSize: 60,
    zIndex: 1, // El topo aparece por encima del agujero
    transform: [{ translateY: -15 }], // Ajuste para que parezca que sale
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    backgroundColor: '#f7f1e3',
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    gap: 15,
    borderWidth: 5,
    borderColor: '#7d5a4f',
  },
  modalText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#3d3d3d',
  },
  finalScoreText: {
    fontSize: 22,
    fontWeight: 'bold',
    marginVertical: 10,
    color: '#3d3d3d',
  },
});

