import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
  Platform,
  Modal,
  ScrollView,
  Dimensions,
  StatusBar,
  Alert,
} from 'react-native';
import { VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import Colors from '@/constants/colors';
import { usePlayer } from '@/context/PlayerContext';
import { SeekBar } from '@/components/SeekBar';
import { SubtitleOverlay } from '@/components/SubtitleOverlay';
import { parseSRT } from '@/utils/srtParser';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const SPEEDS = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
type AspectMode = 'contain' | 'cover' | 'fill';

export default function PlayerScreen() {
  const insets = useSafeAreaInsets();
  const {
    player,
    currentVideo,
    isPlaying,
    currentTime,
    duration,
    volume,
    playbackRate,
    isLoading,
    currentSubtitle,
    subtitles,
    subtitleDelay,
    settings,
    togglePlayPause,
    seekTo,
    setVolume,
    setPlaybackRate,
    skipForward,
    skipBackward,
    nextTrack,
    prevTrack,
    toggleRepeat,
    toggleShuffle,
    loadSubtitles,
    setSubtitleDelay,
    setShowMiniPlayer,
  } = usePlayer();

  const [controlsVisible, setControlsVisible] = useState(true);
  const controlsOpacity = useRef(new Animated.Value(1)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showSpeedPicker, setShowSpeedPicker] = useState(false);
  const [showSubMenu, setShowSubMenu] = useState(false);
  const [aspectMode, setAspectMode] = useState<AspectMode>('contain');
  const [isLocked, setIsLocked] = useState(false);
  const [isLongPressing, setIsLongPressing] = useState(false);
  const prevSpeedRef = useRef(playbackRate);

  const [seekIndicator, setSeekIndicator] = useState<{
    direction: 'forward' | 'backward';
  } | null>(null);

  const [gestureInfo, setGestureInfo] = useState<{
    type: 'volume' | 'brightness';
    value: number;
    side: 'left' | 'right';
  } | null>(null);
  const gestureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lastTapRef = useRef<{ time: number; x: number } | null>(null);
  const gestureStartVolumeRef = useRef(volume);
  const gestureStartBrightnessRef = useRef(0.5);
  const brightnessValRef = useRef(0.5);

  useEffect(() => {
    setShowMiniPlayer(false);
    scheduleHide();
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setShowMiniPlayer(true);
    };
  }, []);

  function scheduleHide() {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (isLocked) return;
    hideTimer.current = setTimeout(() => {
      Animated.timing(controlsOpacity, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start(() => setControlsVisible(false));
    }, 3000);
  }

  function bringUpControls() {
    if (isLocked) return;
    setControlsVisible(true);
    Animated.timing(controlsOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
    scheduleHide();
  }

  function handleTap(x: number) {
    const now = Date.now();
    const half = SCREEN_W / 2;

    if (lastTapRef.current) {
      const elapsed = now - lastTapRef.current.time;
      if (elapsed < 300 && Math.abs(x - lastTapRef.current.x) < half) {
        lastTapRef.current = null;
        if (x < half) {
          skipBackward(10);
          setSeekIndicator({ direction: 'backward' });
          setTimeout(() => setSeekIndicator(null), 700);
        } else {
          skipForward(10);
          setSeekIndicator({ direction: 'forward' });
          setTimeout(() => setSeekIndicator(null), 700);
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        return;
      }
    }
    lastTapRef.current = { time: now, x };
    setTimeout(() => {
      if (lastTapRef.current && Date.now() - lastTapRef.current.time >= 280) {
        lastTapRef.current = null;
        if (controlsVisible) {
          Animated.timing(controlsOpacity, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }).start(() => setControlsVisible(false));
          if (hideTimer.current) clearTimeout(hideTimer.current);
        } else {
          bringUpControls();
        }
      }
    }, 300);
  }

  function showGestureHud(type: 'volume' | 'brightness', value: number, side: 'left' | 'right') {
    if (gestureTimer.current) clearTimeout(gestureTimer.current);
    setGestureInfo({ type, value, side });
    gestureTimer.current = setTimeout(() => setGestureInfo(null), 1500);
  }

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (_e, g) => Math.abs(g.dx) < 5 && Math.abs(g.dy) < 5,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 12 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderGrant: (e) => {
        gestureStartVolumeRef.current = volume;
        gestureStartBrightnessRef.current = brightnessValRef.current;
      },
      onPanResponderMove: (e, g) => {
        const isRight = e.nativeEvent.pageX > SCREEN_W / 2;
        const ratio = -g.dy / (SCREEN_H * 0.6);
        if (isRight) {
          const newVol = Math.max(0, Math.min(1, gestureStartVolumeRef.current + ratio));
          setVolume(newVol);
          showGestureHud('volume', newVol, 'right');
        } else if (Platform.OS !== 'web') {
          const newB = Math.max(0.05, Math.min(1, gestureStartBrightnessRef.current + ratio));
          brightnessValRef.current = newB;
          try {
            const Brightness = require('expo-brightness');
            Brightness.setBrightnessAsync(newB);
          } catch {}
          showGestureHud('brightness', newB, 'left');
        }
      },
      onPanResponderRelease: () => {},
    })
  ).current;

  async function handleLoadSubtitles() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['*/*'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets[0]) return;

      const uri = result.assets[0].uri;
      const resp = await fetch(uri);
      const text = await resp.text();
      const entries = parseSRT(text);
      if (entries.length === 0) {
        Alert.alert('Parse Error', 'Could not parse subtitle file. Make sure it is a valid .srt file.');
        return;
      }
      loadSubtitles(entries);
      setShowSubMenu(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Subtitles', `${entries.length} entries loaded successfully.`);
    } catch {
      Alert.alert('Error', 'Could not load subtitle file.');
    }
  }

  function cycleAspect() {
    const modes: AspectMode[] = ['contain', 'cover', 'fill'];
    setAspectMode((prev) => modes[(modes.indexOf(prev) + 1) % modes.length]);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  const aspectLabels: Record<AspectMode, string> = { contain: 'Fit', cover: 'Crop', fill: 'Stretch' };

  const repeatColors: Record<string, string> = {
    off: Colors.textSec,
    one: Colors.accent,
    all: Colors.accent,
  };

  if (!currentVideo) {
    return (
      <View style={styles.noVideo}>
        <MaterialCommunityIcons name="video-off-outline" size={64} color={Colors.textDim} />
        <Text style={styles.noVideoText}>No video selected</Text>
        <TouchableOpacity style={styles.goBackBtn} onPress={() => router.back()}>
          <Text style={styles.goBackText}>Go to Library</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {Platform.OS !== 'web' && <StatusBar hidden />}

      <View style={styles.videoContainer} {...panResponder.panHandlers}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={(e) => handleTap(e.nativeEvent.locationX)}
          onLongPress={() => {
            prevSpeedRef.current = playbackRate;
            setPlaybackRate(2.0);
            setIsLongPressing(true);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          }}
          onPressOut={() => {
            if (isLongPressing) {
              setPlaybackRate(prevSpeedRef.current);
              setIsLongPressing(false);
            }
          }}
          delayLongPress={400}
        >
          <VideoView
            player={player}
            style={styles.video}
            contentFit={aspectMode}
            nativeControls={false}
            allowsFullscreen={false}
            allowsPictureInPicture={Platform.OS === 'ios'}
          />
        </TouchableOpacity>

        <SubtitleOverlay
          subtitle={currentSubtitle}
          settings={settings}
          bottomOffset={controlsVisible ? 130 : 50}
        />

        {seekIndicator && (
          <View
            style={[
              styles.seekHint,
              seekIndicator.direction === 'backward' ? styles.seekHintLeft : styles.seekHintRight,
            ]}
          >
            <Ionicons
              name={seekIndicator.direction === 'backward' ? 'play-back' : 'play-forward'}
              size={28}
              color="#fff"
            />
            <Text style={styles.seekHintText}>
              {seekIndicator.direction === 'backward' ? '-10s' : '+10s'}
            </Text>
          </View>
        )}

        {gestureInfo && (
          <View style={[styles.gestureHud, gestureInfo.side === 'left' ? styles.hudLeft : styles.hudRight]}>
            <Ionicons
              name={
                gestureInfo.type === 'volume'
                  ? gestureInfo.value > 0.5 ? 'volume-high' : gestureInfo.value > 0 ? 'volume-medium' : 'volume-mute'
                  : gestureInfo.value > 0.5 ? 'sunny' : 'moon'
              }
              size={22}
              color="#fff"
            />
            <View style={styles.hudBar}>
              <View style={[styles.hudFill, { height: `${gestureInfo.value * 100}%` }]} />
            </View>
            <Text style={styles.hudText}>{Math.round(gestureInfo.value * 100)}%</Text>
          </View>
        )}

        {isLongPressing && (
          <View style={styles.speedFlash}>
            <Ionicons name="flash" size={16} color={Colors.warning} />
            <Text style={styles.speedFlashText}>2×</Text>
          </View>
        )}

        {isLoading && (
          <View style={styles.loadingOverlay} pointerEvents="none">
            <View style={styles.loadingSpinner}>
              <Ionicons name="reload-circle-outline" size={52} color={Colors.accent} />
            </View>
          </View>
        )}
      </View>

      {!isLocked && (
        <Animated.View
          style={[styles.controls, { opacity: controlsOpacity }]}
          pointerEvents={controlsVisible ? 'box-none' : 'none'}
        >
          <View
            style={[
              styles.topBar,
              { paddingTop: (Platform.OS === 'web' ? 67 : 0) + Math.max(insets.top, 12) + 8 },
            ]}
          >
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => {
                setShowMiniPlayer(true);
                router.back();
              }}
            >
              <Ionicons name="chevron-down" size={26} color="#fff" />
            </TouchableOpacity>

            <Text style={styles.titleText} numberOfLines={1}>
              {currentVideo.name}
            </Text>

            <View style={styles.topActions}>
              <TouchableOpacity style={styles.iconBtn} onPress={cycleAspect}>
                <Text style={styles.aspectTag}>{aspectLabels[aspectMode]}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.iconBtn} onPress={() => setIsLocked(true)}>
                <Ionicons name="lock-open-outline" size={20} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => {
                  setShowSubMenu(true);
                  if (hideTimer.current) clearTimeout(hideTimer.current);
                }}
              >
                <MaterialIcons
                  name="subtitles"
                  size={22}
                  color={subtitles.length > 0 ? Colors.accent : '#fff'}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.midControls}>
            <TouchableOpacity style={styles.iconBtn} onPress={prevTrack}>
              <Ionicons name="play-skip-back" size={30} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.skipBtn}
              onPress={() => {
                skipBackward(10);
                setSeekIndicator({ direction: 'backward' });
                setTimeout(() => setSeekIndicator(null), 700);
              }}
            >
              <Ionicons name="play-back" size={24} color="#fff" />
              <Text style={styles.skipLabel}>10</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.playBtn}
              onPress={() => {
                togglePlayPause();
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                scheduleHide();
              }}
            >
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={40} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.skipBtn}
              onPress={() => {
                skipForward(10);
                setSeekIndicator({ direction: 'forward' });
                setTimeout(() => setSeekIndicator(null), 700);
              }}
            >
              <Ionicons name="play-forward" size={24} color="#fff" />
              <Text style={styles.skipLabel}>10</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={nextTrack}>
              <Ionicons name="play-skip-forward" size={30} color="#fff" />
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.bottomBar,
              { paddingBottom: (Platform.OS === 'web' ? 34 : 0) + Math.max(insets.bottom, 12) + 8 },
            ]}
          >
            <SeekBar
              currentTime={currentTime}
              duration={duration}
              onSeek={(t) => {
                seekTo(t);
                scheduleHide();
              }}
              onSeeking={(s) => {
                if (s) {
                  if (hideTimer.current) clearTimeout(hideTimer.current);
                } else {
                  scheduleHide();
                }
              }}
            />

            <View style={styles.bottomRow}>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => {
                  toggleRepeat();
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <View>
                  <Ionicons
                    name={settings.repeatMode === 'off' ? 'repeat-outline' : 'repeat'}
                    size={20}
                    color={repeatColors[settings.repeatMode]}
                  />
                  {settings.repeatMode === 'one' && (
                    <View style={styles.dot}>
                      <Text style={styles.dotText}>1</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => {
                  toggleShuffle();
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <Ionicons
                  name="shuffle"
                  size={20}
                  color={settings.shuffle ? Colors.accent : Colors.textSec}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.speedChip}
                onPress={() => {
                  setShowSpeedPicker(true);
                  if (hideTimer.current) clearTimeout(hideTimer.current);
                }}
              >
                <Text style={styles.speedChipText}>{playbackRate}×</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => {
                  const newVol = volume > 0 ? 0 : 1;
                  setVolume(newVol);
                }}
              >
                <Ionicons
                  name={volume === 0 ? 'volume-mute' : volume < 0.5 ? 'volume-medium' : 'volume-high'}
                  size={20}
                  color={Colors.textSec}
                />
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      )}

      {isLocked && (
        <TouchableOpacity
          style={styles.lockOverlay}
          activeOpacity={1}
          onPress={() => setIsLocked(false)}
        >
          <View style={[styles.lockBadge, { top: (Platform.OS === 'web' ? 67 : 0) + insets.top + 12 }]}>
            <Ionicons name="lock-closed" size={18} color="#fff" />
            <Text style={styles.lockLabel}>Tap to unlock</Text>
          </View>
        </TouchableOpacity>
      )}

      <Modal visible={showSpeedPicker} transparent animationType="slide" onRequestClose={() => { setShowSpeedPicker(false); scheduleHide(); }}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => { setShowSpeedPicker(false); scheduleHide(); }}
        >
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Playback Speed</Text>
            {SPEEDS.map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.sheetRow, playbackRate === s && styles.sheetRowActive]}
                onPress={() => {
                  setPlaybackRate(s);
                  Haptics.selectionAsync();
                  setShowSpeedPicker(false);
                  scheduleHide();
                }}
              >
                <Text style={[styles.sheetRowText, playbackRate === s && styles.sheetRowTextActive]}>
                  {s === 1.0 ? '1.0× Normal' : `${s}×`}
                </Text>
                {playbackRate === s && <Ionicons name="checkmark" size={18} color={Colors.accent} />}
              </TouchableOpacity>
            ))}
            <View style={{ height: 20 }} />
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showSubMenu} transparent animationType="slide" onRequestClose={() => { setShowSubMenu(false); scheduleHide(); }}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => { setShowSubMenu(false); scheduleHide(); }}
        >
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Subtitles</Text>

            <TouchableOpacity style={styles.sheetRow} onPress={handleLoadSubtitles}>
              <Ionicons name="document-text-outline" size={20} color={Colors.accent} />
              <Text style={[styles.sheetRowText, { color: Colors.text }]}>Load .SRT File</Text>
            </TouchableOpacity>

            {subtitles.length > 0 && (
              <>
                <View style={styles.delayRow}>
                  <Text style={styles.delayLabel}>Subtitle Delay</Text>
                  <View style={styles.delayControls}>
                    <TouchableOpacity
                      style={styles.delayBtn}
                      onPress={() => setSubtitleDelay(subtitleDelay - 0.5)}
                    >
                      <Ionicons name="remove" size={18} color={Colors.accent} />
                    </TouchableOpacity>
                    <Text style={styles.delayVal}>
                      {subtitleDelay >= 0 ? '+' : ''}{(subtitleDelay * 1000).toFixed(0)}ms
                    </Text>
                    <TouchableOpacity
                      style={styles.delayBtn}
                      onPress={() => setSubtitleDelay(subtitleDelay + 0.5)}
                    >
                      <Ionicons name="add" size={18} color={Colors.accent} />
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.sheetRow}
                  onPress={() => {
                    loadSubtitles([]);
                    setShowSubMenu(false);
                    scheduleHide();
                  }}
                >
                  <Ionicons name="close-circle-outline" size={20} color={Colors.danger} />
                  <Text style={[styles.sheetRowText, { color: Colors.danger }]}>Remove Subtitles</Text>
                </TouchableOpacity>
              </>
            )}
            <View style={{ height: 20 }} />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  videoContainer: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  video: { width: SCREEN_W, height: SCREEN_H },
  noVideo: { flex: 1, backgroundColor: Colors.bg, alignItems: 'center', justifyContent: 'center', gap: 16 },
  noVideoText: { color: Colors.textSec, fontSize: 18, fontFamily: 'Inter_500Medium' },
  goBackBtn: { backgroundColor: Colors.accent, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  goBackText: { color: '#fff', fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  controls: { ...StyleSheet.absoluteFillObject, justifyContent: 'space-between', pointerEvents: 'box-none' },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 12, backgroundColor: 'rgba(0,0,0,0.55)', gap: 6 },
  titleText: { flex: 1, color: '#fff', fontSize: 13, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  topActions: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { padding: 8 },
  aspectTag: { color: '#fff', fontSize: 11, fontFamily: 'Inter_700Bold', backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 5 },
  midControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  skipBtn: { alignItems: 'center', padding: 8 },
  skipLabel: { color: Colors.textSec, fontSize: 10, fontFamily: 'Inter_600SemiBold', marginTop: 2 },
  playBtn: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(91,140,255,0.2)', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(91,140,255,0.6)' },
  bottomBar: { paddingHorizontal: 16, paddingTop: 8, backgroundColor: 'rgba(0,0,0,0.55)', gap: 4 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  dot: { position: 'absolute', top: -3, right: -3, backgroundColor: Colors.accent, width: 9, height: 9, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  dotText: { color: '#fff', fontSize: 6, fontFamily: 'Inter_700Bold' },
  speedChip: { backgroundColor: 'rgba(91,91,214,0.35)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: 'rgba(91,91,214,0.7)' },
  speedChipText: { color: '#fff', fontSize: 13, fontFamily: 'Inter_700Bold' },
  seekHint: { position: 'absolute', top: '38%', backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 12, padding: 14, alignItems: 'center', gap: 4 },
  seekHintLeft: { left: 20 },
  seekHintRight: { right: 20 },
  seekHintText: { color: '#fff', fontSize: 13, fontFamily: 'Inter_700Bold' },
  gestureHud: { position: 'absolute', top: '22%', backgroundColor: 'rgba(0,0,0,0.72)', borderRadius: 12, padding: 12, alignItems: 'center', gap: 8, width: 50 },
  hudLeft: { left: 16 },
  hudRight: { right: 16 },
  hudBar: { width: 4, height: 80, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 2, justifyContent: 'flex-end', overflow: 'hidden' },
  hudFill: { width: '100%', backgroundColor: Colors.accent, borderRadius: 2 },
  hudText: { color: '#fff', fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  speedFlash: { position: 'absolute', top: 60, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
  speedFlashText: { color: Colors.warning, fontSize: 14, fontFamily: 'Inter_700Bold' },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  loadingSpinner: { opacity: 0.9 },
  lockOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'flex-end' },
  lockBadge: { position: 'absolute', right: 16, backgroundColor: 'rgba(0,0,0,0.75)', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  lockLabel: { color: '#fff', fontSize: 13, fontFamily: 'Inter_500Medium' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: Colors.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 20, paddingTop: 20, maxHeight: SCREEN_H * 0.65 },
  sheetTitle: { color: Colors.text, fontSize: 18, fontFamily: 'Inter_700Bold', textAlign: 'center', marginBottom: 16 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 8, borderRadius: 10, marginBottom: 2 },
  sheetRowActive: { backgroundColor: Colors.accentDim },
  sheetRowText: { flex: 1, color: Colors.textSec, fontSize: 15, fontFamily: 'Inter_500Medium' },
  sheetRowTextActive: { color: Colors.accent, fontFamily: 'Inter_600SemiBold' },
  delayRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 8, backgroundColor: Colors.card, borderRadius: 10, marginVertical: 6 },
  delayLabel: { color: Colors.textSec, fontSize: 14, fontFamily: 'Inter_500Medium' },
  delayControls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  delayBtn: { backgroundColor: Colors.accentDim, borderRadius: 8, width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  delayVal: { color: Colors.accent, fontSize: 13, fontFamily: 'Inter_600SemiBold', minWidth: 60, textAlign: 'center' },
});
