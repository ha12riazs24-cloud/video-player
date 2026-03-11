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
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import Colors from '@/constants/colors';
import { usePlayer } from '@/context/PlayerContext';

const SPEEDS = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
const FONT_SIZES = [12, 14, 16, 18, 20, 24];
const SUB_COLORS = ['#FFFFFF', '#FFFF00', '#00FF7F', '#FF6B6B', '#5B8CFF', '#FF9F40'];
const ACCENT_OPTIONS = [
  { color: '#5B5BD6', label: 'Indigo' },
  { color: '#0A84FF', label: 'Blue' },
  { color: '#30D158', label: 'Green' },
  { color: '#FF375F', label: 'Red' },
  { color: '#FF9F0A', label: 'Orange' },
  { color: '#BF5AF2', label: 'Purple' },
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, library, history, clearHistory } = usePlayer();
  const [showSpeedPicker, setShowSpeedPicker] = useState(false);
  const [showFontPicker, setShowFontPicker] = useState(false);
  const [skipIntroSec, setSkipIntroSec] = useState('5');
  const [skipOutroSec, setSkipOutroSec] = useState('5');

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.sectionBody}>{children}</View>
      </View>
    );
  }

  function RowSwitch({ icon, iconBg, label, sublabel, value, onChange }: {
    icon: string; iconBg: string; label: string; sublabel?: string;
    value: boolean; onChange: () => void;
  }) {
    return (
      <View style={styles.row}>
        <View style={[styles.rowIcon, { backgroundColor: iconBg }]}>
          <Ionicons name={icon as any} size={16} color={Colors.accent} />
        </View>
        <View style={styles.rowContent}>
          <Text style={styles.rowLabel}>{label}</Text>
          {sublabel ? <Text style={styles.rowSub}>{sublabel}</Text> : null}
        </View>
        <Switch
          value={value}
          onValueChange={() => { onChange(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
          trackColor={{ false: Colors.border, true: Colors.accentMid }}
          thumbColor={value ? Colors.accent : '#fff'}
          ios_backgroundColor={Colors.border}
        />
      </View>
    );
  }

  function RowAction({ icon, iconBg, label, sublabel, value, onPress, danger }: {
    icon: string; iconBg: string; label: string; sublabel?: string;
    value?: string; onPress?: () => void; danger?: boolean;
  }) {
    return (
      <TouchableOpacity
        style={styles.row}
        onPress={onPress}
        disabled={!onPress}
        activeOpacity={onPress ? 0.7 : 1}
      >
        <View style={[styles.rowIcon, { backgroundColor: iconBg }]}>
          <Ionicons name={icon as any} size={16} color={danger ? Colors.danger : Colors.accent} />
        </View>
        <View style={styles.rowContent}>
          <Text style={[styles.rowLabel, danger && { color: Colors.danger }]}>{label}</Text>
          {sublabel ? <Text style={styles.rowSub}>{sublabel}</Text> : null}
        </View>
        {value ? <Text style={[styles.rowValue, danger && { color: Colors.danger }]}>{value}</Text> : null}
        {onPress && !danger && <Ionicons name="chevron-forward" size={15} color={Colors.textDim} />}
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={20} color={Colors.textSec} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad + 32 }]}
      >
        <Section title="Playback">
          <RowAction
            icon="speedometer-outline"
            iconBg={Colors.accentDim}
            label="Default Speed"
            value={`${settings.defaultSpeed}×`}
            onPress={() => setShowSpeedPicker(true)}
          />
          <RowSwitch
            icon="play-skip-forward-outline"
            iconBg={Colors.accentDim}
            label="Auto-play Next"
            sublabel="Automatically play next video"
            value={settings.repeatMode === 'all'}
            onChange={() => updateSettings({ repeatMode: settings.repeatMode === 'all' ? 'off' : 'all' })}
          />
          <RowSwitch
            icon="hardware-chip-outline"
            iconBg={Colors.accentDim}
            label="Hardware Decoding"
            sublabel="GPU-accelerated decoding"
            value={settings.hardwareDecoding}
            onChange={() => updateSettings({ hardwareDecoding: !settings.hardwareDecoding })}
          />

          <View style={styles.row}>
            <View style={[styles.rowIcon, { backgroundColor: Colors.accentDim }]}>
              <Ionicons name="play-forward-outline" size={16} color={Colors.accent} />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowLabel}>Skip Intro</Text>
              <Text style={styles.rowSub}>Seconds to skip from start</Text>
            </View>
            <View style={styles.numInputWrap}>
              <TextInput
                style={styles.numInput}
                value={skipIntroSec}
                onChangeText={setSkipIntroSec}
                keyboardType="number-pad"
                maxLength={3}
              />
              <Text style={styles.numInputUnit}>sec</Text>
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.rowIcon, { backgroundColor: Colors.accentDim }]}>
              <Ionicons name="play-back-outline" size={16} color={Colors.accent} />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowLabel}>Skip Outro</Text>
              <Text style={styles.rowSub}>Seconds to skip from end</Text>
            </View>
            <View style={styles.numInputWrap}>
              <TextInput
                style={styles.numInput}
                value={skipOutroSec}
                onChangeText={setSkipOutroSec}
                keyboardType="number-pad"
                maxLength={3}
              />
              <Text style={styles.numInputUnit}>sec</Text>
            </View>
          </View>
        </Section>

        <Section title="Subtitles">
          <RowAction
            icon="text-outline"
            iconBg="#F0FFF4"
            label="Font Size"
            value={`${settings.subtitleSize}pt`}
            onPress={() => setShowFontPicker(true)}
          />
          <View style={[styles.row, { alignItems: 'flex-start', paddingVertical: 14 }]}>
            <View style={[styles.rowIcon, { backgroundColor: '#FFF0F5', marginTop: 2 }]}>
              <Ionicons name="color-palette-outline" size={16} color="#EF4444" />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowLabel}>Text Color</Text>
              <View style={styles.colorGrid}>
                {SUB_COLORS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.colorDot,
                      { backgroundColor: c, borderColor: c === '#FFFFFF' ? Colors.border : 'transparent' },
                      settings.subtitleColor === c && styles.colorDotActive,
                    ]}
                    onPress={() => { updateSettings({ subtitleColor: c }); Haptics.selectionAsync(); }}
                  />
                ))}
              </View>
            </View>
          </View>
          <RowSwitch
            icon="contrast-outline"
            iconBg={Colors.accentDim}
            label="Background Box"
            value={settings.subtitleBg}
            onChange={() => updateSettings({ subtitleBg: !settings.subtitleBg })}
          />
          <RowAction
            icon="arrow-up-circle-outline"
            iconBg={Colors.accentDim}
            label="Position"
            value={settings.subtitlePosition === 'bottom' ? 'Bottom' : 'Top'}
            onPress={() => {
              updateSettings({ subtitlePosition: settings.subtitlePosition === 'bottom' ? 'top' : 'bottom' });
              Haptics.selectionAsync();
            }}
          />
        </Section>

        <Section title="Appearance">
          <View style={[styles.row, { alignItems: 'flex-start', paddingVertical: 14 }]}>
            <View style={[styles.rowIcon, { backgroundColor: '#EEF0FF' }]}>
              <Ionicons name="color-wand-outline" size={16} color={Colors.accent} />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowLabel}>Accent Color</Text>
              <Text style={styles.rowSub}>Choose your preferred theme color</Text>
              <View style={styles.accentGrid}>
                {ACCENT_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.color}
                    style={[styles.accentDot, { backgroundColor: opt.color }]}
                    onPress={() => Haptics.selectionAsync()}
                  >
                    {Colors.accent === opt.color && (
                      <Ionicons name="checkmark" size={14} color="#fff" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        </Section>

        <Section title="Library">
          <RowAction
            icon="film-outline"
            iconBg={Colors.accentDim}
            label="Videos in Library"
            sublabel={`${library.length} item${library.length !== 1 ? 's' : ''} added`}
          />
          <RowAction
            icon="time-outline"
            iconBg={history.length > 0 ? '#FFF0F0' : Colors.accentDim}
            label="Watch History"
            sublabel={history.length > 0 ? `${history.length} entries — tap to clear` : 'No history yet'}
            value={history.length > 0 ? 'Clear' : undefined}
            onPress={history.length > 0 ? () => { clearHistory(); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } : undefined}
            danger={history.length > 0}
          />
        </Section>

        <Section title="About">
          <RowAction icon="videocam-outline" iconBg={Colors.accentDim} label="VidMax Player" sublabel="Version 1.0.0" />
          <RowAction icon="code-slash-outline" iconBg={Colors.accentDim} label="Built with Expo" sublabel="expo-video · expo-router · React Native" />
        </Section>
      </ScrollView>

      <Modal visible={showSpeedPicker} transparent animationType="slide" onRequestClose={() => setShowSpeedPicker(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowSpeedPicker(false)}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Default Speed</Text>
            {SPEEDS.map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.sheetRow, settings.defaultSpeed === s && styles.sheetRowActive]}
                onPress={() => { updateSettings({ defaultSpeed: s }); Haptics.selectionAsync(); setShowSpeedPicker(false); }}
              >
                <Text style={[styles.sheetRowText, settings.defaultSpeed === s && styles.sheetRowTextActive]}>
                  {s === 1.0 ? '1.0× Normal' : `${s}×`}
                </Text>
                {settings.defaultSpeed === s && <Ionicons name="checkmark-circle" size={20} color={Colors.accent} />}
              </TouchableOpacity>
            ))}
            <View style={{ height: 20 }} />
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showFontPicker} transparent animationType="slide" onRequestClose={() => setShowFontPicker(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowFontPicker(false)}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Subtitle Font Size</Text>
            {FONT_SIZES.map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.sheetRow, settings.subtitleSize === s && styles.sheetRowActive]}
                onPress={() => { updateSettings({ subtitleSize: s }); Haptics.selectionAsync(); setShowFontPicker(false); }}
              >
                <Text style={[styles.sheetRowText, settings.subtitleSize === s && styles.sheetRowTextActive, { fontSize: s }]}>
                  {s}pt — Sample Text
                </Text>
                {settings.subtitleSize === s && <Ionicons name="checkmark-circle" size={20} color={Colors.accent} />}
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
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  closeBtn: { padding: 4 },
  headerTitle: { color: Colors.text, fontSize: 18, fontFamily: 'Inter_700Bold' },
  scroll: { paddingTop: 20 },
  section: { marginBottom: 24, paddingHorizontal: 16 },
  sectionTitle: {
    color: Colors.textDim,
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 8,
    paddingLeft: 4,
  },
  sectionBody: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Platform.select({
      ios: { shadowColor: Colors.shadowSm, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 6 },
      android: { elevation: 1 },
      web: { boxShadow: `0 1px 6px ${Colors.shadowSm}` },
    }),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    gap: 12,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowContent: { flex: 1 },
  rowLabel: { color: Colors.text, fontSize: 14, fontFamily: 'Inter_500Medium' },
  rowSub: { color: Colors.textSec, fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  rowValue: { color: Colors.textSec, fontSize: 13, fontFamily: 'Inter_500Medium', marginRight: 4 },
  colorGrid: { flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  colorDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5 },
  colorDotActive: { borderColor: Colors.accent, borderWidth: 2.5 },
  accentGrid: { flexDirection: 'row', gap: 10, marginTop: 10, flexWrap: 'wrap' },
  accentDot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  numInputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.accentDim, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, gap: 4 },
  numInput: { color: Colors.accent, fontSize: 14, fontFamily: 'Inter_700Bold', minWidth: 28, textAlign: 'center', padding: 0 },
  numInputUnit: { color: Colors.accent, fontSize: 12, fontFamily: 'Inter_500Medium' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12 },
  sheetHandle: { width: 36, height: 4, backgroundColor: Colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  sheetTitle: { color: Colors.text, fontSize: 18, fontFamily: 'Inter_700Bold', textAlign: 'center', marginBottom: 16 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 13, paddingHorizontal: 12, borderRadius: 10, marginBottom: 2 },
  sheetRowActive: { backgroundColor: Colors.accentDim },
  sheetRowText: { color: Colors.textSec, fontFamily: 'Inter_500Medium', fontSize: 15 },
  sheetRowTextActive: { color: Colors.accent, fontFamily: 'Inter_700Bold' },
});
