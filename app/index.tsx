import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Platform,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import Colors from '@/constants/colors';
import { usePlayer, VideoItem } from '@/context/PlayerContext';
import { VideoCard } from '@/components/VideoCard';
import { generateId } from '@/utils/srtParser';

type Tab = 'all' | 'recent' | 'favorites';
type SortMode = 'name' | 'date' | 'size' | 'duration';

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const {
    library,
    history,
    favorites,
    currentVideo,
    addToLibrary,
    removeFromLibrary,
    toggleFavorite,
    loadVideo,
    clearHistory,
    getSavedPosition,
    setShowMiniPlayer,
  } = usePlayer();

  const [activeTab, setActiveTab] = useState<Tab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('date');
  const [isAdding, setIsAdding] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 + 80 : insets.bottom + 80;

  async function handleAddVideo() {
    try {
      setIsAdding(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const result = await DocumentPicker.getDocumentAsync({
        type: ['video/*', 'audio/*'],
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      for (const asset of result.assets) {
        const video: VideoItem = {
          id: generateId(),
          name: asset.name.replace(/\.[^.]+$/, ''),
          uri: asset.uri,
          size: asset.size,
          addedAt: Date.now(),
        };
        addToLibrary(video);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Alert.alert('Error', 'Could not pick video files.');
    } finally {
      setIsAdding(false);
    }
  }

  function handlePlayVideo(video: VideoItem) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadVideo(video, getSortedLibrary(), getSortedLibrary().indexOf(video));
    setShowMiniPlayer(false);
    router.push('/player');
  }

  function getSortedLibrary(): VideoItem[] {
    const sorted = [...library];
    switch (sortMode) {
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'date':
        sorted.sort((a, b) => b.addedAt - a.addedAt);
        break;
      case 'size':
        sorted.sort((a, b) => (b.size ?? 0) - (a.size ?? 0));
        break;
      case 'duration':
        sorted.sort((a, b) => (b.duration ?? 0) - (a.duration ?? 0));
        break;
    }
    return sorted;
  }

  const filteredContent = useMemo(() => {
    const q = searchQuery.toLowerCase();

    if (activeTab === 'all') {
      const sorted = getSortedLibrary();
      if (!q) return sorted;
      return sorted.filter((v) => v.name.toLowerCase().includes(q));
    }

    if (activeTab === 'recent') {
      const items = history.map((h) => h.video);
      if (!q) return items;
      return items.filter((v) => v.name.toLowerCase().includes(q));
    }

    if (activeTab === 'favorites') {
      const fav = library.filter((v) => favorites.includes(v.id));
      if (!q) return fav;
      return fav.filter((v) => v.name.toLowerCase().includes(q));
    }

    return [];
  }, [activeTab, library, history, favorites, searchQuery, sortMode]);

  function renderEmpty() {
    if (activeTab === 'all') {
      return (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="video-off-outline" size={56} color={Colors.textDim} />
          <Text style={styles.emptyTitle}>No Videos Yet</Text>
          <Text style={styles.emptyText}>
            Tap the + button to add videos from your device
          </Text>
        </View>
      );
    }
    if (activeTab === 'recent') {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="time-outline" size={56} color={Colors.textDim} />
          <Text style={styles.emptyTitle}>No Recent Videos</Text>
          <Text style={styles.emptyText}>Videos you watch will appear here</Text>
        </View>
      );
    }
    return (
      <View style={styles.emptyState}>
        <Ionicons name="heart-outline" size={56} color={Colors.textDim} />
        <Text style={styles.emptyTitle}>No Favorites</Text>
        <Text style={styles.emptyText}>Heart a video to add it here</Text>
      </View>
    );
  }

  const sortLabels: Record<SortMode, string> = {
    name: 'Name',
    date: 'Date',
    size: 'Size',
    duration: 'Duration',
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.headerTitle}>VidMax</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => {
                setShowSearch(!showSearch);
                if (showSearch) setSearchQuery('');
              }}
              style={styles.iconBtn}
            >
              <Ionicons
                name={showSearch ? 'close' : 'search'}
                size={22}
                color={Colors.textSec}
              />
            </TouchableOpacity>
            {activeTab === 'all' && (
              <TouchableOpacity
                onPress={() => {
                  const modes: SortMode[] = ['date', 'name', 'size', 'duration'];
                  const i = modes.indexOf(sortMode);
                  setSortMode(modes[(i + 1) % modes.length]);
                }}
                style={styles.iconBtn}
              >
                <Ionicons name="funnel-outline" size={20} color={Colors.textSec} />
              </TouchableOpacity>
            )}
            {activeTab === 'recent' && (
              <TouchableOpacity
                onPress={() =>
                  Alert.alert('Clear History', 'Remove all watch history?', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Clear', style: 'destructive', onPress: clearHistory },
                  ])
                }
                style={styles.iconBtn}
              >
                <Ionicons name="trash-outline" size={20} color={Colors.textSec} />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => router.push('/settings')} style={styles.iconBtn}>
              <Ionicons name="settings-outline" size={22} color={Colors.textSec} />
            </TouchableOpacity>
          </View>
        </View>

        {showSearch && (
          <View style={styles.searchBar}>
            <Ionicons name="search" size={16} color={Colors.textDim} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search videos..."
              placeholderTextColor={Colors.textDim}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color={Colors.textDim} />
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.tabs}>
          {(['all', 'recent', 'favorites'] as Tab[]).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => {
                setActiveTab(tab);
                Haptics.selectionAsync();
              }}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab === 'all' ? 'Library' : tab === 'recent' ? 'Recent' : 'Favorites'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeTab === 'all' && library.length > 0 && (
          <View style={styles.sortRow}>
            <Text style={styles.countText}>
              {filteredContent.length} video{filteredContent.length !== 1 ? 's' : ''}
            </Text>
            <TouchableOpacity
              onPress={() => {
                const modes: SortMode[] = ['date', 'name', 'size', 'duration'];
                const i = modes.indexOf(sortMode);
                setSortMode(modes[(i + 1) % modes.length]);
              }}
              style={styles.sortBtn}
            >
              <Ionicons name="swap-vertical-outline" size={14} color={Colors.accent} />
              <Text style={styles.sortText}>Sort: {sortLabels[sortMode]}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <FlatList
        data={filteredContent}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <VideoCard
            video={item}
            isPlaying={currentVideo?.id === item.id}
            isFavorite={favorites.includes(item.id)}
            savedPosition={getSavedPosition(item.id)}
            onPress={() => handlePlayVideo(item)}
            onFavorite={() => {
              toggleFavorite(item.id);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            onDelete={activeTab !== 'recent' ? () => removeFromLibrary(item.id) : undefined}
          />
        )}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: bottomPad },
          filteredContent.length === 0 && styles.listEmpty,
        ]}
        ListEmptyComponent={renderEmpty}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!!filteredContent.length}
      />

      <TouchableOpacity
        style={[styles.fab, { bottom: Platform.OS === 'web' ? 34 + 16 : insets.bottom + 16 }]}
        onPress={handleAddVideo}
        activeOpacity={0.8}
        disabled={isAdding}
      >
        {isAdding ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Ionicons name="add" size={28} color="#fff" />
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  headerTitle: {
    color: Colors.text,
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconBtn: {
    padding: 8,
    borderRadius: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    color: Colors.text,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    padding: 0,
  },
  tabs: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: Colors.surface,
  },
  tabActive: {
    backgroundColor: Colors.accentDim,
  },
  tabText: {
    color: Colors.textSec,
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  tabTextActive: {
    color: Colors.accent,
    fontFamily: 'Inter_600SemiBold',
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  countText: {
    color: Colors.textSec,
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sortText: {
    color: Colors.accent,
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  list: {
    paddingTop: 8,
  },
  listEmpty: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 40,
    paddingVertical: 80,
  },
  emptyTitle: {
    color: Colors.textSec,
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
  },
  emptyText: {
    color: Colors.textDim,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 20,
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
});
