import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
  PanResponder,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Colors from '@/constants/colors';
import { usePlayer } from '@/context/PlayerContext';

export function MiniPlayer() {
  const {
    currentVideo,
    isPlaying,
    currentTime,
    duration,
    togglePlayPause,
    nextTrack,
    showMiniPlayer,
    setShowMiniPlayer,
    player,
  } = usePlayer();
  const insets = useSafeAreaInsets();

  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, gestureState) =>
        Math.abs(gestureState.dy) > 10,
      onPanResponderRelease: (_evt, gestureState) => {
        if (gestureState.dy > 40) {
          setShowMiniPlayer(false);
          player.pause();
        }
      },
    })
  ).current;

  if (!currentVideo || !showMiniPlayer) return null;

  const bottomInset = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <Animated.View
      style={[styles.container, { bottom: bottomInset + 8 }]}
      {...panResponder.panHandlers}
    >
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      <TouchableOpacity
        style={styles.inner}
        onPress={() => router.push('/player')}
        activeOpacity={0.9}
      >
        <View style={styles.thumbnail}>
          <MaterialCommunityIcons name="video" size={22} color={Colors.accent} />
        </View>

        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>
            {currentVideo.name}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {isPlaying ? 'Playing' : 'Paused'}
          </Text>
        </View>

        <TouchableOpacity onPress={togglePlayPause} style={styles.btn} hitSlop={10}>
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={24}
            color={Colors.text}
          />
        </TouchableOpacity>

        <TouchableOpacity onPress={nextTrack} style={styles.btn} hitSlop={10}>
          <Ionicons name="play-skip-forward" size={22} color={Colors.textSec} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setShowMiniPlayer(false)}
          style={styles.btn}
          hitSlop={10}
        >
          <Ionicons name="close" size={20} color={Colors.textDim} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 12,
    right: 12,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
    zIndex: 999,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  progressBar: {
    height: 2,
    backgroundColor: Colors.border,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  thumbnail: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: Colors.text,
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  subtitle: {
    color: Colors.textSec,
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
  },
  btn: {
    padding: 4,
  },
});
