import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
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
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function getFileExt(name: string): string {
  const parts = name.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : 'VIDEO';
}

export function VideoCard({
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
      <View style={styles.thumbnail}>
        <MaterialCommunityIcons name="video" size={30} color={Colors.accent} />
        <View style={styles.extBadge}>
          <Text style={styles.extText}>{ext}</Text>
        </View>
        {isPlaying && (
          <View style={styles.playingBadge}>
            <Ionicons name="musical-notes" size={10} color="#fff" />
          </View>
        )}
      </View>

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {video.name}
        </Text>
        <View style={styles.meta}>
          {video.duration ? (
            <Text style={styles.metaText}>{formatTime(video.duration)}</Text>
          ) : null}
          {video.size ? (
            <Text style={styles.metaText}>{formatFileSize(video.size)}</Text>
          ) : null}
          {savedPosition && savedPosition > 5 && video.duration ? (
            <View style={styles.resumeBadge}>
              <Text style={styles.resumeText}>Resume</Text>
            </View>
          ) : null}
        </View>
        {progressRatio > 0 && (
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progressRatio * 100}%` }]} />
          </View>
        )}
      </View>

      <View style={styles.actions}>
        {onFavorite && (
          <TouchableOpacity onPress={onFavorite} style={styles.actionBtn} hitSlop={10}>
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={20}
              color={isFavorite ? Colors.danger : Colors.textDim}
            />
          </TouchableOpacity>
        )}
        {onDelete && (
          <TouchableOpacity onPress={handleDelete} style={styles.actionBtn} hitSlop={10}>
            <Ionicons name="trash-outline" size={18} color={Colors.textDim} />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 12,
    marginHorizontal: 16,
    marginVertical: 4,
    gap: 12,
  },
  cardActive: {
    borderWidth: 1,
    borderColor: Colors.accent,
    backgroundColor: Colors.surfaceAlt,
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  extBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: Colors.accentDim,
    borderRadius: 3,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  extText: {
    color: Colors.accent,
    fontSize: 8,
    fontFamily: 'Inter_700Bold',
  },
  playingBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: Colors.accent,
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: Colors.text,
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    lineHeight: 20,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  metaText: {
    color: Colors.textSec,
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  resumeBadge: {
    backgroundColor: Colors.accentDim,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  resumeText: {
    color: Colors.accent,
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
  },
  progressBar: {
    height: 2,
    backgroundColor: Colors.border,
    borderRadius: 1,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: 1,
  },
  actions: {
    gap: 8,
    alignItems: 'center',
  },
  actionBtn: {
    padding: 4,
  },
});
