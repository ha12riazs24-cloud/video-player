import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from 'react';
import { useVideoPlayer, VideoPlayer } from 'expo-video';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SubtitleEntry, getCurrentSubtitle, generateId } from '@/utils/srtParser';

export interface VideoItem {
  id: string;
  name: string;
  uri: string;
  size?: number;
  duration?: number;
  addedAt: number;
  thumbnail?: string;
}

export interface WatchHistoryEntry {
  video: VideoItem;
  position: number;
  watchedAt: number;
}

export interface PlayerSettings {
  defaultSpeed: number;
  repeatMode: 'off' | 'one' | 'all';
  shuffle: boolean;
  subtitleSize: number;
  subtitleColor: string;
  subtitleBg: boolean;
  subtitlePosition: 'bottom' | 'top';
  hardwareDecoding: boolean;
}

const DEFAULT_SETTINGS: PlayerSettings = {
  defaultSpeed: 1.0,
  repeatMode: 'off',
  shuffle: false,
  subtitleSize: 16,
  subtitleColor: '#FFFFFF',
  subtitleBg: true,
  subtitlePosition: 'bottom',
  hardwareDecoding: true,
};

interface PlayerContextType {
  player: VideoPlayer;
  currentVideo: VideoItem | null;
  queue: VideoItem[];
  queueIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  playbackRate: number;
  isLoading: boolean;
  subtitles: SubtitleEntry[];
  currentSubtitle: SubtitleEntry | null;
  subtitleDelay: number;
  library: VideoItem[];
  history: WatchHistoryEntry[];
  favorites: string[];
  settings: PlayerSettings;
  showMiniPlayer: boolean;
  loadVideo: (video: VideoItem, queueList?: VideoItem[], idx?: number) => void;
  togglePlayPause: () => void;
  seekTo: (time: number) => void;
  setVolume: (v: number) => void;
  setPlaybackRate: (rate: number) => void;
  skipForward: (seconds?: number) => void;
  skipBackward: (seconds?: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  toggleRepeat: () => void;
  toggleShuffle: () => void;
  loadSubtitles: (entries: SubtitleEntry[]) => void;
  setSubtitleDelay: (delay: number) => void;
  addToLibrary: (video: VideoItem) => void;
  removeFromLibrary: (id: string) => void;
  toggleFavorite: (id: string) => void;
  updateSettings: (s: Partial<PlayerSettings>) => void;
  clearHistory: () => void;
  setShowMiniPlayer: (show: boolean) => void;
  getSavedPosition: (id: string) => number;
}

const PlayerContext = createContext<PlayerContextType | null>(null);

const STORAGE_KEYS = {
  LIBRARY: '@vidmax/library',
  HISTORY: '@vidmax/history',
  FAVORITES: '@vidmax/favorites',
  POSITIONS: '@vidmax/positions',
  SETTINGS: '@vidmax/settings',
};

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [currentVideo, setCurrentVideo] = useState<VideoItem | null>(null);
  const [queue, setQueue] = useState<VideoItem[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [subtitles, setSubtitles] = useState<SubtitleEntry[]>([]);
  const [currentSubtitle, setCurrentSubtitle] = useState<SubtitleEntry | null>(null);
  const [subtitleDelay, setSubtitleDelayState] = useState(0);
  const [library, setLibrary] = useState<VideoItem[]>([]);
  const [history, setHistory] = useState<WatchHistoryEntry[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [settings, setSettings] = useState<PlayerSettings>(DEFAULT_SETTINGS);
  const [showMiniPlayer, setShowMiniPlayer] = useState(false);
  const savedPositionsRef = useRef<Record<string, number>>({});
  const queueRef = useRef<VideoItem[]>([]);
  const queueIndexRef = useRef(0);
  const settingsRef = useRef<PlayerSettings>(DEFAULT_SETTINGS);
  const currentVideoRef = useRef<VideoItem | null>(null);
  const subtitlesRef = useRef<SubtitleEntry[]>([]);
  const subtitleDelayRef = useRef(0);

  const player = useVideoPlayer(null as any, (p) => {
    p.loop = false;
    p.playbackRate = 1.0;
    p.volume = 1.0;
    p.muted = false;
  });

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  useEffect(() => {
    queueIndexRef.current = queueIndex;
  }, [queueIndex]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    currentVideoRef.current = currentVideo;
  }, [currentVideo]);

  useEffect(() => {
    subtitlesRef.current = subtitles;
  }, [subtitles]);

  useEffect(() => {
    subtitleDelayRef.current = subtitleDelay;
  }, [subtitleDelay]);

  useEffect(() => {
    if (!player) return;

    const sub1 = player.addListener('playingChange', (payload: any) => {
      setIsPlaying(payload?.isPlaying ?? false);
    });

    const sub2 = player.addListener('statusChange', (payload: any) => {
      const status = payload?.status ?? payload?.player?.status;
      setIsLoading(status === 'loading');
      if (status === 'readyToPlay') {
        try {
          setDuration(player.duration ?? 0);
        } catch {}
      }
    });

    const sub3 = player.addListener('timeUpdate', (payload: any) => {
      const ct = payload?.currentTime ?? 0;
      setCurrentTime(ct);
      if (subtitlesRef.current.length > 0) {
        const sub = getCurrentSubtitle(subtitlesRef.current, ct, subtitleDelayRef.current);
        setCurrentSubtitle(sub);
      }
      if (currentVideoRef.current && ct > 0) {
        savedPositionsRef.current[currentVideoRef.current.id] = ct;
      }
    });

    const sub4 = player.addListener('playToEnd', () => {
      const { repeatMode, shuffle } = settingsRef.current;
      const q = queueRef.current;
      const qi = queueIndexRef.current;
      if (repeatMode === 'one') {
        try { player.replay(); } catch { try { player.currentTime = 0; player.play(); } catch {} }
      } else if (repeatMode === 'all' || shuffle) {
        handleAutoNext();
      } else if (qi < q.length - 1) {
        handleAutoNext();
      } else {
        setIsPlaying(false);
      }
    });

    return () => {
      try { sub1?.remove?.(); } catch {}
      try { sub2?.remove?.(); } catch {}
      try { sub3?.remove?.(); } catch {}
      try { sub4?.remove?.(); } catch {}
    };
  }, [player]);

  useEffect(() => {
    loadPersistedData();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      persistPositions();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  async function loadPersistedData() {
    try {
      const [lib, hist, favs, pos, sett] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.LIBRARY),
        AsyncStorage.getItem(STORAGE_KEYS.HISTORY),
        AsyncStorage.getItem(STORAGE_KEYS.FAVORITES),
        AsyncStorage.getItem(STORAGE_KEYS.POSITIONS),
        AsyncStorage.getItem(STORAGE_KEYS.SETTINGS),
      ]);
      if (lib) setLibrary(JSON.parse(lib));
      if (hist) setHistory(JSON.parse(hist));
      if (favs) setFavorites(JSON.parse(favs));
      if (pos) savedPositionsRef.current = JSON.parse(pos);
      if (sett) {
        const parsed = { ...DEFAULT_SETTINGS, ...JSON.parse(sett) };
        setSettings(parsed);
        settingsRef.current = parsed;
      }
    } catch {}
  }

  async function persistPositions() {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.POSITIONS,
        JSON.stringify(savedPositionsRef.current)
      );
    } catch {}
  }

  const getSavedPosition = useCallback((id: string): number => {
    return savedPositionsRef.current[id] ?? 0;
  }, []);

  const handleAutoNext = useCallback(() => {
    const q = queueRef.current;
    const qi = queueIndexRef.current;
    const { shuffle } = settingsRef.current;
    if (q.length === 0) return;
    const nextIdx = shuffle ? Math.floor(Math.random() * q.length) : (qi + 1) % q.length;
    const nextVideo = q[nextIdx];
    if (!nextVideo) return;
    setQueueIndex(nextIdx);
    setCurrentVideo(nextVideo);
    try { player.replace({ uri: nextVideo.uri }); player.play(); } catch {}
    addHistoryEntry(nextVideo);
  }, [player, addHistoryEntry]);

  const addHistoryEntry = useCallback((video: VideoItem) => {
    setHistory((prev) => {
      const filtered = prev.filter((h) => h.video.id !== video.id);
      const newEntry: WatchHistoryEntry = { video, position: 0, watchedAt: Date.now() };
      const updated = [newEntry, ...filtered].slice(0, 50);
      AsyncStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const loadVideo = useCallback((video: VideoItem, queueList?: VideoItem[], idx?: number) => {
    const newQueue = queueList ?? [video];
    const newIdx = idx ?? 0;

    setCurrentVideo(video);
    setQueue(newQueue);
    setQueueIndex(newIdx);
    setSubtitles([]);
    setCurrentSubtitle(null);
    setSubtitleDelayState(0);
    setShowMiniPlayer(true);

    try {
      player.replace({ uri: video.uri });
    } catch {}

    const savedPos = savedPositionsRef.current[video.id];
    if (savedPos && savedPos > 5) {
      setTimeout(() => {
        try { player.currentTime = savedPos; } catch {}
      }, 800);
    }

    try { player.play(); } catch {}
    addHistoryEntry(video);
  }, [player, addHistoryEntry]);

  const togglePlayPause = useCallback(() => {
    try {
      if (player.playing) { player.pause(); } else { player.play(); }
    } catch {}
  }, [player]);

  const seekTo = useCallback((time: number) => {
    try { player.currentTime = Math.max(0, Math.min(time, duration)); } catch {}
  }, [player, duration]);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    try { player.volume = clamped; } catch {}
  }, [player]);

  const setPlaybackRate = useCallback((rate: number) => {
    setPlaybackRateState(rate);
    try { player.playbackRate = rate; } catch {}
  }, [player]);

  const skipForward = useCallback((seconds = 10) => { seekTo(currentTime + seconds); }, [seekTo, currentTime]);
  const skipBackward = useCallback((seconds = 10) => { seekTo(currentTime - seconds); }, [seekTo, currentTime]);

  const nextTrack = useCallback(() => {
    const q = queueRef.current;
    const qi = queueIndexRef.current;
    if (q.length === 0) return;
    const nextIdx = settingsRef.current.shuffle
      ? Math.floor(Math.random() * q.length)
      : (qi + 1) % q.length;
    const next = q[nextIdx];
    if (!next) return;
    setQueueIndex(nextIdx);
    setCurrentVideo(next);
    try { player.replace({ uri: next.uri }); player.play(); } catch {}
    addHistoryEntry(next);
  }, [player, addHistoryEntry]);

  const prevTrack = useCallback(() => {
    if (currentTime > 3) { seekTo(0); return; }
    const q = queueRef.current;
    const qi = queueIndexRef.current;
    if (q.length === 0) return;
    const prevIdx = qi === 0 ? q.length - 1 : qi - 1;
    const prev = q[prevIdx];
    if (!prev) return;
    setQueueIndex(prevIdx);
    setCurrentVideo(prev);
    try { player.replace({ uri: prev.uri }); player.play(); } catch {}
    addHistoryEntry(prev);
  }, [player, currentTime, seekTo, addHistoryEntry]);

  const updateSettings = useCallback((s: Partial<PlayerSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...s };
      settingsRef.current = updated;
      AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const toggleRepeat = useCallback(() => {
    const modes: Array<'off' | 'one' | 'all'> = ['off', 'one', 'all'];
    const current = modes.indexOf(settings.repeatMode);
    updateSettings({ repeatMode: modes[(current + 1) % modes.length] });
  }, [settings.repeatMode, updateSettings]);

  const toggleShuffle = useCallback(() => {
    updateSettings({ shuffle: !settings.shuffle });
  }, [settings.shuffle, updateSettings]);

  const loadSubtitles = useCallback((entries: SubtitleEntry[]) => {
    setSubtitles(entries);
    setCurrentSubtitle(null);
    setSubtitleDelayState(0);
  }, []);

  const setSubtitleDelay = useCallback((delay: number) => {
    setSubtitleDelayState(delay);
  }, []);

  const addToLibrary = useCallback((video: VideoItem) => {
    setLibrary((prev) => {
      if (prev.find((v) => v.id === video.id)) return prev;
      const updated = [video, ...prev];
      AsyncStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const removeFromLibrary = useCallback((id: string) => {
    setLibrary((prev) => {
      const updated = prev.filter((v) => v.id !== id);
      AsyncStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const updated = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
      AsyncStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    AsyncStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify([])).catch(() => {});
  }, []);

  const contextValue = useMemo(() => ({
    player,
    currentVideo,
    queue,
    queueIndex,
    isPlaying,
    currentTime,
    duration,
    volume,
    playbackRate,
    isLoading,
    subtitles,
    currentSubtitle,
    subtitleDelay,
    library,
    history,
    favorites,
    settings,
    showMiniPlayer,
    loadVideo,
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
    addToLibrary,
    removeFromLibrary,
    toggleFavorite,
    updateSettings,
    clearHistory,
    setShowMiniPlayer,
    getSavedPosition,
  }), [
    player,
    currentVideo,
    queue,
    queueIndex,
    isPlaying,
    currentTime,
    duration,
    volume,
    playbackRate,
    isLoading,
    subtitles,
    currentSubtitle,
    subtitleDelay,
    library,
    history,
    favorites,
    settings,
    showMiniPlayer,
    loadVideo,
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
    addToLibrary,
    removeFromLibrary,
    toggleFavorite,
    updateSettings,
    clearHistory,
    setShowMiniPlayer,
    getSavedPosition,
  ]);

  return (
    <PlayerContext.Provider value={contextValue}>
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
}
