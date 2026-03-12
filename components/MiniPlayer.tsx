import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  PanResponder,
  Platform,
  Animated,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { BlurView } from 'expo-blur';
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
  const translateY = useRef(new Animated.Value(0)).current;

  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 8 && g.dy > 0,
      onPanResponderMove: (_e, g) => {
        if (g.dy > 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_e, g) => {
        if (g.dy > 50) {
          setShowMiniPlayer(false);
          try { player.pause(); } catch {}
          translateY.setValue(0);
        } else {
          Animated.spring(translateY, { toValue: 0, useNativeDriver: Platform.OS !== 'web' }).start();
        }
      },
    })
  ).current;

  if (!currentVideo || !showMiniPlayer) return null;

  const bottomPos = Platform.OS === 'web' ? 34 + 12 : insets.bottom + 12;
  const isIOS = Platform.OS === 'ios';

  const content = (
    <View style={styles.inner}>
      <View style={styles.progress}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>
      <TouchableOpacity
        style={styles.innerContent}
        onPress={() => router.push('/player')}
        activeOpacity={0.95}
      >
        <View style={styles.thumbWrap}>
          <MaterialCommunityIcons name="movie-play" size={20} color={Colors.accent} />
        </View>
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>{currentVideo.name}</Text>
          <Text style={styles.subtitle}>{isPlaying ? 'Now Playing' : 'Paused'}</Text>
        </View>
        <TouchableOpacity onPress={togglePlayPause} style={styles.btn} hitSlop={12}>
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={22}
            color={Colors.text}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={nextTrack} style={styles.btn} hitSlop={12}>
          <Ionicons name="play-skip-forward" size={20} color={Colors.textSec} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setShowMiniPlayer(false)}
          style={styles.btn}
          hitSlop={12}
        >
          <Ionicons name="close" size={18} color={Colors.textDim} />
        </TouchableOpacity>
      </TouchableOpacity>
    </View>
  );

  return (
    <Animated.View
      style={[styles.container, { bottom: bottomPos, transform: [{ translateY }] }]}
      {...panResponder.panHandlers}
    >
      {isIOS ? (
        <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
      ) : null}
      {content}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 12,
    right: 12,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.85)' : Colors.card,
    ...Platform.select({
      ios: {
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 1,
        shadowRadius: 20,
      },
      android: { elevation: 8 },
      web: { boxShadow: `0 8px 32px ${Colors.shadow}` },
    }),
    zIndex: 999,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  progress: {
    height: 2.5,
    backgroundColor: Colors.border,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
  },
  inner: {},
  innerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  thumbWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.accentDim,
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
