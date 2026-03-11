import React, { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  PanResponder,
  Text,
} from 'react-native';
import Colors from '@/constants/colors';
import { formatTime } from '@/utils/srtParser';

interface SeekBarProps {
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  onSeeking?: (seeking: boolean) => void;
}

export function SeekBar({ currentTime, duration, onSeek, onSeeking }: SeekBarProps) {
  const barRef = useRef<View>(null);
  const barWidthRef = useRef(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekPreview, setSeekPreview] = useState(0);

  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;
  const displayTime = isSeeking ? seekPreview : currentTime;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        setIsSeeking(true);
        onSeeking?.(true);
        barRef.current?.measure((_x, _y, width, _h, pageX, _pageY) => {
          barWidthRef.current = width;
          const ratio = Math.max(0, Math.min(1, (evt.nativeEvent.pageX - pageX) / width));
          setSeekPreview(ratio * duration);
        });
      },
      onPanResponderMove: (evt) => {
        barRef.current?.measure((_x, _y, width, _h, pageX, _pageY) => {
          barWidthRef.current = width;
          const ratio = Math.max(0, Math.min(1, (evt.nativeEvent.pageX - pageX) / width));
          setSeekPreview(ratio * duration);
        });
      },
      onPanResponderRelease: (evt) => {
        barRef.current?.measure((_x, _y, width, _h, pageX, _pageY) => {
          const ratio = Math.max(0, Math.min(1, (evt.nativeEvent.pageX - pageX) / width));
          const seekTime = ratio * duration;
          onSeek(seekTime);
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

  const thumbProgress = isSeeking && duration > 0 ? seekPreview / duration : progress;

  return (
    <View style={styles.container}>
      <Text style={styles.time}>{formatTime(displayTime)}</Text>
      <View style={styles.barContainer} ref={barRef} {...panResponder.panHandlers}>
        <View style={styles.track}>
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
      <Text style={styles.time}>{formatTime(duration)}</Text>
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
    backgroundColor: Colors.seekBg,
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
    backgroundColor: '#FFFFFF',
    marginLeft: -6.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  thumbActive: {
    transform: [{ scale: 1.4 }],
  },
  time: {
    color: Colors.textSec,
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    minWidth: 40,
    textAlign: 'center',
  },
});
