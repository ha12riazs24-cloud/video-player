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
  Modal,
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
type SortMode = 'name' | 'date' | 'size';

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
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlInput, setUrlInput] = useState('');

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 + 90 : insets.bottom + 90;

  async function handleAddFromDevice() {
    setShowAddMenu(false);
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
    } catch {
      Alert.alert('Error', 'Could not pick video files.');
    } finally {
      setIsAdding(false);
    }
  }

  function handleAddUrl() {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('rtmp://')) {
      Alert.alert('Invalid URL', 'Please enter a valid HTTP, HTTPS, or RTMP stream URL.');
      return;
    }
    const name = trimmed.split('/').pop()?.split('?')[0] || 'Network Stream';
    const video: VideoItem = {
      id: generateId(),
      name: name.replace(/\.[^.]+$/, '') || 'Network Stream',
      uri: trimmed,
      addedAt: Date.now(),
    };
    addToLibrary(video);
    setUrlInput('');
    setShowUrlInput(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  const getSortedLibrary = React.useCallback((): VideoItem[] => {
    const sorted = [...library];
    switch (sortMode) {
      case 'name': sorted.sort((a, b) => a.name.localeCompare(b.name)); break;
      case 'date': sorted.sort((a, b) => b.addedAt - a.addedAt); break;
      case 'size': sorted.sort((a, b) => (b.size ?? 0) - (a.size ?? 0)); break;
    }
    return sorted;
  }, [library, sortMode]);

  const handlePlayVideo = React.useCallback((video: VideoItem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const sorted = getSortedLibrary();
    const idx = sorted.findIndex((v) => v.id === video.id);
    loadVideo(video, sorted, idx >= 0 ? idx : 0);
    setShowMiniPlayer(false);
    router.push('/player');
  }, [loadVideo, setShowMiniPlayer, getSortedLibrary]);

  const handleFavorite = React.useCallback((id: string) => {
    toggleFavorite(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [toggleFavorite]);

  const handleDelete = React.useCallback((id: string) => {
    removeFromLibrary(id);
  }, [removeFromLibrary]);

  const renderItem = React.useCallback(({ item }: { item: VideoItem }) => (
    <VideoCard
      video={item}
      isPlaying={currentVideo?.id === item.id}
      isFavorite={favorites.includes(item.id)}
      savedPosition={getSavedPosition(item.id)}
      onPress={() => handlePlayVideo(item)}
      onFavorite={() => handleFavorite(item.id)}
      onDelete={activeTab !== 'recent' ? () => handleDelete(item.id) : undefined}
    />
  ), [currentVideo?.id, favorites, getSavedPosition, handlePlayVideo, handleFavorite, activeTab, handleDelete]);


  const sortedLibrary = useMemo(() => getSortedLibrary(), [getSortedLibrary]);

  const filteredContent = useMemo(() => {
    const q = searchQuery.toLowerCase();
    if (activeTab === 'all') {
      return q ? sortedLibrary.filter((v) => v.name.toLowerCase().includes(q)) : sortedLibrary;
    }
    if (activeTab === 'recent') {
      const items = history.map((h) => h.video);
      return q ? items.filter((v) => v.name.toLowerCase().includes(q)) : items;
    }
    if (activeTab === 'favorites') {
      const fav = library.filter((v) => favorites.includes(v.id));
      return q ? fav.filter((v) => v.name.toLowerCase().includes(q)) : fav;
    }
    return [];
  }, [activeTab, library, history, favorites, searchQuery, sortedLibrary]);

  function renderEmpty() {
    const configs = {
      all: { icon: 'video-plus-outline', title: 'No Videos Yet', text: 'Tap + to add videos from your device or paste a stream URL' },
      recent: { icon: 'history', title: 'No Watch History', text: 'Videos you watch will appear here' },
      favorites: { icon: 'heart-outline', title: 'No Favorites', text: 'Heart a video to save it here' },
    };
    const c = configs[activeTab];
    return (
      <View style={styles.emptyState}>
        <View style={styles.emptyIcon}>
          <MaterialCommunityIcons name={c.icon as any} size={40} color={Colors.accent} />
        </View>
        <Text style={styles.emptyTitle}>{c.title}</Text>
        <Text style={styles.emptyText}>{c.text}</Text>
        {activeTab === 'all' && (
          <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowAddMenu(true)}>
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.emptyBtnText}>Add Video</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  const sortLabels: Record<SortMode, string> = { name: 'Name', date: 'Date Added', size: 'File Size' };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.appName}>VidMax</Text>
            <Text style={styles.appSub}>Player</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => { setShowSearch(!showSearch); if (showSearch) setSearchQuery(''); }}
              style={styles.iconBtn}
            >
              <Ionicons name={showSearch ? 'close' : 'search'} size={20} color={Colors.textSec} />
            </TouchableOpacity>
            {activeTab === 'all' && library.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  const modes: SortMode[] = ['date', 'name', 'size'];
                  const i = modes.indexOf(sortMode);
                  setSortMode(modes[(i + 1) % modes.length]);
                  Haptics.selectionAsync();
                }}
                style={styles.iconBtn}
              >
                <Ionicons name="funnel-outline" size={18} color={Colors.textSec} />
              </TouchableOpacity>
            )}
            {activeTab === 'recent' && history.length > 0 && (
              <TouchableOpacity
                onPress={() => Alert.alert('Clear History', 'Remove all watch history?', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Clear', style: 'destructive', onPress: clearHistory },
                ])}
                style={styles.iconBtn}
              >
                <Ionicons name="trash-outline" size={18} color={Colors.textSec} />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => router.push('/settings')} style={styles.iconBtn}>
              <Ionicons name="settings-outline" size={20} color={Colors.textSec} />
            </TouchableOpacity>
          </View>
        </View>

        {showSearch && (
          <View style={styles.searchBar}>
            <Ionicons name="search" size={15} color={Colors.textDim} />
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

        <View style={styles.tabRow}>
          {(['all', 'recent', 'favorites'] as Tab[]).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => { setActiveTab(tab); Haptics.selectionAsync(); }}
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
              {filteredContent.length} file{filteredContent.length !== 1 ? 's' : ''}
            </Text>
            <TouchableOpacity
              onPress={() => {
                const modes: SortMode[] = ['date', 'name', 'size'];
                const i = modes.indexOf(sortMode);
                setSortMode(modes[(i + 1) % modes.length]);
                Haptics.selectionAsync();
              }}
              style={styles.sortBtn}
            >
              <Ionicons name="swap-vertical" size={13} color={Colors.accent} />
              <Text style={styles.sortText}>{sortLabels[sortMode]}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <FlatList
        data={filteredContent}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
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
        style={[styles.fab, { bottom: Platform.OS === 'web' ? 34 + 20 : insets.bottom + 20 }]}
        onPress={() => { setShowAddMenu(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); }}
        activeOpacity={0.85}
        disabled={isAdding}
      >
        {isAdding ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Ionicons name="add" size={28} color="#fff" />
        )}
      </TouchableOpacity>

      <Modal visible={showAddMenu} transparent animationType="fade" onRequestClose={() => setShowAddMenu(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowAddMenu(false)}>
          <View style={styles.addSheet}>
            <View style={styles.addSheetHandle} />
            <Text style={styles.addSheetTitle}>Add Video</Text>
            <TouchableOpacity style={styles.addOption} onPress={handleAddFromDevice}>
              <View style={[styles.addOptionIcon, { backgroundColor: Colors.accentDim }]}>
                <Ionicons name="phone-portrait-outline" size={22} color={Colors.accent} />
              </View>
              <View style={styles.addOptionInfo}>
                <Text style={styles.addOptionTitle}>From Device</Text>
                <Text style={styles.addOptionSub}>Browse and add local video files</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.textDim} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.addOption} onPress={() => { setShowAddMenu(false); setShowUrlInput(true); }}>
              <View style={[styles.addOptionIcon, { backgroundColor: '#FFF0E8' }]}>
                <Ionicons name="link-outline" size={22} color={Colors.warning} />
              </View>
              <View style={styles.addOptionInfo}>
                <Text style={styles.addOptionTitle}>Stream URL</Text>
                <Text style={styles.addOptionSub}>HTTP, HTTPS, or RTMP stream</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.textDim} />
            </TouchableOpacity>
            <View style={{ height: 20 }} />
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showUrlInput} transparent animationType="slide" onRequestClose={() => setShowUrlInput(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowUrlInput(false)}>
          <View style={styles.urlSheet}>
            <View style={styles.addSheetHandle} />
            <Text style={styles.addSheetTitle}>Stream URL</Text>
            <Text style={styles.urlHint}>Paste an HTTP, HTTPS, or RTMP stream URL</Text>
            <View style={styles.urlInputWrap}>
              <Ionicons name="link" size={16} color={Colors.textDim} />
              <TextInput
                style={styles.urlInput}
                placeholder="https://example.com/video.mp4"
                placeholderTextColor={Colors.textDim}
                value={urlInput}
                onChangeText={setUrlInput}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                autoFocus
              />
            </View>
            <TouchableOpacity
              style={[styles.urlAddBtn, !urlInput.trim() && styles.urlAddBtnDisabled]}
              onPress={handleAddUrl}
              disabled={!urlInput.trim()}
            >
              <Text style={styles.urlAddBtnText}>Add Stream</Text>
            </TouchableOpacity>
            <View style={{ height: 24 }} />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    ...Platform.select({
      ios: { shadowColor: Colors.shadowSm, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8 },
      android: { elevation: 2 },
      web: { boxShadow: `0 2px 8px ${Colors.shadowSm}` },
    }),
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 12,
  },
  appName: {
    color: Colors.text,
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -1,
  },
  appSub: {
    color: Colors.accent,
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginTop: -2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  iconBtn: {
    padding: 8,
    borderRadius: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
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
  tabRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
    backgroundColor: Colors.bg,
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 9,
  },
  tabActive: {
    backgroundColor: Colors.surface,
    ...Platform.select({
      ios: { shadowColor: Colors.shadowSm, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4 },
      android: { elevation: 1 },
      web: { boxShadow: `0 1px 4px ${Colors.shadowSm}` },
    }),
  },
  tabText: {
    color: Colors.textSec,
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  tabTextActive: {
    color: Colors.accent,
    fontFamily: 'Inter_700Bold',
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countText: {
    color: Colors.textDim,
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.accentDim,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  sortText: {
    color: Colors.accent,
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  list: {
    paddingTop: 12,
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
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: Colors.accentDim,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
  },
  emptyText: {
    color: Colors.textSec,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 21,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  emptyBtnText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: Colors.accent, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 12 },
      android: { elevation: 8 },
      web: { boxShadow: `0 6px 20px ${Colors.accent}66` },
    }),
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  addSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  addSheetHandle: {
    width: 36,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  addSheetTitle: {
    color: Colors.text,
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    marginBottom: 16,
  },
  addOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  addOptionIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addOptionInfo: {
    flex: 1,
    gap: 2,
  },
  addOptionTitle: {
    color: Colors.text,
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  addOptionSub: {
    color: Colors.textSec,
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  urlSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  urlHint: {
    color: Colors.textSec,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    marginBottom: 16,
  },
  urlInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
    marginBottom: 16,
  },
  urlInput: {
    flex: 1,
    color: Colors.text,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    padding: 0,
  },
  urlAddBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  urlAddBtnDisabled: {
    opacity: 0.5,
  },
  urlAddBtnText: {
    color: '#fff',
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
  },
});
