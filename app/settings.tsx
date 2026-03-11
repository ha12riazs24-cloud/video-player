import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Modal,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import Colors from '@/constants/colors';
import { usePlayer } from '@/context/PlayerContext';

const SPEEDS = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28];
const SUB_COLORS = ['#FFFFFF', '#FFFF00', '#00FF00', '#FF6B6B', '#7EB7FF', '#FF9F40'];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, library, history, clearHistory } = usePlayer();
  const [showSpeedPicker, setShowSpeedPicker] = useState(false);
  const [showFontPicker, setShowFontPicker] = useState(false);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  function toggle(key: keyof typeof settings) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateSettings({ [key]: !settings[key] } as any);
  }

  function Row({
    icon,
    label,
    sublabel,
    right,
    onPress,
    danger,
  }: {
    icon: string;
    label: string;
    sublabel?: string;
    right?: React.ReactNode;
    onPress?: () => void;
    danger?: boolean;
  }) {
    return (
      <TouchableOpacity
        style={styles.row}
        onPress={onPress}
        disabled={!onPress && !right}
        activeOpacity={onPress ? 0.7 : 1}
      >
        <View style={styles.rowIcon}>
          <Ionicons name={icon as any} size={18} color={danger ? Colors.danger : Colors.accent} />
        </View>
        <View style={styles.rowContent}>
          <Text style={[styles.rowLabel, danger && { color: Colors.danger }]}>{label}</Text>
          {sublabel && <Text style={styles.rowSub}>{sublabel}</Text>}
        </View>
        {right && <View>{right}</View>}
        {onPress && !right && (
          <Ionicons name="chevron-forward" size={16} color={Colors.textDim} />
        )}
      </TouchableOpacity>
    );
  }

  function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.sectionBody}>{children}</View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={22} color={Colors.textSec} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad + 32 }]}
      >
        <Section title="Playback">
          <Row
            icon="speedometer-outline"
            label="Default Speed"
            sublabel={`${settings.defaultSpeed}×`}
            onPress={() => setShowSpeedPicker(true)}
          />
          <Row
            icon="hardware-chip-outline"
            label="Hardware Decoding"
            sublabel="Uses GPU for better performance"
            right={
              <Switch
                value={settings.hardwareDecoding}
                onValueChange={() => toggle('hardwareDecoding')}
                trackColor={{ false: Colors.border, true: Colors.accentDim }}
                thumbColor={settings.hardwareDecoding ? Colors.accent : Colors.textDim}
              />
            }
          />
        </Section>

        <Section title="Subtitles">
          <Row
            icon="text-outline"
            label="Font Size"
            sublabel={`${settings.subtitleSize}pt`}
            onPress={() => setShowFontPicker(true)}
          />
          <Row
            icon="color-palette-outline"
            label="Text Color"
            right={
              <View style={styles.colorRow}>
                {SUB_COLORS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.colorDot,
                      { backgroundColor: c },
                      settings.subtitleColor === c && styles.colorDotActive,
                    ]}
                    onPress={() => {
                      updateSettings({ subtitleColor: c });
                      Haptics.selectionAsync();
                    }}
                  />
                ))}
              </View>
            }
          />
          <Row
            icon="contrast-outline"
            label="Background Shadow"
            right={
              <Switch
                value={settings.subtitleBg}
                onValueChange={() => toggle('subtitleBg')}
                trackColor={{ false: Colors.border, true: Colors.accentDim }}
                thumbColor={settings.subtitleBg ? Colors.accent : Colors.textDim}
              />
            }
          />
          <Row
            icon="arrow-up-outline"
            label="Position"
            sublabel={settings.subtitlePosition === 'bottom' ? 'Bottom' : 'Top'}
            onPress={() => {
              updateSettings({
                subtitlePosition: settings.subtitlePosition === 'bottom' ? 'top' : 'bottom',
              });
              Haptics.selectionAsync();
            }}
          />
        </Section>

        <Section title="Library">
          <Row
            icon="film-outline"
            label="Total Videos"
            sublabel={`${library.length} video${library.length !== 1 ? 's' : ''} in library`}
          />
          <Row
            icon="time-outline"
            label="Watch History"
            sublabel={`${history.length} entries`}
            danger={history.length > 0}
            onPress={
              history.length > 0
                ? () => {
                    clearHistory();
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  }
                : undefined
            }
            right={
              history.length > 0 ? (
                <Text style={styles.clearText}>Clear</Text>
              ) : undefined
            }
          />
        </Section>

        <Section title="About">
          <Row icon="information-circle-outline" label="VidMax Player" sublabel="Version 1.0.0" />
          <Row
            icon="code-slash-outline"
            label="Built with Expo"
            sublabel="expo-video • expo-router"
          />
        </Section>
      </ScrollView>

      <Modal
        visible={showSpeedPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSpeedPicker(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowSpeedPicker(false)}
        >
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Default Speed</Text>
            {SPEEDS.map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.sheetRow, settings.defaultSpeed === s && styles.sheetRowActive]}
                onPress={() => {
                  updateSettings({ defaultSpeed: s });
                  Haptics.selectionAsync();
                  setShowSpeedPicker(false);
                }}
              >
                <Text
                  style={[
                    styles.sheetRowText,
                    settings.defaultSpeed === s && styles.sheetRowTextActive,
                  ]}
                >
                  {s === 1.0 ? '1.0× Normal' : `${s}×`}
                </Text>
                {settings.defaultSpeed === s && (
                  <Ionicons name="checkmark" size={18} color={Colors.accent} />
                )}
              </TouchableOpacity>
            ))}
            <View style={{ height: 20 }} />
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showFontPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFontPicker(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowFontPicker(false)}
        >
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Subtitle Font Size</Text>
            {FONT_SIZES.map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.sheetRow, settings.subtitleSize === s && styles.sheetRowActive]}
                onPress={() => {
                  updateSettings({ subtitleSize: s });
                  Haptics.selectionAsync();
                  setShowFontPicker(false);
                }}
              >
                <Text
                  style={[
                    styles.sheetRowText,
                    settings.subtitleSize === s && styles.sheetRowTextActive,
                    { fontSize: s },
                  ]}
                >
                  {s}pt sample
                </Text>
                {settings.subtitleSize === s && (
                  <Ionicons name="checkmark" size={18} color={Colors.accent} />
                )}
              </TouchableOpacity>
            ))}
            <View style={{ height: 20 }} />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  closeBtn: { padding: 4 },
  headerTitle: { color: Colors.text, fontSize: 18, fontFamily: 'Inter_700Bold' },
  scroll: { paddingTop: 16 },
  section: { marginBottom: 24, paddingHorizontal: 16 },
  sectionTitle: {
    color: Colors.textDim,
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 8,
    paddingLeft: 4,
  },
  sectionBody: { backgroundColor: Colors.card, borderRadius: 14, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    gap: 12,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.accentDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowContent: { flex: 1 },
  rowLabel: { color: Colors.text, fontSize: 14, fontFamily: 'Inter_500Medium' },
  rowSub: { color: Colors.textSec, fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  colorRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  colorDot: { width: 22, height: 22, borderRadius: 11 },
  colorDotActive: { borderWidth: 2, borderColor: '#fff' },
  clearText: { color: Colors.danger, fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  sheetTitle: { color: Colors.text, fontSize: 18, fontFamily: 'Inter_700Bold', textAlign: 'center', marginBottom: 16 },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 8,
    borderRadius: 10,
    marginBottom: 2,
  },
  sheetRowActive: { backgroundColor: Colors.accentDim },
  sheetRowText: { color: Colors.textSec, fontFamily: 'Inter_500Medium', fontSize: 15 },
  sheetRowTextActive: { color: Colors.accent, fontFamily: 'Inter_600SemiBold' },
});
