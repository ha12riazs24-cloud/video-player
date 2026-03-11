import React, { useRef, useState } from 'react';
import { View, StyleSheet, PanResponder, Text } from 'react-native';
import Colors from '@/constants/colors';
import { formatTime } from '@/utils/srtParser';

interface SeekBarProps {
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  onSeeking?: (seeking: boolean) => void;
  light?: boolean;
}

export function SeekBar({ currentTime, duration, onSeek, onSeeking, light }: SeekBarProps) {
  const barRef = useRef<View>(null);
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekPreview, setSeekPreview] = useState(0);

  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;
  const displayTime = isSeeking ? seekPreview : currentTime;
  const thumbProgress = isSeeking && duration > 0 ? seekPreview / duration : progress;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        setIsSeeking(true);
        onSeeking?.(true);
        barRef.current?.measure((_x, _y, width, _h, pageX) => {
          const ratio = Math.max(0, Math.min(1, (evt.nativeEvent.pageX - pageX) / width));
          setSeekPreview(ratio * duration);
        });
      },
      onPanResponderMove: (evt) => {
        barRef.current?.measure((_x, _y, width, _h, pageX) => {
          const ratio = Math.max(0, Math.min(1, (evt.nativeEvent.pageX - pageX) / width));
          setSeekPreview(ratio * duration);
        });
      },
      onPanResponderRelease: (evt) => {
        barRef.current?.measure((_x, _y, width, _h, pageX) => {
          const ratio = Math.max(0, Math.min(1, (evt.nativeEvent.pageX - pageX) / width));
          onSeek(ratio * duration);
          setIsSeeking(false);
          onSeeking?.(false);
        });
      },
      onPanResponderTerminate: () => {
        setIsSeeking(false);
        onSeeking?.(false);
      },
    })
  ).current;

  const timeColor = light ? 'rgba(255,255,255,0.7)' : Colors.textSec;
  const trackBg = light ? 'rgba(255,255,255,0.25)' : Colors.seekBg;

  return (
    <View style={styles.container}>
      <Text style={[styles.time, { color: timeColor }]}>{formatTime(displayTime)}</Text>
      <View style={styles.barContainer} ref={barRef} {...panResponder.panHandlers}>
        <View style={[styles.track, { backgroundColor: trackBg }]}>
          <View style={[styles.fill, { width: `${thumbProgress * 100}%` }]} />
          <View
            style={[
              styles.thumb,
              { left: `${thumbProgress * 100}%` },
              isSeeking && styles.thumbActive,
            ]}
          />
        </View>
      </View>
      <Text style={[styles.time, { color: timeColor }]}>{formatTime(duration)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
  },
  barContainer: {
    flex: 1,
    height: 32,
    justifyContent: 'center',
  },
  track: {
    height: 3,
    borderRadius: 2,
    position: 'relative',
  },
  fill: {
    height: '100%',
    backgroundColor: Colors.seekBar,
    borderRadius: 2,
  },
  thumb: {
    position: 'absolute',
    top: -5,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: Colors.accent,
    marginLeft: -6.5,
  },
  thumbActive: {
    transform: [{ scale: 1.4 }],
    backgroundColor: '#FFFFFF',
  },
  time: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    minWidth: 40,
    textAlign: 'center',
  },
});
