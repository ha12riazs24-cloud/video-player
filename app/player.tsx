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
  Dimensions,
  StatusBar,
  Alert,
  ScrollView,
} from 'react-native';
import { VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, MaterialIcons, Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '@/constants/colors';
import { usePlayer } from '@/context/PlayerContext';
import { SeekBar } from '@/components/SeekBar';
import { SubtitleOverlay } from '@/components/SubtitleOverlay';
import { parseSRT, formatTime } from '@/utils/srtParser';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const SPEEDS = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
const SEEK_SECS = [5, 10, 15, 30, 60];
type AspectMode = 'contain' | 'cover' | 'fill';

function useCurrentTime() {
  const [time, setTime] = useState('');
  useEffect(() => {
    function update() {
      const d = new Date();
      const h = d.getHours().toString().padStart(2, '0');
      const m = d.getMinutes().toString().padStart(2, '0');
      setTime(`${h}:${m}`);
    }
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);
  return time;
}

export default function PlayerScreen() {
  const insets = useSafeAreaInsets();
  const clockTime = useCurrentTime();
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
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showSeekMenu, setShowSeekMenu] = useState(false);
  const [aspectMode, setAspectMode] = useState<AspectMode>('contain');
  const [isLocked, setIsLocked] = useState(false);
  const [isLongPressing, setIsLongPressing] = useState(false);
  const [seekStep, setSeekStep] = useState(10);
  const prevSpeedRef = useRef(playbackRate);

  const [seekIndicator, setSeekIndicator] = useState<{
    direction: 'forward' | 'backward';
    secs: number;
    count: number;
  } | null>(null);
  const seekCountRef = useRef(0);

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

  const doubleTapAnim = useRef(new Animated.Value(0)).current;
  const [doubleTapSide, setDoubleTapSide] = useState<'left' | 'right' | null>(null);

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
        duration: 350,
        useNativeDriver: Platform.OS !== 'web',
      }).start(() => setControlsVisible(false));
    }, 4000);
  }

  function bringUpControls() {
    if (isLocked) return;
    setControlsVisible(true);
    Animated.timing(controlsOpacity, {
      toValue: 1,
      duration: 180,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
    scheduleHide();
  }

  function flashDoubleTap(side: 'left' | 'right') {
    setDoubleTapSide(side);
    doubleTapAnim.setValue(0);
    Animated.sequence([
      Animated.timing(doubleTapAnim, { toValue: 1, duration: 120, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(doubleTapAnim, { toValue: 0, duration: 280, useNativeDriver: Platform.OS !== 'web' }),
    ]).start(() => setDoubleTapSide(null));
  }

  function handleTap(x: number) {
    if (isLocked) return;
    const now = Date.now();
    const half = SCREEN_W / 2;

    if (lastTapRef.current) {
      const elapsed = now - lastTapRef.current.time;
      if (elapsed < 300 && Math.abs(x - lastTapRef.current.x) < half) {
        lastTapRef.current = null;
        seekCountRef.current += 1;
        const count = seekCountRef.current;
        setTimeout(() => { seekCountRef.current = 0; }, 600);

        if (x < half) {
          skipBackward(seekStep);
          flashDoubleTap('left');
          setSeekIndicator({ direction: 'backward', secs: seekStep * count, count });
        } else {
          skipForward(seekStep);
          flashDoubleTap('right');
          setSeekIndicator({ direction: 'forward', secs: seekStep * count, count });
        }
        setTimeout(() => setSeekIndicator(null), 700);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        return;
      }
    }
    lastTapRef.current = { time: now, x };
    setTimeout(() => {
      if (lastTapRef.current && Date.now() - lastTapRef.current.time >= 280) {
        lastTapRef.current = null;
        if (controlsVisible) {
          Animated.timing(controlsOpacity, { toValue: 0, duration: 300, useNativeDriver: Platform.OS !== 'web' })
            .start(() => setControlsVisible(false));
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
      onMoveShouldSetPanResponder: (_e, g) =>
        Math.abs(g.dy) > 15 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
      onPanResponderGrant: (e) => {
        gestureStartVolumeRef.current = volume;
        gestureStartBrightnessRef.current = brightnessValRef.current;
      },
      onPanResponderMove: (e, g) => {
        if (isLocked) return;
        const isRight = e.nativeEvent.pageX > SCREEN_W / 2;
        const ratio = -g.dy / (SCREEN_H * 0.65);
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
      const result = await DocumentPicker.getDocumentAsync({ type: ['*/*'], copyToCacheDirectory: true });
      if (result.canceled || !result.assets[0]) return;
      const resp = await fetch(result.assets[0].uri);
      const text = await resp.text();
      const entries = parseSRT(text);
      if (entries.length === 0) {
        Alert.alert('Parse Error', 'Could not parse subtitle file. Make sure it is a valid .srt file.');
        return;
      }
      loadSubtitles(entries);
      setShowSubMenu(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Subtitles Loaded', `${entries.length} subtitle entries loaded.`);
    } catch {
      Alert.alert('Error', 'Could not load subtitle file.');
    }
  }

  function cycleAspect() {
    const modes: AspectMode[] = ['contain', 'cover', 'fill'];
    setAspectMode((prev) => modes[(modes.indexOf(prev) + 1) % modes.length]);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  const aspectLabels: Record<AspectMode, string> = { contain: 'Fit', cover: 'Crop', fill: 'Fill' };

  const volumeIcon =
    volume === 0 ? 'volume-mute' : volume < 0.4 ? 'volume-low' : volume < 0.7 ? 'volume-medium' : 'volume-high';

  const repeatIcon =
    settings.repeatMode === 'off' ? 'repeat-outline' :
    settings.repeatMode === 'one' ? 'repeat' : 'repeat';

  if (!currentVideo) {
    return (
      <View style={styles.noVideo}>
        <MaterialCommunityIcons name="movie-open-off-outline" size={64} color="#555" />
        <Text style={styles.noVideoText}>No video selected</Text>
        <TouchableOpacity style={styles.goBackBtn} onPress={() => router.back()}>
          <Text style={styles.goBackText}>Open Library</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const topPad = (Platform.OS === 'web' ? 67 : 0) + Math.max(insets.top, 14);
  const botPad = (Platform.OS === 'web' ? 34 : 0) + Math.max(insets.bottom, 10);

  return (
    <View style={styles.container}>
      {Platform.OS !== 'web' && <StatusBar hidden={true} />}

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
          delayLongPress={500}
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
          bottomOffset={controlsVisible ? 140 : 50}
        />

        {doubleTapSide && (
          <Animated.View
            style={[
              styles.doubleTapRipple,
              doubleTapSide === 'left' ? styles.rippleLeft : styles.rippleRight,
              { opacity: doubleTapAnim, transform: [{ scale: doubleTapAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.8, 1.15, 1.05] }) }] },
            ]}
            pointerEvents="none"
          >
            <Ionicons
              name={doubleTapSide === 'left' ? 'play-back' : 'play-forward'}
              size={36}
              color="#fff"
            />
            {seekIndicator && (
              <Text style={styles.rippleText}>
                {seekIndicator.direction === 'backward' ? '-' : '+'}{seekIndicator.secs}s
              </Text>
            )}
          </Animated.View>
        )}

        {gestureInfo && (
          <View style={[styles.gestureHud, gestureInfo.side === 'left' ? styles.hudLeft : styles.hudRight]}>
            <Ionicons
              name={
                gestureInfo.type === 'volume'
                  ? gestureInfo.value === 0 ? 'volume-mute' : gestureInfo.value < 0.5 ? 'volume-medium' : 'volume-high'
                  : gestureInfo.value > 0.5 ? 'sunny' : 'moon'
              }
              size={20}
              color="#fff"
            />
            <View style={styles.hudBar}>
              <View style={[styles.hudFill, { height: `${Math.round(gestureInfo.value * 100)}%` }]} />
            </View>
            <Text style={styles.hudText}>{Math.round(gestureInfo.value * 100)}%</Text>
          </View>
        )}

        {isLongPressing && (
          <View style={styles.speedFlash}>
            <Ionicons name="flash" size={16} color="#FFB74C" />
            <Text style={styles.speedFlashText}>2.0× Fast Forward</Text>
          </View>
        )}

        {isLoading && (
          <View style={styles.loadingOverlay} pointerEvents="none">
            <MaterialCommunityIcons name="loading" size={48} color="rgba(255,255,255,0.85)" />
          </View>
        )}
      </View>

      {!isLocked && (
        <Animated.View
          style={[styles.controls, { opacity: controlsOpacity }]}
          pointerEvents={controlsVisible ? 'box-none' : 'none'}
        >
          <LinearGradient
            colors={['rgba(0,0,0,0.85)', 'rgba(0,0,0,0.4)', 'transparent']}
            style={[styles.topGrad, { paddingTop: topPad, paddingBottom: 24 }]}
          >
            <View style={styles.topRow}>
              <TouchableOpacity
                style={styles.topBtn}
                onPress={() => { setShowMiniPlayer(true); router.back(); }}
                hitSlop={10}
              >
                <Ionicons name="chevron-down" size={26} color="#fff" />
              </TouchableOpacity>

              <View style={styles.titleBlock}>
                <Text style={styles.titleText} numberOfLines={1}>{currentVideo.name}</Text>
                <Text style={styles.clockText}>{clockTime}</Text>
              </View>

              <View style={styles.topRight}>
                <TouchableOpacity style={styles.topBtn} onPress={cycleAspect} hitSlop={8}>
                  <View style={styles.aspectPill}>
                    <Text style={styles.aspectPillText}>{aspectLabels[aspectMode]}</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.topBtn}
                  onPress={() => {
                    setShowSubMenu(true);
                    if (hideTimer.current) clearTimeout(hideTimer.current);
                  }}
                  hitSlop={8}
                >
                  <MaterialIcons name="subtitles" size={22} color={subtitles.length > 0 ? '#7B7FF5' : 'rgba(255,255,255,0.8)'} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.topBtn}
                  onPress={() => { setIsLocked(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); }}
                  hitSlop={8}
                >
                  <Ionicons name="lock-open-outline" size={20} color="rgba(255,255,255,0.8)" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.topBtn}
                  onPress={() => { setShowMoreMenu(true); if (hideTimer.current) clearTimeout(hideTimer.current); }}
                  hitSlop={8}
                >
                  <Ionicons name="ellipsis-vertical" size={20} color="rgba(255,255,255,0.8)" />
                </TouchableOpacity>
              </View>
            </View>
          </LinearGradient>

          <View style={styles.midControls}>
            <TouchableOpacity style={styles.midBtn} onPress={prevTrack} hitSlop={8}>
              <Ionicons name="play-skip-back" size={32} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.skipBtn}
              onPress={() => { skipBackward(seekStep); flashDoubleTap('left'); setSeekIndicator({ direction: 'backward', secs: seekStep, count: 1 }); setTimeout(() => setSeekIndicator(null), 700); }}
              hitSlop={8}
            >
              <Ionicons name="play-back-circle" size={44} color="rgba(255,255,255,0.9)" />
              <Text style={styles.skipLabel}>{seekStep}s</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.playBtn}
              onPress={() => { togglePlayPause(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); scheduleHide(); }}
            >
              <Ionicons name={isPlaying ? 'pause-circle' : 'play-circle'} size={72} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.skipBtn}
              onPress={() => { skipForward(seekStep); flashDoubleTap('right'); setSeekIndicator({ direction: 'forward', secs: seekStep, count: 1 }); setTimeout(() => setSeekIndicator(null), 700); }}
              hitSlop={8}
            >
              <Ionicons name="play-forward-circle" size={44} color="rgba(255,255,255,0.9)" />
              <Text style={styles.skipLabel}>{seekStep}s</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.midBtn} onPress={nextTrack} hitSlop={8}>
              <Ionicons name="play-skip-forward" size={32} color="#fff" />
            </TouchableOpacity>
          </View>

          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.45)', 'rgba(0,0,0,0.88)']}
            style={[styles.bottomGrad, { paddingBottom: botPad + 10 }]}
          >
            <SeekBar
              currentTime={currentTime}
              duration={duration}
              onSeek={(t) => { seekTo(t); scheduleHide(); }}
              onSeeking={(s) => { if (s) { if (hideTimer.current) clearTimeout(hideTimer.current); } else { scheduleHide(); } }}
              light
            />

            <View style={styles.bottomRow}>
              <TouchableOpacity
                style={styles.botBtn}
                onPress={() => { toggleRepeat(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                hitSlop={8}
              >
                <View>
                  <Ionicons name={repeatIcon as any} size={20} color={settings.repeatMode !== 'off' ? '#7B7FF5' : 'rgba(255,255,255,0.65)'} />
                  {settings.repeatMode === 'one' && (
                    <View style={styles.dot}><Text style={styles.dotText}>1</Text></View>
                  )}
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.botBtn}
                onPress={() => { toggleShuffle(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                hitSlop={8}
              >
                <Ionicons name="shuffle" size={20} color={settings.shuffle ? '#7B7FF5' : 'rgba(255,255,255,0.65)'} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.speedChip}
                onPress={() => { setShowSpeedPicker(true); if (hideTimer.current) clearTimeout(hideTimer.current); }}
              >
                <Text style={styles.speedChipText}>{playbackRate}×</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.botBtn}
                onPress={() => { setShowSeekMenu(true); if (hideTimer.current) clearTimeout(hideTimer.current); }}
                hitSlop={8}
              >
                <Ionicons name="timer-outline" size={20} color="rgba(255,255,255,0.65)" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.botBtn}
                onPress={() => { const newVol = volume > 0 ? 0 : 1; setVolume(newVol); }}
                hitSlop={8}
              >
                <Ionicons name={volumeIcon as any} size={20} color="rgba(255,255,255,0.65)" />
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </Animated.View>
      )}

      {isLocked && (
        <TouchableOpacity
          style={styles.lockOverlay}
          activeOpacity={1}
          onLongPress={() => { setIsLocked(false); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }}
        >
          <LinearGradient
            colors={['rgba(0,0,0,0.7)', 'transparent']}
            style={[styles.lockTopBar, { paddingTop: topPad, paddingBottom: 16 }]}
          >
            <View style={styles.lockBadge}>
              <Ionicons name="lock-closed" size={16} color="#fff" />
              <Text style={styles.lockLabel}>Screen Locked · Hold to Unlock</Text>
            </View>
          </LinearGradient>
          <Text style={styles.lockHint}>Long press to unlock</Text>
        </TouchableOpacity>
      )}

      <Modal visible={showSpeedPicker} transparent animationType="slide" onRequestClose={() => { setShowSpeedPicker(false); scheduleHide(); }}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => { setShowSpeedPicker(false); scheduleHide(); }}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Playback Speed</Text>
            <ScrollView>
              {SPEEDS.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[styles.sheetRow, playbackRate === s && styles.sheetRowActive]}
                  onPress={() => { setPlaybackRate(s); Haptics.selectionAsync(); setShowSpeedPicker(false); scheduleHide(); }}
                >
                  <View style={[styles.speedDot, { opacity: playbackRate === s ? 1 : 0.25 }]} />
                  <Text style={[styles.sheetRowText, playbackRate === s && styles.sheetRowTextActive]}>
                    {s === 1.0 ? '1.0×  Normal' : `${s}×`}
                  </Text>
                  {playbackRate === s && <Ionicons name="checkmark-circle" size={20} color={Colors.accent} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={{ height: 20 }} />
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showSeekMenu} transparent animationType="slide" onRequestClose={() => { setShowSeekMenu(false); scheduleHide(); }}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => { setShowSeekMenu(false); scheduleHide(); }}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Double-Tap Seek</Text>
            <Text style={styles.sheetSubtitle}>Current: {seekStep} seconds per tap</Text>
            {SEEK_SECS.map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.sheetRow, seekStep === s && styles.sheetRowActive]}
                onPress={() => { setSeekStep(s); Haptics.selectionAsync(); setShowSeekMenu(false); scheduleHide(); }}
              >
                <Text style={[styles.sheetRowText, seekStep === s && styles.sheetRowTextActive]}>
                  {s} seconds
                </Text>
                {seekStep === s && <Ionicons name="checkmark-circle" size={20} color={Colors.accent} />}
              </TouchableOpacity>
            ))}
            <View style={{ height: 20 }} />
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showSubMenu} transparent animationType="slide" onRequestClose={() => { setShowSubMenu(false); scheduleHide(); }}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => { setShowSubMenu(false); scheduleHide(); }}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Subtitles</Text>

            <TouchableOpacity style={styles.sheetRow} onPress={handleLoadSubtitles}>
              <Ionicons name="document-text-outline" size={20} color={Colors.accent} />
              <Text style={[styles.sheetRowText, { color: Colors.text }]}>Load .SRT File</Text>
            </TouchableOpacity>

            {subtitles.length > 0 && (
              <>
                <View style={styles.delayRow}>
                  <View style={styles.delayInfo}>
                    <Text style={styles.delayLabel}>Subtitle Delay</Text>
                    <Text style={styles.delayVal}>
                      {subtitleDelay >= 0 ? '+' : ''}{(subtitleDelay * 1000).toFixed(0)}ms
                    </Text>
                  </View>
                  <View style={styles.delayControls}>
                    <TouchableOpacity style={styles.delayBtn} onPress={() => setSubtitleDelay(subtitleDelay - 0.5)}>
                      <Text style={styles.delayBtnText}>−500ms</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.delayBtn} onPress={() => setSubtitleDelay(subtitleDelay + 0.5)}>
                      <Text style={styles.delayBtnText}>+500ms</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.sheetRow}
                  onPress={() => { loadSubtitles([]); setShowSubMenu(false); scheduleHide(); }}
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

      <Modal visible={showMoreMenu} transparent animationType="slide" onRequestClose={() => { setShowMoreMenu(false); scheduleHide(); }}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => { setShowMoreMenu(false); scheduleHide(); }}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>More Options</Text>

            <TouchableOpacity style={styles.sheetRow} onPress={() => { cycleAspect(); setShowMoreMenu(false); scheduleHide(); }}>
              <MaterialCommunityIcons name="aspect-ratio" size={20} color={Colors.accent} />
              <Text style={[styles.sheetRowText, { color: Colors.text }]}>Aspect Ratio</Text>
              <Text style={styles.sheetRowValue}>{aspectLabels[aspectMode]}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.sheetRow} onPress={() => { setShowMoreMenu(false); setShowSpeedPicker(true); }}>
              <Ionicons name="speedometer-outline" size={20} color={Colors.accent} />
              <Text style={[styles.sheetRowText, { color: Colors.text }]}>Playback Speed</Text>
              <Text style={styles.sheetRowValue}>{playbackRate}×</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.sheetRow} onPress={() => { setShowMoreMenu(false); setShowSeekMenu(true); }}>
              <Ionicons name="timer-outline" size={20} color={Colors.accent} />
              <Text style={[styles.sheetRowText, { color: Colors.text }]}>Double-Tap Seek</Text>
              <Text style={styles.sheetRowValue}>{seekStep}s</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.sheetRow} onPress={() => { setShowMoreMenu(false); setShowSubMenu(true); }}>
              <MaterialIcons name="subtitles" size={20} color={Colors.accent} />
              <Text style={[styles.sheetRowText, { color: Colors.text }]}>Subtitles</Text>
              <Text style={styles.sheetRowValue}>{subtitles.length > 0 ? `${subtitles.length} entries` : 'Off'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetRow}
              onPress={() => { toggleRepeat(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            >
              <Ionicons name="repeat" size={20} color={Colors.accent} />
              <Text style={[styles.sheetRowText, { color: Colors.text }]}>Repeat</Text>
              <Text style={styles.sheetRowValue}>{settings.repeatMode === 'off' ? 'Off' : settings.repeatMode === 'one' ? 'One' : 'All'}</Text>
            </TouchableOpacity>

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
  noVideo: {
    flex: 1, backgroundColor: '#0A0A12', alignItems: 'center', justifyContent: 'center', gap: 16,
  },
  noVideoText: { color: '#777', fontSize: 18, fontFamily: 'Inter_500Medium' },
  goBackBtn: { backgroundColor: Colors.accent, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, marginTop: 8 },
  goBackText: { color: '#fff', fontSize: 15, fontFamily: 'Inter_600SemiBold' },

  controls: { ...StyleSheet.absoluteFillObject, justifyContent: 'space-between' },

  topGrad: { width: '100%', paddingHorizontal: 12 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  topBtn: { padding: 6, borderRadius: 8 },
  titleBlock: { flex: 1, alignItems: 'center' },
  titleText: { color: '#fff', fontSize: 13, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  clockText: { color: 'rgba(255,255,255,0.5)', fontSize: 10, fontFamily: 'Inter_400Regular', marginTop: 2 },
  topRight: { flexDirection: 'row', alignItems: 'center' },
  aspectPill: {
    backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },
  aspectPillText: { color: '#fff', fontSize: 11, fontFamily: 'Inter_700Bold' },

  midControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  midBtn: { padding: 8 },
  skipBtn: { alignItems: 'center', gap: 4, padding: 6 },
  skipLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 11, fontFamily: 'Inter_700Bold' },
  playBtn: {
    width: 80, height: 80, alignItems: 'center', justifyContent: 'center',
    borderRadius: 40,
  },

  bottomGrad: { width: '100%', paddingTop: 20, paddingHorizontal: 12, gap: 8 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  botBtn: { padding: 8 },
  dot: { position: 'absolute', top: -3, right: -3, backgroundColor: Colors.accent, width: 10, height: 10, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  dotText: { color: '#fff', fontSize: 6, fontFamily: 'Inter_700Bold' },
  speedChip: {
    backgroundColor: 'rgba(123,127,245,0.3)', borderRadius: 8, paddingHorizontal: 14,
    paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(123,127,245,0.6)',
  },
  speedChipText: { color: '#fff', fontSize: 13, fontFamily: 'Inter_700Bold' },

  doubleTapRipple: {
    position: 'absolute', top: '30%', width: 100, height: 100,
    borderRadius: 50, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)', gap: 4,
  },
  rippleLeft: { left: 20 },
  rippleRight: { right: 20 },
  rippleText: { color: '#fff', fontSize: 13, fontFamily: 'Inter_700Bold' },

  gestureHud: {
    position: 'absolute', top: '22%', backgroundColor: 'rgba(0,0,0,0.75)',
    borderRadius: 14, padding: 12, alignItems: 'center', gap: 8, width: 52,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  hudLeft: { left: 16 },
  hudRight: { right: 16 },
  hudBar: { width: 4, height: 80, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 2, justifyContent: 'flex-end', overflow: 'hidden' },
  hudFill: { width: '100%', backgroundColor: '#7B7FF5', borderRadius: 2 },
  hudText: { color: '#fff', fontSize: 10, fontFamily: 'Inter_600SemiBold' },

  speedFlash: {
    position: 'absolute', top: '12%', alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.75)', borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 8,
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1, borderColor: 'rgba(255,177,76,0.4)',
  },
  speedFlashText: { color: '#FFB74C', fontSize: 14, fontFamily: 'Inter_700Bold' },

  loadingOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)' },

  lockOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  lockTopBar: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
  lockBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 9,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)',
  },
  lockLabel: { color: '#fff', fontSize: 13, fontFamily: 'Inter_500Medium' },
  lockHint: { color: 'rgba(255,255,255,0.4)', fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 60 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 20, paddingTop: 12, maxHeight: SCREEN_H * 0.7,
  },
  sheetHandle: { width: 36, height: 4, backgroundColor: Colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  sheetTitle: { color: Colors.text, fontSize: 18, fontFamily: 'Inter_700Bold', textAlign: 'center', marginBottom: 4 },
  sheetSubtitle: { color: Colors.textSec, fontSize: 12, fontFamily: 'Inter_400Regular', textAlign: 'center', marginBottom: 12 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 8, borderRadius: 10, marginBottom: 2 },
  sheetRowActive: { backgroundColor: Colors.accentDim },
  sheetRowText: { flex: 1, color: Colors.textSec, fontSize: 15, fontFamily: 'Inter_500Medium' },
  sheetRowTextActive: { color: Colors.accent, fontFamily: 'Inter_700Bold' },
  sheetRowValue: { color: Colors.textSec, fontSize: 13, fontFamily: 'Inter_500Medium' },
  speedDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.accent },

  delayRow: { backgroundColor: Colors.bg, borderRadius: 14, padding: 14, marginVertical: 6, gap: 10 },
  delayInfo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  delayLabel: { color: Colors.textSec, fontSize: 14, fontFamily: 'Inter_500Medium' },
  delayVal: { color: Colors.accent, fontSize: 14, fontFamily: 'Inter_700Bold' },
  delayControls: { flexDirection: 'row', gap: 10 },
  delayBtn: { flex: 1, backgroundColor: Colors.accentDim, borderRadius: 10, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: Colors.accentMid },
  delayBtnText: { color: Colors.accent, fontSize: 13, fontFamily: 'Inter_600SemiBold' },
});
