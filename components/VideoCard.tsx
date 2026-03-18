import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Colors from '@/constants/colors';
import { VideoItem } from '@/context/PlayerContext';
import { formatTime } from '@/utils/srtParser';

interface VideoCardProps {
  video: VideoItem;
  isPlaying?: boolean;
  isFavorite?: boolean;
  savedPosition?: number;
  onPress: () => void;
  onLongPress?: () => void;
  onFavorite?: () => void;
  onDelete?: () => void;
}

function formatFileSize(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function getFileExt(name: string): string {
  const parts = name.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : 'VID';
}

function getExtColor(ext: string): string {
  const map: Record<string, string> = {
    MP4: '#5B5BD6',
    MKV: '#10B981',
    AVI: '#F59E0B',
    MOV: '#EF4444',
    WMV: '#6366F1',
    FLV: '#EC4899',
    WEBM: '#14B8A6',
    MP3: '#8B5CF6',
  };
  return map[ext] || '#6B7280';
}

export const VideoCard = React.memo(function VideoCard({
  video,
  isPlaying,
  isFavorite,
  savedPosition,
  onPress,
  onLongPress,
  onFavorite,
  onDelete,
}: VideoCardProps) {
  const ext = getFileExt(video.name);
  const extColor = getExtColor(ext);
  const progressRatio =
    savedPosition && video.duration && video.duration > 0
      ? Math.min(savedPosition / video.duration, 1)
      : 0;

  function handleDelete() {
    Alert.alert('Remove Video', `Remove "${video.name}" from library?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: onDelete },
    ]);
  }

  return (
    <TouchableOpacity
      style={[styles.card, isPlaying && styles.cardActive]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.75}
    >
      <View style={[styles.thumbnail, { borderColor: extColor + '30' }]}>
        <MaterialCommunityIcons name="movie-play" size={26} color={extColor} />
        <View style={[styles.extBadge, { backgroundColor: extColor + '18' }]}>
          <Text style={[styles.extText, { color: extColor }]}>{ext}</Text>
        </View>
        {isPlaying && (
          <View style={styles.playingRing}>
            <View style={[styles.playingDot, { backgroundColor: Colors.accent }]} />
          </View>
        )}
      </View>

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {video.name}
        </Text>
        <View style={styles.metaRow}>
          {video.duration ? (
            <View style={styles.metaChip}>
              <Ionicons name="time-outline" size={10} color={Colors.textDim} />
              <Text style={styles.metaText}>{formatTime(video.duration)}</Text>
            </View>
          ) : null}
          {video.size ? (
            <View style={styles.metaChip}>
              <Ionicons name="document-outline" size={10} color={Colors.textDim} />
              <Text style={styles.metaText}>{formatFileSize(video.size)}</Text>
            </View>
          ) : null}
          {savedPosition && savedPosition > 5 && video.duration ? (
            <View style={styles.resumeChip}>
              <Text style={styles.resumeText}>Resume</Text>
            </View>
          ) : null}
        </View>
        {progressRatio > 0 && (
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${progressRatio * 100}%`, backgroundColor: extColor },
              ]}
            />
          </View>
        )}
      </View>

      <View style={styles.actions}>
        {onFavorite && (
          <TouchableOpacity onPress={onFavorite} style={styles.actionBtn} hitSlop={12}>
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={20}
              color={isFavorite ? Colors.danger : Colors.textDim}
            />
          </TouchableOpacity>
        )}
        {onDelete && (
          <TouchableOpacity onPress={handleDelete} style={styles.actionBtn} hitSlop={12}>
            <Ionicons name="trash-outline" size={18} color={Colors.textDim} />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}, (prev, next) => {
  // Only re-render if essential props change to avoid re-renders during PlayerContext currentTime updates
  return (
    prev.isPlaying === next.isPlaying &&
    prev.isFavorite === next.isFavorite &&
    prev.savedPosition === next.savedPosition &&
    prev.video.id === next.video.id &&
    prev.video.name === next.video.name &&
    prev.onPress === next.onPress &&
    prev.onFavorite === next.onFavorite &&
    prev.onDelete === next.onDelete
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 14,
    marginHorizontal: 16,
    marginVertical: 5,
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
      web: { boxShadow: `0 2px 12px ${Colors.shadow}` },
    }),
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardActive: {
    borderColor: Colors.accent,
    borderWidth: 1.5,
    backgroundColor: Colors.accentDim,
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  extBadge: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  extText: {
    fontSize: 8,
    fontFamily: 'Inter_700Bold',
  },
  playingRing: {
    position: 'absolute',
    top: 5,
    right: 5,
  },
  playingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  info: {
    flex: 1,
    gap: 6,
  },
  title: {
    color: Colors.text,
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
    color: Colors.textDim,
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
  },
  resumeChip: {
    backgroundColor: Colors.accentDim,
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  resumeText: {
    color: Colors.accent,
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
  },
  progressBar: {
    height: 3,
    backgroundColor: Colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  actions: {
    gap: 6,
    alignItems: 'center',
  },
  actionBtn: {
    padding: 4,
  },
});
