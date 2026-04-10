import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { SubtitleEntry } from '@/utils/srtParser';
import { PlayerSettings } from '@/context/PlayerContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface SubtitleOverlayProps {
  subtitle: SubtitleEntry | null;
  settings: PlayerSettings;
  bottomOffset?: number;
}

export const SubtitleOverlay = React.memo(function SubtitleOverlay({ subtitle, settings, bottomOffset = 60 }: SubtitleOverlayProps) {
  const insets = useSafeAreaInsets();

  if (!subtitle) return null;

  const position = settings.subtitlePosition === 'top'
    ? { top: insets.top + 80 }
    : { bottom: bottomOffset + insets.bottom };

  return (
    <View style={[styles.container, position, { pointerEvents: 'none' } as any]}>
      <Text
        style={[
          styles.text,
          {
            fontSize: settings.subtitleSize,
            color: settings.subtitleColor,
            backgroundColor: settings.subtitleBg ? 'rgba(0,0,0,0.7)' : 'transparent',
          },
        ]}
      >
        {subtitle.text}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 10,
  },
  text: {
    textAlign: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    lineHeight: 22,
    fontFamily: 'Inter_400Regular',
    overflow: 'hidden',
  },
});
