import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';

type UserRole = 'admin' | 'user' | 'guest';

type AuthProfile = {
  id: string;
  fullName: string;
  email: string;
  role: 'admin' | 'user';
  memberId: string;
  city: string;
};

type Book = {
  id: number;
  title: string;
  author: string;
  publisher: string;
  year: number;
  pages: number;
  rating: string;
  format: 'E-book' | 'Buku fisik';
  category: string;
  available: boolean;
  availableCopies?: number;
  description: string;
  progress?: number;
  chapter?: number;
  color: string;
  ink: string;
};

type BookForm = {
  title: string;
  author: string;
  publisher: string;
  year: string;
  pages: string;
  rating: string;
  format: 'E-book' | 'Buku fisik';
  category: string;
  available: boolean;
  description: string;
  color: string;
  ink: string;
};

type LoanRecord = {
  id: string;
  bookId: number;
  title: string;
  author: string;
  format: 'E-book' | 'Buku fisik';
  durationDays: number;
  borrowedAt: string;
  dueDate: string;
  returnedAt?: string;
  status: 'Dipinjam' | 'Dikembalikan';
};

type ReaderTheme = 'sepia' | 'light' | 'dark';
type ReaderFontSize = 'small' | 'medium' | 'large';
type SortOption = 'Relevan' | 'Terbaru' | 'Judul A–Z' | 'Rating tertinggi';

type Page =
  | 'home'
  | 'explore'
  | 'search'
  | 'collection'
  | 'profile'
  | 'detail'
  | 'confirm'
  | 'reader'
  | 'history'
  | 'loans'
  | 'settings'
  | 'category'
  | 'manageBooks';

type Theme = {
  blue: string;
  blue2: string;
  ink: string;
  muted: string;
  line: string;
  bg: string;
  card: string;
  pale: string;
  green: string;
  greenInk: string;
  gold: string;
  warnBg: string;
  danger: string;
  dangerBg: string;
  inputBg: string;
  segmentBg: string;
};

const lightTheme: Theme = {
  blue: '#3448A8',
  blue2: '#253B91',
  ink: '#17234A',
  muted: '#6E7791',
  line: '#E2E6EF',
  bg: '#F8F7F2',
  card: '#FFFFFF',
  pale: '#F1F4FC',
  green: '#E8F6F1',
  greenInk: '#248A6E',
  gold: '#D89B43',
  warnBg: '#FFF3E6',
  danger: '#C64B4B',
  dangerBg: '#FCEEEE',
  inputBg: '#FFFFFF',
  segmentBg: '#ECEEF4',
};

const darkTheme: Theme = {
  blue: '#5B74E8',
  blue2: '#2B3E94',
  ink: '#F1F4FC',
  muted: '#A1AAC4',
  line: '#2D354C',
  bg: '#141824',
  card: '#1D2333',
  pale: '#252C42',
  green: '#1B362F',
  greenInk: '#59C7A7',
  gold: '#E7B05C',
  warnBg: '#362B1D',
  danger: '#EE7B7B',
  dangerBg: '#3A2126',
  inputBg: '#232A3E',
  segmentBg: '#252C42',
};

const STORAGE_KEY = 'tulib-state-v2';
const LEGACY_STORAGE_KEY = 'tulib-state';

const emptyBookForm: BookForm = {
  title: '',
  author: '',
  publisher: '',
  year: '',
  pages: '',
  rating: '4.5',
  format: 'E-book',
  category: 'Kota & Masyarakat',
  available: true,
  description: '',
  color: '#3448A8',
  ink: '#FFFFFF',
};

const seed: Book[] = [
  {
    id: 1,
    title: 'Membaca Kota',
    author: 'Nadia Pratama',
    publisher: 'Penerbit Sumbu',
    year: 2024,
    pages: 180,
    rating: '4.8',
    format: 'E-book',
    category: 'Kota & Masyarakat',
    available: true,
    availableCopies: 1,
    description:
      'Sebuah perjalanan memahami kota melalui ruang, manusia, dan cerita yang membentuk kehidupan sehari-hari. Buku ini mengajak pembaca melihat kembali hubungan antara ruang publik, ingatan, dan pengalaman warga.',
    progress: 42,
    chapter: 4,
    color: '#3448A8',
    ink: '#FFFFFF',
  },
  {
    id: 2,
    title: 'Laut yang Teduh',
    author: 'Aruna Maheswari',
    publisher: 'Penerbit Samudra',
    year: 2023,
    pages: 128,
    rating: '4.7',
    format: 'E-book',
    category: 'Iklim & Lingkungan',
    available: true,
    availableCopies: 1,
    description:
      'Sebuah bacaan simulasi yang mengajak pembaca melihat hubungan antara ruang, ingatan, dan kehidupan sehari-hari melalui sudut pandang yang hangat dan reflektif.',
    color: '#B8DCE5',
    ink: '#244A68',
  },
  {
    id: 3,
    title: 'Merawat Bumi Bersama',
    author: 'Dimas Arya',
    publisher: 'Ruang Aksara',
    year: 2025,
    pages: 212,
    rating: '4.9',
    format: 'Buku fisik',
    category: 'Iklim & Lingkungan',
    available: false,
    availableCopies: 0,
    description:
      'Gagasan sederhana tentang keberlanjutan, lingkungan, dan langkah kecil yang dapat dilakukan bersama.',
    color: '#D9E9DE',
    ink: '#285B4B',
  },
  {
    id: 4,
    title: 'Ruang untuk Bertumbuh',
    author: 'Sekar Anindya',
    publisher: 'Pustaka Nusa',
    year: 2022,
    pages: 196,
    rating: '4.6',
    format: 'E-book',
    category: 'Karier & Keterampilan',
    available: true,
    availableCopies: 1,
    description:
      'Panduan reflektif untuk mengenali potensi, mengembangkan keterampilan, dan merancang perjalanan karier.',
    color: '#F4D9C9',
    ink: '#794B3A',
  },
  {
    id: 5,
    title: 'Jejak Nusantara',
    author: 'Bagas Wicaksono',
    publisher: 'Penerbit Sumbu',
    year: 2021,
    pages: 240,
    rating: '4.5',
    format: 'Buku fisik',
    category: 'Sejarah Nusantara',
    available: true,
    availableCopies: 1,
    description:
      'Kisah-kisah sejarah Nusantara yang disajikan melalui tempat, tokoh, dan jejak kebudayaan.',
    color: '#D8D4EA',
    ink: '#49416E',
  },
  {
    id: 6,
    title: 'Kota dan Ingatan',
    author: 'Nadia Pratama',
    publisher: 'Penerbit Sumbu',
    year: 2025,
    pages: 164,
    rating: '4.8',
    format: 'E-book',
    category: 'Kota & Masyarakat',
    available: true,
    availableCopies: 1,
    description:
      'Catatan tentang bagaimana manusia membangun hubungan emosional dengan ruang kota.',
    color: '#E9D9A9',
    ink: '#65552D',
  },
];

const categoryMeta: [string, string, string, string][] = [
  ['Kota & Masyarakat', 'city-variant-outline', '#EAF0FA', '#3448A8'],
  ['Iklim & Lingkungan', 'leaf', '#EAF5F0', '#4B9B7E'],
  ['Karier & Keterampilan', 'star-outline', '#FFF0E9', '#D77959'],
  ['Sejarah Nusantara', 'history', '#F1ECFA', '#8B6CC0'],
];

const CHAPTER_LIST = [
  'Bab 1 · Awal perjalanan',
  'Bab 2 · Jalan pulang',
  'Bab 3 · Ruang publik',
  'Bab 4 · Ruang yang kita bagi',
  'Bab 5 · Catatan tepi jalan',
  'Bab 6 · Cahaya senja',
  'Bab 7 · Percakapan warga',
  'Bab 8 · Jejak waktu',
  'Bab 9 · Harapan baru',
  'Bab 10 · Penutup',
];

function mapRowToBook(b: any): Book {
  const available = b.available === true || b.available === 1;
  return {
    id: Number(b.id),
    title: String(b.title ?? 'Tanpa judul'),
    author: String(b.author ?? 'Penulis tidak diketahui'),
    publisher: String(b.publisher ?? '-'),
    year: Number(b.year ?? b.publication_year ?? 0),
    pages: Number(b.pages ?? 0),
    rating: String(b.rating ?? '0'),
    format: b.format === 'Buku fisik' ? 'Buku fisik' : 'E-book',
    category: String(b.category ?? 'Umum'),
    available,
    availableCopies:
      b.available_copies !== undefined && b.available_copies !== null
        ? Number(b.available_copies)
        : available
          ? 1
          : 0,
    description: String(b.description ?? ''),
    color: String(b.color ?? '#3448A8'),
    ink: String(b.ink ?? '#FFFFFF'),
  };
}

function formatSupabaseError(error: any, fallback: string): string {
  const message = String(error?.message ?? '').trim();
  const lower = message.toLowerCase();

  if (lower.includes('row-level security')) {
    return `${message}\n\nAkses ditolak: hanya akun dengan role Admin yang diizinkan mengelola katalog buku. Pastikan akun Anda ber-role admin dan script supabase-auth-rbac.sql sudah dijalankan di Supabase.`;
  }

  if (lower.includes('permission denied')) {
    return `${message}\n\nIzin database belum aktif di Supabase. Jalankan SQL dari file supabase-auth-rbac.sql di SQL Editor Supabase.`;
  }

  return message || fallback;
}

function formatAuthError(error: any, fallback: string): string {
  const message = String(error?.message ?? '').trim();
  const lower = message.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'Email atau kata sandi salah.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Cek inbox email Anda atau nonaktifkan "Confirm email" di Supabase → Authentication → Providers → Email.';
  }
  if (lower.includes('user already registered')) {
    return 'Email ini sudah terdaftar. Silakan masuk menggunakan tab Masuk.';
  }
  if (lower.includes('password should be at least')) {
    return 'Kata sandi minimal 6 karakter.';
  }
  if (lower.includes('email rate limit exceeded') || lower.includes('rate limit')) {
    return 'Batas pengiriman email Supabase tercapai (rate limit). Nonaktifkan "Confirm email" di Supabase → Authentication → Providers → Email, atau buat akun langsung di Authentication → Users → Add user.';
  }
  if (lower.includes('unable to validate email')) {
    return 'Format email tidak valid.';
  }

  return message || fallback;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDateID(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function addDaysISO(days: number): { borrowedAt: string; dueDate: string } {
  const now = new Date();
  const due = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  return {
    borrowedAt: now.toISOString(),
    dueDate: due.toISOString(),
  };
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  scrollWrap: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  content: { paddingTop: 10, paddingBottom: 32, gap: 14 },

  topBrand: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  brandSub: { fontSize: 8, letterSpacing: 1.1 },

  avatar: {
    width: 34,
    height: 34,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 10, fontWeight: '700' },

  eyebrow: {
    fontSize: 9,
    letterSpacing: 1.3,
    fontWeight: '700',
    marginTop: 2,
  },
  heroTitle: {
    fontFamily: 'serif',
    marginTop: -6,
  },

  searchBox: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  searchPlaceholder: { fontSize: 12, flex: 1 },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 8 },

  feature: {
    borderRadius: 17,
    padding: 18,
    overflow: 'hidden',
    minHeight: 132,
    justifyContent: 'center',
    gap: 4,
  },
  featureEyebrow: { fontSize: 8, color: '#DCE3FF', letterSpacing: 1, fontWeight: '700' },
  featureTitle: {
    fontSize: 18,
    lineHeight: 22,
    fontFamily: 'serif',
    color: 'white',
    fontWeight: '600',
    maxWidth: '78%',
  },
  featureSub: { fontSize: 10, color: '#DCE3FF', maxWidth: '78%' },
  featureLink: { fontSize: 10, color: 'white', fontWeight: '700', marginTop: 6 },
  featureShape1: {
    position: 'absolute',
    right: 16,
    top: 16,
    width: 46,
    height: 84,
    backgroundColor: '#E9D9A9',
    borderRadius: 7,
    transform: [{ rotate: '-10deg' }],
  },
  featureShape2: {
    position: 'absolute',
    right: -2,
    top: 12,
    width: 30,
    height: 74,
    backgroundColor: '#E59B78',
    borderRadius: 7,
    transform: [{ rotate: '8deg' }],
  },

  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  link: { fontSize: 11, fontWeight: '600' },

  continueCard: {
    borderWidth: 1,
    borderRadius: 15,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  cover: {
    borderRadius: 6,
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
    padding: 8,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#25345D',
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: { width: 1, height: 2 },
  },
  coverMark: {
    position: 'absolute',
    top: '22%',
    left: '12%',
    width: 26,
    height: 26,
    borderWidth: 1,
    borderRadius: 16,
  },
  coverSmall: { fontSize: 5, letterSpacing: 0.7, marginBottom: 4, fontWeight: '700' },
  coverTitle: { fontFamily: 'serif', fontWeight: '600', lineHeight: 15 },
  coverAuthor: { fontSize: 7, marginTop: 4 },

  bookTitle: { fontSize: 12, fontWeight: '700' },
  muted: { fontSize: 10 },
  tiny: { fontSize: 9 },

  progressTrack: {
    height: 4,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: { height: 4, borderRadius: 4 },

  bottomOuter: {
    borderTopWidth: 1,
    width: '100%',
  },
  bottom: {
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 8,
  },
  navItem: { alignItems: 'center', gap: 3, flex: 1 },
  navText: { fontSize: 10 },

  iconButton: {
    width: 36,
    height: 36,
    borderWidth: 1,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4, minHeight: 42 },
  headerTitle: { fontSize: 17, fontWeight: '700' },
  headerSub: { fontSize: 10, marginTop: 2 },

  exploreBanner: {
    minHeight: 145,
    borderRadius: 16,
    backgroundColor: '#25334F',
    padding: 18,
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  exploreTitle: { fontSize: 21, lineHeight: 25, fontFamily: 'serif', color: 'white' },
  whitePill: {
    alignSelf: 'flex-start',
    backgroundColor: 'white',
    color: '#3448A8',
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    overflow: 'hidden',
  },

  categoryRow: {
    minHeight: 60,
    borderWidth: 1,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    gap: 12,
  },
  categoryIcon: { width: 40, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },

  chipRow: { flexDirection: 'row', gap: 7, alignItems: 'center', flexWrap: 'wrap' },
  chip: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    overflow: 'hidden',
  },
  filterButton: {
    marginLeft: 'auto',
    minWidth: 38,
    height: 34,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },

  bookRow: {
    flexDirection: 'row',
    gap: 12,
    padding: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  smallButton: {
    borderRadius: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  smallButtonText: { fontSize: 10, color: 'white', fontWeight: '700' },
  emptyBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 22,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: { fontSize: 11, textAlign: 'center', lineHeight: 17 },

  segment: { height: 42, borderRadius: 11, padding: 3, flexDirection: 'row' },
  segmentItem: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  segmentActive: { elevation: 1 },
  segmentText: { fontSize: 11, fontWeight: '600' },

  notice: { borderRadius: 12, padding: 12, flexDirection: 'row', gap: 10, alignItems: 'center' },
  profileCard: {
    borderWidth: 1,
    borderRadius: 15,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  memberCard: {
    backgroundColor: '#30449C',
    minHeight: 116,
    borderRadius: 15,
    padding: 16,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  memberName: { fontFamily: 'serif', fontSize: 18, color: 'white' },
  tinyWhite: { fontSize: 9, color: '#DCE3FF' },
  menuRow: {
    minHeight: 52,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 4,
  },

  detailTop: { flexDirection: 'row', gap: 15, alignItems: 'center', marginVertical: 6 },
  detailTitle: { fontSize: 21, lineHeight: 25, fontFamily: 'serif' },
  availability: {
    borderRadius: 13,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 4,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  primaryButton: {
    height: 44,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  primaryText: { fontSize: 11, color: 'white', fontWeight: '700' },

  metaRow: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    marginVertical: 4,
  },
  metaCell: { flex: 1, padding: 10, gap: 4 },
  bodyText: { fontSize: 11, lineHeight: 18 },

  confirmBook: { padding: 12, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 13 },
  confirmInfo: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4 },
  infoLine: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },

  modalShade: {
    flex: 1,
    backgroundColor: '#10172B88',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    gap: 14,
    width: '100%',
    maxWidth: 580,
  },
  sheetHandle: { width: 38, height: 4, borderRadius: 4, backgroundColor: '#D7DBE5', alignSelf: 'center' },

  readerPage: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 18 },
  readerTitle: { fontFamily: 'serif', fontSize: 26, lineHeight: 30, marginTop: 8 },
  readerText: { fontFamily: 'serif', marginBottom: 14 },
  quote: { borderLeftWidth: 2, paddingLeft: 12, marginVertical: 6 },
  readerControls: {
    borderWidth: 1,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    gap: 6,
    flexWrap: 'wrap',
  },
  readerActionBtn: { alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, gap: 2 },
  readerNext: { borderRadius: 9, paddingHorizontal: 12, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 4 },

  toastWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 50,
  },
  toastPill: {
    maxWidth: 520,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
});

function IconButton({
  name,
  onPress,
  theme,
}: {
  name: string;
  onPress: () => void;
  theme: Theme;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        s.iconButton,
        { borderColor: theme.line, backgroundColor: theme.card },
      ]}
    >
      <Icon name={name as any} size={20} color={theme.ink} />
    </Pressable>
  );
}

function PageHeader({
  title,
  sub,
  back = true,
  onBack,
  right,
  theme,
}: {
  title: string;
  sub?: string;
  back?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
  theme: Theme;
}) {
  return (
    <View style={s.header}>
      {back && onBack && (
        <IconButton name="arrow-left" onPress={onBack} theme={theme} />
      )}

      <View style={{ flex: 1 }}>
        <Text style={[s.headerTitle, { color: theme.ink }]} numberOfLines={1}>
          {title}
        </Text>
        {sub ? (
          <Text style={[s.headerSub, { color: theme.muted }]} numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </View>

      {right}
    </View>
  );
}

function Cover({ book, size = 82 }: { book: Book; size?: number }) {
  return (
    <View
      style={[
        s.cover,
        {
          width: size,
          height: size * 1.42,
          backgroundColor: book.color,
        },
      ]}
    >
      <View style={[s.coverMark, { borderColor: book.ink, opacity: 0.55 }]} />
      <Text style={[s.coverSmall, { color: book.ink }]}>TULIB · PILIHAN</Text>
      <Text
        numberOfLines={3}
        style={[
          s.coverTitle,
          { color: book.ink, fontSize: size > 90 ? 16 : 11 },
        ]}
      >
        {book.title}
      </Text>
      <Text numberOfLines={1} style={[s.coverAuthor, { color: book.ink }]}>
        {book.author}
      </Text>
    </View>
  );
}

function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  onAction,
  theme,
}: {
  icon: string;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  theme: Theme;
}) {
  return (
    <View
      style={[
        s.emptyBox,
        { backgroundColor: theme.card, borderColor: theme.line },
      ]}
    >
      <Icon name={icon as any} size={30} color={theme.muted} />
      <Text style={[s.bookTitle, { color: theme.ink, textAlign: 'center' }]}>
        {title}
      </Text>
      <Text style={[s.emptyText, { color: theme.muted }]}>{message}</Text>
      {actionLabel && onAction && (
        <Pressable
          onPress={onAction}
          style={[s.smallButton, { backgroundColor: theme.blue, marginTop: 4 }]}
        >
          <Text style={s.smallButtonText}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

function ErrorBanner({
  message,
  onRetry,
  theme,
}: {
  message: string;
  onRetry: () => void;
  theme: Theme;
}) {
  return (
    <View style={[s.notice, { backgroundColor: theme.dangerBg }]}>
      <Icon name="alert-circle-outline" color={theme.danger} size={20} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[s.bookTitle, { color: theme.danger }]}>
          Gagal memuat dari Supabase
        </Text>
        <Text style={[s.tiny, { color: theme.muted }]}>{message}</Text>
      </View>
      <Pressable
        onPress={onRetry}
        style={[
          s.smallButton,
          { backgroundColor: theme.danger, alignSelf: 'center' },
        ]}
      >
        <Text style={s.smallButtonText}>Coba lagi</Text>
      </Pressable>
    </View>
  );
}

function BookRowCard({
  book,
  progressValue,
  actionLabel = 'Lihat detail',
  onOpen,
  onAction,
  secondaryAction,
  theme,
  compact,
  style,
}: {
  book: Book;
  progressValue?: number;
  actionLabel?: string;
  onOpen: () => void;
  onAction?: () => void;
  secondaryAction?: React.ReactNode;
  theme: Theme;
  compact?: boolean;
  style?: any;
}) {
  return (
    <Pressable
      style={[
        s.bookRow,
        { backgroundColor: theme.card, borderColor: theme.line },
        style,
      ]}
      onPress={onOpen}
    >
      <Cover book={book} size={compact ? 64 : 72} />

      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[s.bookTitle, { color: theme.ink }]} numberOfLines={2}>
          {book.title}
        </Text>
        <Text style={[s.muted, { color: theme.muted }]} numberOfLines={1}>
          {book.author}
        </Text>
        <Text style={[s.tiny, { color: theme.muted }]} numberOfLines={1}>
          ★ {book.rating} · {book.pages} hal ·{' '}
          {book.available ? 'Tersedia' : 'Dipinjam'}
        </Text>

        {progressValue !== undefined && (
          <View style={{ gap: 3 }}>
            <View style={[s.progressTrack, { backgroundColor: theme.pale }]}>
              <View
                style={[
                  s.progressFill,
                  { width: `${progressValue}%`, backgroundColor: theme.blue },
                ]}
              />
            </View>
            <Text style={[s.tiny, { color: theme.muted }]}>
              Progres {progressValue}%
            </Text>
          </View>
        )}

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginTop: 2,
            flexWrap: 'wrap',
          }}
        >
          <Pressable
            onPress={onAction ?? onOpen}
            style={[s.smallButton, { backgroundColor: theme.blue }]}
          >
            <Text style={s.smallButtonText}>{actionLabel} →</Text>
          </Pressable>
          {secondaryAction}
        </View>
      </View>
    </Pressable>
  );
}

function CardsGrid({
  data,
  progress,
  onOpenBook,
  theme,
  columns,
  compact,
}: {
  data: Book[];
  progress: Record<number, number>;
  onOpenBook: (book: Book) => void;
  theme: Theme;
  columns: number;
  compact: boolean;
}) {
  if (columns === 2) {
    const rows: Book[][] = [];
    for (let i = 0; i < data.length; i += 2) {
      rows.push(data.slice(i, i + 2));
    }

    return (
      <View style={{ gap: 10 }}>
        {rows.map((pair, idx) => (
          <View key={idx} style={{ flexDirection: 'row', gap: 10 }}>
            {pair.map((book) => (
              <BookRowCard
                key={book.id}
                book={book}
                progressValue={progress[book.id]}
                onOpen={() => onOpenBook(book)}
                theme={theme}
                compact={compact}
                style={{ flex: 1 }}
              />
            ))}
            {pair.length === 1 && <View style={{ flex: 1 }} />}
          </View>
        ))}
      </View>
    );
  }

  return (
    <View style={{ gap: 10 }}>
      {data.map((book) => (
        <BookRowCard
          key={book.id}
          book={book}
          progressValue={progress[book.id]}
          onOpen={() => onOpenBook(book)}
          theme={theme}
          compact={compact}
        />
      ))}
    </View>
  );
}

function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType = 'default',
  theme,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad';
  theme: Theme;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={[s.bookTitle, { color: theme.ink }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.muted}
        multiline={multiline}
        keyboardType={keyboardType}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={{
          borderWidth: 1,
          borderColor: theme.line,
          backgroundColor: theme.inputBg,
          borderRadius: 10,
          paddingHorizontal: 12,
          paddingVertical: 10,
          fontSize: 13,
          color: theme.ink,
          minHeight: multiline ? 88 : 44,
        }}
      />
    </View>
  );
}

type SearchViewProps = {
  theme: Theme;
  compact: boolean;
  columns: number;
  booksLoading: boolean;
  booksError: string;
  onRetryLoad: () => void;
  query: string;
  setQuery: (v: string) => void;
  filter: string;
  setFilter: (v: string) => void;
  filterOpen: boolean;
  setFilterOpen: (v: boolean) => void;
  categoryFilter: string;
  setCategoryFilter: (v: string) => void;
  availabilityFilter: string;
  setAvailabilityFilter: (v: string) => void;
  formatFilter: string;
  setFormatFilter: (v: string) => void;
  yearFilter: string;
  setYearFilter: (v: string) => void;
  sort: SortOption;
  setSort: React.Dispatch<React.SetStateAction<SortOption>>;
  allCategories: string[];
  results: Book[];
  progress: Record<number, number>;
  onOpenBook: (book: Book) => void;
  onResetFilters: () => void;
  bottomInset: number;
};

function SearchView({
  theme,
  compact,
  columns,
  booksLoading,
  booksError,
  onRetryLoad,
  query,
  setQuery,
  filter,
  setFilter,
  filterOpen,
  setFilterOpen,
  categoryFilter,
  setCategoryFilter,
  availabilityFilter,
  setAvailabilityFilter,
  formatFilter,
  setFormatFilter,
  yearFilter,
  setYearFilter,
  sort,
  setSort,
  allCategories,
  results,
  progress,
  onOpenBook,
  onResetFilters,
  bottomInset,
}: SearchViewProps) {
  const activeFilterCount = [
    categoryFilter !== 'Semua kategori',
    availabilityFilter !== 'Semua',
    formatFilter !== 'Semua format',
    yearFilter !== 'Semua tahun',
  ].filter(Boolean).length;

  const cycleSort = () => {
    const order: SortOption[] = [
      'Relevan',
      'Terbaru',
      'Judul A–Z',
      'Rating tertinggi',
    ];
    const next = order[(order.indexOf(sort) + 1) % order.length];
    setSort(next);
  };

  return (
    <>
      <PageHeader
        title="Cari buku"
        sub="Temukan bacaan di katalog TULIB"
        back={false}
        theme={theme}
      />

      <View
        style={[
          s.searchBox,
          { backgroundColor: theme.inputBg, borderColor: theme.line },
        ]}
      >
        <Icon name="magnify" size={19} color={theme.muted} />

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Cari judul, penulis, penerbit, atau kategori"
          placeholderTextColor={theme.muted}
          style={[s.searchInput, { color: theme.ink }]}
        />

        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')}>
            <Icon name="close-circle" size={18} color={theme.muted} />
          </Pressable>
        )}
      </View>

      <View style={s.chipRow}>
        {['Semua', 'Tersedia', 'E-book', 'Buku fisik', 'Terbaru'].map(
          (item) => (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={[
                s.chip,
                { backgroundColor: filter === item ? theme.blue : theme.pale },
              ]}
            >
              <Text
                style={{
                  color: filter === item ? 'white' : theme.ink,
                  fontSize: 11,
                  fontWeight: filter === item ? '700' : '500',
                }}
              >
                {item}
              </Text>
            </Pressable>
          )
        )}

        <Pressable
          onPress={() => setFilterOpen(true)}
          style={[
            s.filterButton,
            {
              borderColor: activeFilterCount > 0 ? theme.blue : theme.line,
              backgroundColor:
                activeFilterCount > 0 ? theme.pale : theme.card,
            },
          ]}
        >
          <Icon name="tune-variant" color={theme.blue} size={18} />
          {activeFilterCount > 0 && (
            <Text style={[s.tiny, { color: theme.blue, fontWeight: '700' }]}>
              {activeFilterCount}
            </Text>
          )}
        </Pressable>
      </View>

      {booksError ? (
        <ErrorBanner message={booksError} onRetry={onRetryLoad} theme={theme} />
      ) : null}

      <View style={s.sectionHead}>
        <Text style={[s.sectionTitle, { color: theme.ink }]}>
          {results.length} hasil ditemukan
        </Text>

        <Pressable onPress={cycleSort}>
          <Text style={[s.tiny, { color: theme.blue, fontWeight: '600' }]}>
            Urutkan: {sort} ⌄
          </Text>
        </Pressable>
      </View>

      {booksLoading ? (
        <View style={{ paddingVertical: 28, alignItems: 'center', gap: 10 }}>
          <ActivityIndicator color={theme.blue} />
          <Text style={[s.tiny, { color: theme.muted }]}>
            Memuat katalog buku...
          </Text>
        </View>
      ) : results.length === 0 ? (
        <EmptyState
          icon="book-search-outline"
          title="Tidak ada buku yang cocok"
          message="Coba ubah kata kunci pencarian atau atur ulang filter yang aktif."
          actionLabel="Atur ulang filter"
          onAction={onResetFilters}
          theme={theme}
        />
      ) : (
        <CardsGrid
          data={results}
          progress={progress}
          onOpenBook={onOpenBook}
          theme={theme}
          columns={columns}
          compact={compact}
        />
      )}

      <Modal
        transparent
        visible={filterOpen}
        animationType="slide"
        onRequestClose={() => setFilterOpen(false)}
      >
        <Pressable style={s.modalShade} onPress={() => setFilterOpen(false)}>
          <Pressable
            style={[
              s.sheet,
              {
                backgroundColor: theme.card,
                paddingBottom: Math.max(bottomInset, 20),
              },
            ]}
            onPress={() => {}}
          >
            <View style={s.sheetHandle} />
            <Text style={[s.sectionTitle, { color: theme.ink }]}>
              Filter pencarian
            </Text>

            <ScrollView
              style={{ maxHeight: 380 }}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 14 }}
            >
              {[
                {
                  label: 'Kategori',
                  value: categoryFilter,
                  setter: setCategoryFilter,
                  options: ['Semua kategori', ...allCategories],
                },
                {
                  label: 'Ketersediaan',
                  value: availabilityFilter,
                  setter: setAvailabilityFilter,
                  options: ['Semua', 'Tersedia', 'Tidak tersedia'],
                },
                {
                  label: 'Format',
                  value: formatFilter,
                  setter: setFormatFilter,
                  options: ['Semua format', 'E-book', 'Buku fisik'],
                },
                {
                  label: 'Tahun terbit',
                  value: yearFilter,
                  setter: setYearFilter,
                  options: ['Semua tahun', '2024–2026', 'Sebelum 2024'],
                },
              ].map((item) => (
                <View key={item.label} style={{ gap: 7 }}>
                  <Text style={[s.bookTitle, { color: theme.ink }]}>
                    {item.label}
                  </Text>

                  <View style={s.chipRow}>
                    {item.options.map((option) => (
                      <Pressable
                        key={option}
                        onPress={() => item.setter(option)}
                        style={[
                          s.chip,
                          {
                            backgroundColor:
                              item.value === option ? theme.blue : theme.pale,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            color: item.value === option ? 'white' : theme.ink,
                            fontWeight: item.value === option ? '700' : '500',
                          }}
                        >
                          {option}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))}
            </ScrollView>

            <View style={s.rowBetween}>
              <Pressable onPress={onResetFilters} style={{ paddingHorizontal: 8 }}>
                <Text style={[s.link, { color: theme.blue }]}>Atur ulang</Text>
              </Pressable>

              <Pressable
                style={[
                  s.primaryButton,
                  { flex: 1, backgroundColor: theme.blue },
                ]}
                onPress={() => setFilterOpen(false)}
              >
                <Text style={s.primaryText}>
                  Tampilkan {results.length} hasil
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

type ManageBooksViewProps = {
  theme: Theme;
  bottomInset: number;
  books: Book[];
  booksLoading: boolean;
  booksError: string;
  usingSeedFallback: boolean;
  manageSearch: string;
  setManageSearch: (v: string) => void;
  bookModal: boolean;
  setBookModal: (v: boolean) => void;
  editingId: number | null;
  bookForm: BookForm;
  setBookForm: React.Dispatch<React.SetStateAction<BookForm>>;
  savingBook: boolean;
  onBack: () => void;
  onRefresh: () => void;
  onOpenAdd: () => void;
  onOpenEdit: (book: Book) => void;
  onSave: () => void;
  onDelete: (id: number) => void;
};

function ManageBooksView({
  theme,
  bottomInset,
  books,
  booksLoading,
  booksError,
  usingSeedFallback,
  manageSearch,
  setManageSearch,
  bookModal,
  setBookModal,
  editingId,
  bookForm,
  setBookForm,
  savingBook,
  onBack,
  onRefresh,
  onOpenAdd,
  onOpenEdit,
  onSave,
  onDelete,
}: ManageBooksViewProps) {
  const filteredBooks = books.filter((book) =>
    `${book.title} ${book.author} ${book.category}`
      .toLowerCase()
      .includes(manageSearch.toLowerCase())
  );

  const updateForm = (key: keyof BookForm, value: string) => {
    setBookForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  return (
    <>
      <PageHeader
        title="Kelola Buku"
        sub={`${books.length} buku dalam katalog`}
        onBack={onBack}
        theme={theme}
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <IconButton name="refresh" onPress={onRefresh} theme={theme} />

            <Pressable
              onPress={onOpenAdd}
              style={{
                backgroundColor: theme.blue,
                paddingHorizontal: 12,
                height: 36,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Icon name="plus" size={17} color="white" />
              <Text style={{ color: 'white', fontSize: 10, fontWeight: '700' }}>
                Tambah
              </Text>
            </Pressable>
          </View>
        }
      />

      {booksError ? (
        <ErrorBanner message={booksError} onRetry={onRefresh} theme={theme} />
      ) : usingSeedFallback ? (
        <View style={[s.notice, { backgroundColor: theme.pale }]}>
          <Icon name="information-outline" color={theme.blue} size={18} />
          <View style={{ flex: 1 }}>
            <Text style={[s.bookTitle, { color: theme.ink }]}>
              Menampilkan data contoh
            </Text>
            <Text style={[s.tiny, { color: theme.muted }]}>
              Tabel books di Supabase masih kosong. Tambahkan buku baru untuk
              mulai mengisi database.
            </Text>
          </View>
        </View>
      ) : null}

      <View
        style={[
          s.searchBox,
          { backgroundColor: theme.inputBg, borderColor: theme.line },
        ]}
      >
        <Icon name="magnify" size={18} color={theme.muted} />
        <TextInput
          value={manageSearch}
          onChangeText={setManageSearch}
          placeholder="Cari judul, penulis, atau kategori..."
          placeholderTextColor={theme.muted}
          style={[s.searchInput, { color: theme.ink }]}
        />
        {manageSearch.length > 0 && (
          <Pressable onPress={() => setManageSearch('')}>
            <Icon name="close-circle" size={17} color={theme.muted} />
          </Pressable>
        )}
      </View>

      {booksLoading ? (
        <View style={{ paddingVertical: 28, alignItems: 'center', gap: 10 }}>
          <ActivityIndicator color={theme.blue} />
          <Text style={[s.tiny, { color: theme.muted }]}>
            Memuat data buku...
          </Text>
        </View>
      ) : filteredBooks.length === 0 ? (
        <EmptyState
          icon="bookshelf"
          title="Belum ada buku ditemukan"
          message="Tidak ada buku yang cocok dengan pencarian Anda."
          actionLabel={manageSearch ? 'Hapus pencarian' : 'Tambah buku'}
          onAction={manageSearch ? () => setManageSearch('') : onOpenAdd}
          theme={theme}
        />
      ) : (
        filteredBooks.map((book) => (
          <View
            key={book.id}
            style={[
              s.bookRow,
              { backgroundColor: theme.card, borderColor: theme.line },
            ]}
          >
            <Cover book={book} size={68} />

            <View style={{ flex: 1, gap: 5 }}>
              <Text style={[s.bookTitle, { color: theme.ink }]}>
                {book.title}
              </Text>
              <Text style={[s.muted, { color: theme.muted }]}>
                {book.author}
              </Text>
              <Text style={[s.tiny, { color: theme.muted }]}>
                {book.category} · {book.year}
              </Text>

              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: book.available ? theme.greenInk : theme.gold,
                }}
              >
                {book.available ? '● Tersedia' : '● Tidak tersedia'}
              </Text>

              <View style={{ flexDirection: 'row', gap: 7, marginTop: 2 }}>
                <Pressable
                  onPress={() => onOpenEdit(book)}
                  style={{
                    backgroundColor: theme.pale,
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Icon name="pencil-outline" size={13} color={theme.blue} />
                  <Text
                    style={{
                      color: theme.blue,
                      fontSize: 10,
                      fontWeight: '700',
                    }}
                  >
                    Edit
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => onDelete(book.id)}
                  style={{
                    backgroundColor: theme.dangerBg,
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Icon
                    name="trash-can-outline"
                    size={13}
                    color={theme.danger}
                  />
                  <Text
                    style={{
                      color: theme.danger,
                      fontSize: 10,
                      fontWeight: '700',
                    }}
                  >
                    Hapus
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        ))
      )}

      <Modal
        visible={bookModal}
        transparent
        animationType="slide"
        onRequestClose={() => !savingBook && setBookModal(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={s.modalShade}>
            <View
              style={{
                backgroundColor: theme.card,
                borderTopLeftRadius: 22,
                borderTopRightRadius: 22,
                maxHeight: '92%',
                width: '100%',
                maxWidth: 580,
                paddingHorizontal: 18,
                paddingTop: 14,
                paddingBottom: Math.max(bottomInset, 22),
              }}
            >
              <View style={s.sheetHandle} />

              <View style={[s.rowBetween, { marginBottom: 14, marginTop: 8 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.sectionTitle, { color: theme.ink }]}>
                    {editingId === null
                      ? 'Tambah Buku Baru'
                      : 'Edit Data Buku'}
                  </Text>
                  <Text style={[s.tiny, { color: theme.muted }]}>
                    Lengkapi informasi buku di bawah ini.
                  </Text>
                </View>

                <IconButton
                  name="close"
                  onPress={() => !savingBook && setBookModal(false)}
                  theme={theme}
                />
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ gap: 13, paddingBottom: 15 }}
              >
                <FormField
                  label="Judul Buku *"
                  value={bookForm.title}
                  onChangeText={(v) => updateForm('title', v)}
                  placeholder="Masukkan judul buku"
                  theme={theme}
                />

                <FormField
                  label="Penulis *"
                  value={bookForm.author}
                  onChangeText={(v) => updateForm('author', v)}
                  placeholder="Nama penulis"
                  theme={theme}
                />

                <FormField
                  label="Penerbit"
                  value={bookForm.publisher}
                  onChangeText={(v) => updateForm('publisher', v)}
                  placeholder="Nama penerbit"
                  theme={theme}
                />

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <FormField
                      label="Tahun Terbit *"
                      value={bookForm.year}
                      onChangeText={(v) => updateForm('year', v)}
                      placeholder="2025"
                      keyboardType="numeric"
                      theme={theme}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <FormField
                      label="Jumlah Halaman *"
                      value={bookForm.pages}
                      onChangeText={(v) => updateForm('pages', v)}
                      placeholder="150"
                      keyboardType="numeric"
                      theme={theme}
                    />
                  </View>
                </View>

                <FormField
                  label="Rating (0–5)"
                  value={bookForm.rating}
                  onChangeText={(v) => updateForm('rating', v)}
                  placeholder="4.5"
                  keyboardType="decimal-pad"
                  theme={theme}
                />

                <View style={{ gap: 7 }}>
                  <Text style={[s.bookTitle, { color: theme.ink }]}>
                    Format Buku
                  </Text>
                  <View style={s.chipRow}>
                    {(['E-book', 'Buku fisik'] as const).map((format) => (
                      <Pressable
                        key={format}
                        onPress={() =>
                          setBookForm((current) => ({ ...current, format }))
                        }
                        style={[
                          s.chip,
                          {
                            backgroundColor:
                              bookForm.format === format
                                ? theme.blue
                                : theme.pale,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            color:
                              bookForm.format === format ? 'white' : theme.ink,
                            fontWeight:
                              bookForm.format === format ? '700' : '500',
                          }}
                        >
                          {format}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <FormField
                  label="Kategori"
                  value={bookForm.category}
                  onChangeText={(v) => updateForm('category', v)}
                  placeholder="Contoh: Kota & Masyarakat"
                  theme={theme}
                />

                <FormField
                  label="Deskripsi"
                  value={bookForm.description}
                  onChangeText={(v) => updateForm('description', v)}
                  placeholder="Tuliskan deskripsi buku..."
                  multiline
                  theme={theme}
                />

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: theme.pale,
                    padding: 12,
                    borderRadius: 11,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[s.bookTitle, { color: theme.ink }]}>
                      Ketersediaan Buku
                    </Text>
                    <Text style={[s.tiny, { color: theme.muted }]}>
                      {bookForm.available
                        ? 'Buku tersedia'
                        : 'Buku tidak tersedia'}
                    </Text>
                  </View>

                  <Switch
                    value={bookForm.available}
                    onValueChange={(value) =>
                      setBookForm((current) => ({
                        ...current,
                        available: value,
                      }))
                    }
                    trackColor={{ true: theme.blue }}
                  />
                </View>

                <View style={{ flexDirection: 'row', gap: 9 }}>
                  <Pressable
                    disabled={savingBook}
                    onPress={() => setBookModal(false)}
                    style={{
                      flex: 1,
                      height: 44,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: theme.line,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={[s.bookTitle, { color: theme.ink }]}>
                      Batal
                    </Text>
                  </Pressable>

                  <Pressable
                    disabled={savingBook}
                    onPress={onSave}
                    style={[
                      s.primaryButton,
                      {
                        flex: 1,
                        backgroundColor: theme.blue,
                        opacity: savingBook ? 0.6 : 1,
                      },
                    ]}
                  >
                    <Icon
                      name={savingBook ? 'progress-clock' : 'content-save'}
                      color="white"
                      size={16}
                    />
                    <Text style={s.primaryText}>
                      {savingBook ? 'Menyimpan...' : 'Simpan Buku'}
                    </Text>
                  </Pressable>
                </View>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

type EditProfileModalProps = {
  visible: boolean;
  onClose: () => void;
  user: string;
  memberId: string;
  memberCity: string;
  onSave: (nextName: string, nextId: string, nextCity: string) => void;
  theme: Theme;
  bottomInset: number;
};

function EditProfileModal({
  visible,
  onClose,
  user,
  memberId,
  memberCity,
  onSave,
  theme,
  bottomInset,
}: EditProfileModalProps) {
  const [nameInput, setNameInput] = useState(user);
  const [idInput, setIdInput] = useState(memberId);
  const [cityInput, setCityInput] = useState(memberCity);

  useEffect(() => {
    if (visible) {
      setNameInput(user);
      setIdInput(memberId);
      setCityInput(memberCity);
    }
  }, [visible, user, memberId, memberCity]);

  const handleSave = () => {
    if (!nameInput.trim()) {
      Alert.alert('Nama wajib diisi', 'Masukkan nama tampilan Anda.');
      return;
    }
    onSave(
      nameInput.trim(),
      idInput.trim() || 'TLB-2026-0142',
      cityInput.trim() || 'Tuban'
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={s.modalShade}>
          <View
            style={[
              s.sheet,
              {
                backgroundColor: theme.card,
                paddingBottom: Math.max(bottomInset, 22),
              },
            ]}
          >
            <View style={s.sheetHandle} />
            <View style={s.rowBetween}>
              <Text style={[s.sectionTitle, { flex: 1, color: theme.ink }]}>
                Edit Identitas Anggota
              </Text>
              <IconButton name="close" onPress={onClose} theme={theme} />
            </View>

            <FormField
              label="Nama Lengkap *"
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Contoh: Rani Aulia"
              theme={theme}
            />

            <FormField
              label="ID Anggota"
              value={idInput}
              onChangeText={setIdInput}
              placeholder="TLB-2026-0142"
              theme={theme}
            />

            <FormField
              label="Kota / Domisili"
              value={cityInput}
              onChangeText={setCityInput}
              placeholder="Tuban"
              theme={theme}
            />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={onClose}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: 11,
                  borderWidth: 1,
                  borderColor: theme.line,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={[s.bookTitle, { color: theme.ink }]}>Batal</Text>
              </Pressable>

              <Pressable
                onPress={handleSave}
                style={[
                  s.primaryButton,
                  { flex: 1, backgroundColor: theme.blue },
                ]}
              >
                <Icon name="check" color="white" size={16} />
                <Text style={s.primaryText}>Simpan Profil</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

type AuthViewProps = {
  theme: Theme;
  dark: boolean;
  onToggleDark: () => void;
  bottomInset: number;
  onAuthSuccess: (session: Session, message: string) => void;
  onContinueGuest: () => void;
};

function AuthView({
  theme,
  dark,
  onToggleDark,
  bottomInset,
  onAuthSuccess,
  onContinueGuest,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      Alert.alert('Email tidak valid', 'Masukkan alamat email yang benar.');
      return;
    }
    if (!password) {
      Alert.alert('Kata sandi kosong', 'Masukkan kata sandi Anda.');
      return;
    }

    try {
      setSubmitting(true);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) throw error;
      if (!data.session) {
        throw new Error('Sesi login tidak ditemukan.');
      }

      onAuthSuccess(data.session, 'Berhasil masuk ke TULIB.');
    } catch (error: any) {
      Alert.alert(
        'Gagal masuk',
        formatAuthError(error, 'Tidak dapat masuk ke akun.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async () => {
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      Alert.alert('Nama belum diisi', 'Masukkan nama lengkap Anda.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      Alert.alert('Email tidak valid', 'Masukkan alamat email yang benar.');
      return;
    }
    if (password.length < 6) {
      Alert.alert(
        'Kata sandi terlalu pendek',
        'Kata sandi minimal 6 karakter.'
      );
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert(
        'Konfirmasi tidak cocok',
        'Kata sandi dan konfirmasi kata sandi harus sama.'
      );
      return;
    }

    try {
      setSubmitting(true);
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
          },
        },
      });

      if (error) throw error;

      if (data.session) {
        onAuthSuccess(
          data.session,
          'Registrasi berhasil! Akun terdaftar sebagai Pengguna.'
        );
      } else {
        Alert.alert(
          'Registrasi berhasil',
          'Akun Pengguna berhasil dibuat. Silakan cek email untuk verifikasi sebelum masuk (atau nonaktifkan "Confirm email" di Supabase Auth Settings).'
        );
        setMode('login');
        setPassword('');
        setConfirmPassword('');
      }
    } catch (error: any) {
      Alert.alert(
        'Gagal mendaftar',
        formatAuthError(error, 'Terjadi kesalahan saat registrasi.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: 18,
          paddingTop: 18,
          paddingBottom: Math.max(bottomInset, 24),
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: '100%', maxWidth: 460, alignSelf: 'center', gap: 16 }}>
          <View style={s.topBrand}>
            <View style={[s.brandIcon, { backgroundColor: theme.blue }]}>
              <Icon name="book-open-page-variant" color="white" size={19} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.brand, { color: theme.blue }]}>TULIB</Text>
              <Text style={[s.brandSub, { color: theme.muted }]}>
                SMART DISCOVERY
              </Text>
            </View>
            <IconButton
              name="theme-light-dark"
              onPress={onToggleDark}
              theme={theme}
            />
          </View>

          <View style={{ gap: 4 }}>
            <Text
              style={[
                s.heroTitle,
                {
                  color: theme.ink,
                  fontSize: 25,
                  lineHeight: 30,
                  marginTop: 0,
                },
              ]}
            >
              {mode === 'login'
                ? 'Masuk ke akun TULIB'
                : 'Daftar akun anggota'}
            </Text>
            <Text style={[s.muted, { color: theme.muted }]}>
              {mode === 'login'
                ? 'Akses katalog, wishlist, progres baca, dan menu sesuai hak akses Anda.'
                : 'Akun baru otomatis terdaftar dengan hak akses Pengguna.'}
            </Text>
          </View>

          <View style={[s.segment, { backgroundColor: theme.segmentBg }]}>
            <Pressable
              onPress={() => setMode('login')}
              style={[
                s.segmentItem,
                mode === 'login' && [
                  s.segmentActive,
                  { backgroundColor: theme.card },
                ],
              ]}
            >
              <Text style={[s.segmentText, { color: theme.ink }]}>Masuk</Text>
            </Pressable>

            <Pressable
              onPress={() => setMode('register')}
              style={[
                s.segmentItem,
                mode === 'register' && [
                  s.segmentActive,
                  { backgroundColor: theme.card },
                ],
              ]}
            >
              <Text style={[s.segmentText, { color: theme.ink }]}>Daftar</Text>
            </Pressable>
          </View>

          <View
            style={{
              backgroundColor: theme.card,
              borderColor: theme.line,
              borderWidth: 1,
              borderRadius: 16,
              padding: 16,
              gap: 13,
            }}
          >
            {mode === 'register' && (
              <FormField
                label="Nama Lengkap *"
                value={fullName}
                onChangeText={setFullName}
                placeholder="Contoh: Rani Aulia"
                theme={theme}
              />
            )}

            <View style={{ gap: 6 }}>
              <Text style={[s.bookTitle, { color: theme.ink }]}>Email *</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="nama@email.com"
                placeholderTextColor={theme.muted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={{
                  borderWidth: 1,
                  borderColor: theme.line,
                  backgroundColor: theme.inputBg,
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 13,
                  color: theme.ink,
                  minHeight: 44,
                }}
              />
            </View>

            <View style={{ gap: 6 }}>
              <Text style={[s.bookTitle, { color: theme.ink }]}>
                Kata Sandi *
              </Text>
              <View
                style={{
                  borderWidth: 1,
                  borderColor: theme.line,
                  backgroundColor: theme.inputBg,
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  minHeight: 44,
                }}
              >
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Minimal 6 karakter"
                  placeholderTextColor={theme.muted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  style={{
                    flex: 1,
                    fontSize: 13,
                    color: theme.ink,
                    paddingVertical: 10,
                  }}
                />
                <Pressable onPress={() => setShowPassword((v) => !v)}>
                  <Icon
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={theme.muted}
                  />
                </Pressable>
              </View>
            </View>

            {mode === 'register' && (
              <View style={{ gap: 6 }}>
                <Text style={[s.bookTitle, { color: theme.ink }]}>
                  Konfirmasi Kata Sandi *
                </Text>
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Ulangi kata sandi"
                  placeholderTextColor={theme.muted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  style={{
                    borderWidth: 1,
                    borderColor: theme.line,
                    backgroundColor: theme.inputBg,
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    fontSize: 13,
                    color: theme.ink,
                    minHeight: 44,
                  }}
                />
              </View>
            )}

            <Pressable
              disabled={submitting}
              onPress={mode === 'login' ? handleLogin : handleRegister}
              style={[
                s.primaryButton,
                {
                  backgroundColor: theme.blue,
                  opacity: submitting ? 0.65 : 1,
                  marginTop: 4,
                },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Icon
                  name={mode === 'login' ? 'login' : 'account-plus-outline'}
                  color="white"
                  size={18}
                />
              )}
              <Text style={s.primaryText}>
                {submitting
                  ? 'Memproses...'
                  : mode === 'login'
                    ? 'Masuk'
                    : 'Daftar sebagai Pengguna'}
              </Text>
            </Pressable>
          </View>

          <View style={[s.notice, { backgroundColor: theme.pale }]}>
            <Icon name="shield-account-outline" color={theme.blue} size={20} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[s.bookTitle, { color: theme.ink }]}>
                Hak Akses Peran
              </Text>
              <Text style={[s.tiny, { color: theme.muted }]}>
                • Pengguna: baca katalog, wishlist, progres baca, & simulasi
                pinjam.{'\n'}• Admin: semua akses Pengguna + Kelola Buku (CRUD
                Supabase).
              </Text>
            </View>
          </View>

          <Pressable
            onPress={onContinueGuest}
            style={{ alignItems: 'center', paddingVertical: 8 }}
          >
            <Text style={[s.link, { color: theme.blue }]}>
              Lanjutkan sebagai Tamu (hanya lihat katalog) →
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function AppInner() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isCompact = width < 360;
  const isTablet = width >= 600;
  const horizontalPad = isCompact ? 12 : isTablet ? 24 : 16;
  const columns = isTablet ? 2 : 1;

  const [authLoading, setAuthLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [authProfile, setAuthProfile] = useState<AuthProfile | null>(null);
  const [profileSetupMissing, setProfileSetupMissing] = useState(false);
  const [profileSetupError, setProfileSetupError] = useState('');
  const [guestMode, setGuestMode] = useState(false);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);

  const [page, setPage] = useState<Page>('home');
  const [tab, setTab] = useState<'Dipinjam' | 'Wishlist'>('Dipinjam');
  const [selected, setSelected] = useState<Book>(seed[0]);
  const [books, setBooks] = useState<Book[]>(seed);
  const [booksLoading, setBooksLoading] = useState(true);
  const [booksError, setBooksError] = useState('');
  const [usingSeedFallback, setUsingSeedFallback] = useState(false);

  // State kelola buku
  const [bookModal, setBookModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [bookForm, setBookForm] = useState<BookForm>(emptyBookForm);
  const [savingBook, setSavingBook] = useState(false);
  const [manageSearch, setManageSearch] = useState('');

  // State data pengguna & simulasi peminjaman
  const [wishlist, setWishlist] = useState<number[]>([6]);
  const [borrowed, setBorrowed] = useState<number[]>([1]);
  const [progress, setProgress] = useState<Record<number, number>>({ 1: 42 });
  const [chapters, setChapters] = useState<Record<number, number>>({ 1: 4 });
  const [bookmarks, setBookmarks] = useState<Record<number, number[]>>({});
  const [lastReadId, setLastReadId] = useState<number | null>(1);
  const [loanHistory, setLoanHistory] = useState<LoanRecord[]>([
    {
      id: 'sim-1',
      bookId: 1,
      title: 'Membaca Kota',
      author: 'Nadia Pratama',
      format: 'E-book',
      durationDays: 7,
      borrowedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'Dipinjam',
    },
  ]);
  const [loanDuration, setLoanDuration] = useState<number>(7);

  // State pencarian & filter
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Semua');
  const [filterOpen, setFilterOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('Semua kategori');
  const [availabilityFilter, setAvailabilityFilter] = useState('Semua');
  const [formatFilter, setFormatFilter] = useState('Semua format');
  const [yearFilter, setYearFilter] = useState('Semua tahun');
  const [sort, setSort] = useState<SortOption>('Relevan');

  const [cat, setCat] = useState('Kota & Masyarakat');
  const [expanded, setExpanded] = useState(false);

  // State profil & preferensi
  const [dark, setDark] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [user, setUser] = useState('Rani Aulia');
  const [memberId, setMemberId] = useState('TLB-2026-0142');
  const [memberCity, setMemberCity] = useState('Tuban');
  const [profileModal, setProfileModal] = useState(false);

  // State reader modal
  const [tocOpen, setTocOpen] = useState(false);
  const [readerStyleOpen, setReaderStyleOpen] = useState(false);
  const [readerFontSize, setReaderFontSize] =
    useState<ReaderFontSize>('medium');
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>('sepia');

  // State feedback toast
  const [toast, setToast] = useState<{
    message: string;
    tone: 'info' | 'success' | 'warn';
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const theme = dark ? darkTheme : lightTheme;

  const showToast = useCallback(
    (message: string, tone: 'info' | 'success' | 'warn' = 'success') => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({ message, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 2600);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const role: UserRole = authProfile?.role ?? 'guest';
  const isAdmin = role === 'admin';
  const isAuthenticated = Boolean(session && authProfile);
  const storageKey = session?.user?.id
    ? `tulib-state-v3-${session.user.id}`
    : 'tulib-state-v3-guest';

  const loadUserProfile = useCallback(async (activeSession: Session | null) => {
    if (!activeSession?.user) {
      setAuthProfile(null);
      setProfileSetupMissing(false);
      setProfileSetupError('');
      return;
    }

    const authUser = activeSession.user;
    const fallbackName =
      String(authUser.user_metadata?.full_name ?? '').trim() ||
      String(authUser.email ?? '').split('@')[0] ||
      'Anggota TULIB';
    const fallbackMemberId = `TLB-${new Date().getFullYear()}-${authUser.id
      .replace(/-/g, '')
      .slice(0, 4)
      .toUpperCase()}`;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, role, member_id, city')
        .eq('id', authUser.id)
        .maybeSingle();

      if (error) {
        setProfileSetupMissing(true);
        setProfileSetupError(error.message);
        setAuthProfile({
          id: authUser.id,
          fullName: fallbackName,
          email: authUser.email ?? '',
          role: 'user',
          memberId: fallbackMemberId,
          city: 'Tuban',
        });
        setUser(fallbackName);
        setMemberId(fallbackMemberId);
        return;
      }

      setProfileSetupMissing(false);
      setProfileSetupError('');

      if (!data) {
        const { data: inserted, error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: authUser.id,
            full_name: fallbackName,
            email: authUser.email ?? '',
            role: 'user',
            member_id: fallbackMemberId,
            city: 'Tuban',
          })
          .select('id, full_name, email, role, member_id, city')
          .maybeSingle();

        const row = !insertError && inserted ? inserted : null;
        const resolvedRole: 'admin' | 'user' =
          row?.role === 'admin' ? 'admin' : 'user';
        const profile: AuthProfile = {
          id: authUser.id,
          fullName: row?.full_name ?? fallbackName,
          email: row?.email ?? authUser.email ?? '',
          role: resolvedRole,
          memberId: row?.member_id ?? fallbackMemberId,
          city: row?.city ?? 'Tuban',
        };
        setAuthProfile(profile);
        setUser(profile.fullName);
        setMemberId(profile.memberId);
        setMemberCity(profile.city);
        return;
      }

      const profile: AuthProfile = {
        id: data.id,
        fullName: String(data.full_name ?? fallbackName),
        email: String(data.email ?? authUser.email ?? ''),
        role: data.role === 'admin' ? 'admin' : 'user',
        memberId: String(data.member_id ?? fallbackMemberId),
        city: String(data.city ?? 'Tuban'),
      };
      setAuthProfile(profile);
      setUser(profile.fullName);
      setMemberId(profile.memberId);
      setMemberCity(profile.city);
    } catch {
      setAuthProfile({
        id: authUser.id,
        fullName: fallbackName,
        email: authUser.email ?? '',
        role: 'user',
        memberId: fallbackMemberId,
        city: 'Tuban',
      });
      setUser(fallbackName);
      setMemberId(fallbackMemberId);
    }
  }, []);

  // Memantau sesi login Supabase.
  useEffect(() => {
    let active = true;

    async function initAuth() {
      try {
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        setSession(data.session ?? null);
        await loadUserProfile(data.session ?? null);
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    initAuth();

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!active) return;
        setSession(nextSession);
        loadUserProfile(nextSession);
      }
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadUserProfile]);

  // Memuat data pengguna per akun dari AsyncStorage.
  useEffect(() => {
    if (authLoading) return;
    let active = true;

    async function loadLocalState() {
      // Reset state ke bawaan sebelum memuat state akun aktif
      setWishlist(session ? [] : [6]);
      setBorrowed(session ? [] : [1]);
      setProgress(session ? {} : { 1: 42 });
      setChapters(session ? {} : { 1: 4 });
      setBookmarks({});
      setLastReadId(session ? null : 1);
      setLoanHistory([]);

      try {
        const raw =
          (await AsyncStorage.getItem(storageKey)) ??
          (!session
            ? (await AsyncStorage.getItem(STORAGE_KEY)) ??
              (await AsyncStorage.getItem(LEGACY_STORAGE_KEY))
            : null);

        if (!active) return;

        if (raw) {
          const data = JSON.parse(raw);

          if (Array.isArray(data.wishlist)) setWishlist(data.wishlist);
          if (Array.isArray(data.borrowed)) setBorrowed(data.borrowed);
          if (data.progress && typeof data.progress === 'object') {
            setProgress(data.progress);
          }
          if (data.chapters && typeof data.chapters === 'object') {
            setChapters(data.chapters);
          }
          if (data.bookmarks && typeof data.bookmarks === 'object') {
            setBookmarks(data.bookmarks);
          }
          if (typeof data.lastReadId === 'number') {
            setLastReadId(data.lastReadId);
          }
          if (Array.isArray(data.loanHistory)) {
            setLoanHistory(data.loanHistory);
          }
          if (!session && typeof data.user === 'string' && data.user.trim()) {
            setUser(data.user);
          }
          if (
            !session &&
            typeof data.memberId === 'string' &&
            data.memberId.trim()
          ) {
            setMemberId(data.memberId);
          }
          if (
            !session &&
            typeof data.memberCity === 'string' &&
            data.memberCity.trim()
          ) {
            setMemberCity(data.memberCity);
          }
          if (typeof data.dark === 'boolean') setDark(data.dark);
          if (typeof data.notifications === 'boolean') {
            setNotifications(data.notifications);
          }
          if (data.readerFontSize) setReaderFontSize(data.readerFontSize);
          if (data.readerTheme) setReaderTheme(data.readerTheme);
        }
      } catch (error) {
        console.log('GAGAL MEMUAT PENYIMPANAN LOKAL:', error);
      } finally {
        if (active) {
          setHydratedKey(storageKey);
        }
      }
    }

    loadLocalState();
    return () => {
      active = false;
    };
  }, [authLoading, storageKey, session]);

  // Mengambil katalog buku dari Supabase.
  const loadBooks = useCallback(async (isActive?: () => boolean) => {
    setBooksLoading(true);
    setBooksError('');

    try {
      const { data, error } = await supabase
        .from('books')
        .select('*')
        .order('id', { ascending: true });

      if (isActive && !isActive()) return;

      if (error) {
        console.log('GAGAL MEMUAT BUKU:', error.message);
        setBooksError(error.message);
        setUsingSeedFallback(true);
        setBooks(seed);
        return;
      }

      if (data && data.length > 0) {
        const formattedBooks: Book[] = data.map(mapRowToBook);
        setUsingSeedFallback(false);
        setBooks(formattedBooks);
      } else {
        setUsingSeedFallback(true);
        setBooks(seed);
      }
    } catch (error: any) {
      if (isActive && !isActive()) return;

      console.log('KESALAHAN SUPABASE:', error?.message);
      setBooksError(error?.message ?? 'Terjadi kesalahan saat memuat buku.');
      setUsingSeedFallback(true);
      setBooks(seed);
    } finally {
      if (!isActive || isActive()) {
        setBooksLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    loadBooks(() => isMounted);
    return () => {
      isMounted = false;
    };
  }, [loadBooks]);

  // Menyimpan data pengguna secara lokal per akun.
  useEffect(() => {
    if (hydratedKey !== storageKey) return;

    AsyncStorage.setItem(
      storageKey,
      JSON.stringify({
        wishlist,
        borrowed,
        progress,
        chapters,
        bookmarks,
        lastReadId,
        loanHistory,
        user,
        memberId,
        memberCity,
        dark,
        notifications,
        readerFontSize,
        readerTheme,
      })
    ).catch((error) => {
      console.log('GAGAL MENYIMPAN DATA LOKAL:', error);
    });
  }, [
    hydratedKey,
    storageKey,
    wishlist,
    borrowed,
    progress,
    chapters,
    bookmarks,
    lastReadId,
    loanHistory,
    user,
    memberId,
    memberCity,
    dark,
    notifications,
    readerFontSize,
    readerTheme,
  ]);

  const go = (nextPage: Page) => {
    setPage(nextPage);
    setExpanded(false);
  };

  const allCategories = useMemo(() => {
    const base = categoryMeta.map((item) => item[0]);
    const fromBooks = books.map((book) => book.category).filter(Boolean);
    return Array.from(new Set([...base, ...fromBooks]));
  }, [books]);

  const resetFilters = () => {
    setQuery('');
    setFilter('Semua');
    setCategoryFilter('Semua kategori');
    setAvailabilityFilter('Semua');
    setFormatFilter('Semua format');
    setYearFilter('Semua tahun');
    setSort('Relevan');
  };

  // Pencarian, filter, dan pengurutan buku.
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const data = books.filter((book) => {
      const searchText =
        `${book.title} ${book.author} ${book.publisher} ${book.category}`.toLowerCase();

      const matchesQuery = q === '' || searchText.includes(q);

      const matchesFilter =
        filter === 'Semua' ||
        (filter === 'Tersedia' && book.available) ||
        (filter === 'E-book' && book.format === 'E-book') ||
        (filter === 'Buku fisik' && book.format === 'Buku fisik') ||
        (filter === 'Terbaru' && book.year >= 2024);

      const matchesCategory =
        categoryFilter === 'Semua kategori' ||
        book.category === categoryFilter;

      const matchesAvailability =
        availabilityFilter === 'Semua' ||
        (availabilityFilter === 'Tersedia' && book.available) ||
        (availabilityFilter === 'Tidak tersedia' && !book.available);

      const matchesFormat =
        formatFilter === 'Semua format' || book.format === formatFilter;

      const matchesYear =
        yearFilter === 'Semua tahun' ||
        (yearFilter === '2024–2026' && book.year >= 2024) ||
        (yearFilter === 'Sebelum 2024' && book.year < 2024);

      return (
        matchesQuery &&
        matchesFilter &&
        matchesCategory &&
        matchesAvailability &&
        matchesFormat &&
        matchesYear
      );
    });

    if (sort === 'Terbaru') {
      data.sort((a, b) => b.year - a.year);
    } else if (sort === 'Judul A–Z') {
      data.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sort === 'Rating tertinggi') {
      data.sort((a, b) => Number(b.rating) - Number(a.rating));
    }

    return data;
  }, [
    books,
    query,
    filter,
    categoryFilter,
    availabilityFilter,
    formatFilter,
    yearFilter,
    sort,
  ]);

  const openBook = (book: Book) => {
    setSelected(book);
    go('detail');
  };

  const openReader = (book: Book) => {
    setSelected(book);
    setLastReadId(book.id);
    if (progress[book.id] === undefined) {
      setProgress((current) => ({ ...current, [book.id]: 10 }));
    }
    if (chapters[book.id] === undefined) {
      setChapters((current) => ({ ...current, [book.id]: 1 }));
    }
    go('reader');
  };

  const requireAccount = (actionLabel: string): boolean => {
    if (isAuthenticated) return true;
    Alert.alert(
      'Login Diperlukan',
      `Silakan masuk atau daftar akun untuk ${actionLabel}.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Masuk / Daftar',
          onPress: () => setGuestMode(false),
        },
      ]
    );
    return false;
  };

  const handleLogout = () => {
    Alert.alert('Keluar akun?', 'Anda akan keluar dari sesi saat ini.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluar',
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
          setGuestMode(false);
          setPage('home');
          showToast('Berhasil keluar dari akun.', 'info');
        },
      },
    ]);
  };

  const toggleWish = (bookId: number = selected.id) => {
    if (!requireAccount('menyimpan Wishlist')) return;

    const exists = wishlist.includes(bookId);
    setWishlist((current) =>
      exists ? current.filter((id) => id !== bookId) : [...current, bookId]
    );
    showToast(
      exists ? 'Dihapus dari Wishlist' : 'Disimpan ke Wishlist',
      exists ? 'info' : 'success'
    );
  };

  const startBorrow = () => {
    if (!requireAccount('melakukan simulasi peminjaman')) return;

    if (borrowed.includes(selected.id)) {
      showToast('Buku ini sudah ada di daftar pinjaman Anda.', 'info');
      go('collection');
      setTab('Dipinjam');
      return;
    }

    if (!selected.available) {
      Alert.alert(
        'Belum tersedia',
        'Buku ini sedang tidak tersedia untuk dipinjam.'
      );
      return;
    }

    go('confirm');
  };

  const confirmBorrow = () => {
    if (!selected.available) {
      Alert.alert('Tidak tersedia', 'Buku ini sudah tidak tersedia.');
      return;
    }

    const { borrowedAt, dueDate } = addDaysISO(loanDuration);
    const newRecord: LoanRecord = {
      id: `sim-${Date.now()}`,
      bookId: selected.id,
      title: selected.title,
      author: selected.author,
      format: selected.format,
      durationDays: loanDuration,
      borrowedAt,
      dueDate,
      status: 'Dipinjam',
    };

    setBorrowed((current) =>
      current.includes(selected.id) ? current : [...current, selected.id]
    );
    setLoanHistory((current) => [newRecord, ...current]);
    setLastReadId(selected.id);

    setBooks((current) =>
      current.map((book) =>
        book.id === selected.id
          ? { ...book, available: false, availableCopies: 0 }
          : book
      )
    );
    setSelected((current) => ({
      ...current,
      available: false,
      availableCopies: 0,
    }));

    showToast(
      `Simulasi pinjam "${selected.title}" (${loanDuration} hari) berhasil.`,
      'success'
    );
    go('collection');
    setTab('Dipinjam');
  };

  const returnSimulatedLoan = (bookId: number) => {
    const book = books.find((item) => item.id === bookId);
    Alert.alert(
      'Kembalikan buku?',
      `Akhiri simulasi peminjaman untuk "${book?.title ?? 'buku ini'}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Kembalikan',
          onPress: () => {
            setBorrowed((current) => current.filter((id) => id !== bookId));
            setLoanHistory((current) =>
              current.map((rec) =>
                rec.bookId === bookId && rec.status === 'Dipinjam'
                  ? {
                      ...rec,
                      status: 'Dikembalikan',
                      returnedAt: new Date().toISOString(),
                    }
                  : rec
              )
            );
            setBooks((current) =>
              current.map((b) =>
                b.id === bookId
                  ? { ...b, available: true, availableCopies: 1 }
                  : b
              )
            );
            if (selected.id === bookId) {
              setSelected((current) => ({
                ...current,
                available: true,
                availableCopies: 1,
              }));
            }
            showToast('Buku dikembalikan ke katalog simulasi.', 'info');
          },
        },
      ]
    );
  };

  // CRUD Kelola Buku (Khusus Admin)
  const openAddBook = () => {
    if (!isAdmin) {
      Alert.alert('Akses ditolak', 'Menu Kelola Buku hanya untuk Admin.');
      return;
    }
    setEditingId(null);
    setBookForm({ ...emptyBookForm });
    setBookModal(true);
  };

  const openEditBook = (book: Book) => {
    if (!isAdmin) {
      Alert.alert('Akses ditolak', 'Menu Kelola Buku hanya untuk Admin.');
      return;
    }
    setEditingId(book.id);
    setBookForm({
      title: book.title,
      author: book.author,
      publisher: book.publisher,
      year: String(book.year),
      pages: String(book.pages),
      rating: String(book.rating),
      format: book.format,
      category: book.category,
      available: book.available,
      description: book.description,
      color: book.color,
      ink: book.ink,
    });
    setBookModal(true);
  };

  const saveBook = async () => {
    if (!isAdmin) {
      Alert.alert('Akses ditolak', 'Hanya Admin yang dapat menyimpan buku.');
      return;
    }
    const trimmedTitle = bookForm.title.trim();
    const trimmedAuthor = bookForm.author.trim();
    const yearNum = Number(bookForm.year.trim());
    const pagesNum = Number(bookForm.pages.trim());
    const rawRating = bookForm.rating.trim().replace(',', '.');
    const ratingNum = rawRating === '' ? 0 : Number(rawRating);

    if (!trimmedTitle || !trimmedAuthor) {
      Alert.alert('Data belum lengkap', 'Judul dan penulis wajib diisi.');
      return;
    }

    if (
      !Number.isInteger(yearNum) ||
      !Number.isInteger(pagesNum) ||
      yearNum <= 0 ||
      pagesNum <= 0
    ) {
      Alert.alert(
        'Data tidak valid',
        'Tahun dan jumlah halaman harus berupa bilangan bulat positif.'
      );
      return;
    }

    if (!Number.isFinite(ratingNum) || ratingNum < 0 || ratingNum > 5) {
      Alert.alert(
        'Rating tidak valid',
        'Rating harus berupa angka dari 0 sampai 5.'
      );
      return;
    }

    const payload = {
      title: trimmedTitle,
      author: trimmedAuthor,
      publisher: bookForm.publisher.trim() || '-',
      year: yearNum,
      publication_year: yearNum,
      pages: pagesNum,
      rating: Number(ratingNum.toFixed(1)),
      format: bookForm.format,
      category: bookForm.category.trim() || 'Umum',
      available: bookForm.available,
      available_copies: bookForm.available ? 1 : 0,
      description: bookForm.description.trim(),
      color: bookForm.color,
      ink: bookForm.ink,
    };

    try {
      setSavingBook(true);

      if (editingId === null) {
        const { data, error } = await supabase
          .from('books')
          .insert(payload)
          .select()
          .maybeSingle();

        if (error) throw error;
        if (!data) {
          throw new Error(
            'Data buku baru tidak dikembalikan oleh server. Periksa izin INSERT/SELECT tabel books di Supabase.'
          );
        }

        const newBook = mapRowToBook(data);

        setBooks((current) => {
          const base = usingSeedFallback ? [] : current;
          return [...base, newBook].sort((a, b) => a.id - b.id);
        });
        setUsingSeedFallback(false);
        showToast('Buku baru berhasil ditambahkan.', 'success');
      } else {
        const { data, error } = await supabase
          .from('books')
          .update(payload)
          .eq('id', editingId)
          .select()
          .maybeSingle();

        if (error) throw error;
        if (!data) {
          throw new Error(
            'Buku tidak ditemukan di database Supabase atau tidak memiliki izin UPDATE.'
          );
        }

        const updatedBook = mapRowToBook(data);

        setBooks((current) =>
          current.map((book) => (book.id === editingId ? updatedBook : book))
        );

        if (selected.id === editingId) {
          setSelected(updatedBook);
        }

        showToast('Data buku berhasil diperbarui.', 'success');
      }

      setBookModal(false);
      setEditingId(null);
      setBookForm({ ...emptyBookForm });
    } catch (error: any) {
      console.log('GAGAL MENYIMPAN BUKU:', error?.message);
      Alert.alert(
        'Gagal menyimpan',
        formatSupabaseError(error, 'Terjadi kesalahan saat menyimpan buku.')
      );
    } finally {
      setSavingBook(false);
    }
  };

  const deleteBook = (id: number) => {
    if (!isAdmin) {
      Alert.alert('Akses ditolak', 'Hanya Admin yang dapat menghapus buku.');
      return;
    }
    Alert.alert(
      'Hapus buku?',
      'Buku ini akan dihapus dari database Supabase. Tindakan ini tidak dapat dibatalkan.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              const { data, error } = await supabase
                .from('books')
                .delete()
                .eq('id', id)
                .select('id');

              if (error) throw error;
              if (!data || data.length === 0) {
                throw new Error(
                  'Buku tidak ditemukan di database atau tidak memiliki izin DELETE pada tabel books.'
                );
              }

              setBooks((current) => {
                const next = current.filter((book) => book.id !== id);
                if (selected.id === id) {
                  setSelected(next[0] ?? seed[0]);
                }
                return next;
              });

              setWishlist((current) =>
                current.filter((bookId) => bookId !== id)
              );
              setBorrowed((current) =>
                current.filter((bookId) => bookId !== id)
              );
              setProgress((current) => {
                const updated = { ...current };
                delete updated[id];
                return updated;
              });

              showToast('Buku berhasil dihapus.', 'info');
            } catch (error: any) {
              console.log('GAGAL MENGHAPUS BUKU:', error?.message);
              Alert.alert(
                'Gagal menghapus',
                formatSupabaseError(
                  error,
                  'Terjadi kesalahan saat menghapus buku.'
                )
              );
            }
          },
        },
      ]
    );
  };

  const navItems: [Page, string, string][] = [
    ['home', 'Beranda', 'home-outline'],
    ['explore', 'Jelajahi', 'view-grid-outline'],
    ['search', 'Cari', 'magnify'],
    ['collection', 'Koleksi', 'bookshelf'],
    ['profile', 'Profil', 'account-outline'],
  ];

  const activeContinueBook =
    books.find((item) => item.id === lastReadId) ??
    books.find((item) => borrowed.includes(item.id)) ??
    books[0];

  const renderHome = () => (
    <>
      <View style={s.topBrand}>
        <View style={[s.brandIcon, { backgroundColor: theme.blue }]}>
          <Icon name="book-open-page-variant" color="white" size={19} />
        </View>

        <View>
          <Text style={[s.brand, { color: theme.blue }]}>TULIB</Text>
          <Text style={[s.brandSub, { color: theme.muted }]}>
            SMART DISCOVERY
          </Text>
        </View>

        <View style={{ flex: 1 }} />

        <Pressable
          onPress={() => go('profile')}
          style={[
            s.chip,
            {
              backgroundColor:
                role === 'admin'
                  ? theme.warnBg
                  : role === 'user'
                    ? theme.green
                    : theme.pale,
              paddingVertical: 5,
              paddingHorizontal: 9,
            },
          ]}
        >
          <Text
            style={{
              fontSize: 9,
              fontWeight: '700',
              color:
                role === 'admin'
                  ? theme.gold
                  : role === 'user'
                    ? theme.greenInk
                    : theme.muted,
            }}
          >
            {role === 'admin'
              ? 'ADMIN'
              : role === 'user'
                ? 'PENGGUNA'
                : 'TAMU'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => go('profile')}
          style={[
            s.avatar,
            { backgroundColor: theme.pale, borderColor: theme.line },
          ]}
        >
          <Text style={[s.avatarText, { color: theme.blue }]}>
            {isAuthenticated ? getInitials(user) : 'TM'}
          </Text>
        </Pressable>
      </View>

      {isAdmin && (
        <Pressable
          onPress={() => go('manageBooks')}
          style={[
            s.notice,
            { backgroundColor: theme.pale, justifyContent: 'space-between' },
          ]}
        >
          <Icon name="shield-crown-outline" color={theme.blue} size={20} />
          <View style={{ flex: 1 }}>
            <Text style={[s.bookTitle, { color: theme.ink }]}>
              Mode Admin Aktif
            </Text>
            <Text style={[s.tiny, { color: theme.muted }]}>
              Ketuk untuk mengelola katalog buku (CRUD Supabase)
            </Text>
          </View>
          <Icon name="chevron-right" color={theme.blue} size={20} />
        </Pressable>
      )}

      <Text style={[s.eyebrow, { color: theme.blue }]}>
        SELAMAT DATANG KEMBALI
      </Text>

      <Text
        style={[
          s.heroTitle,
          {
            color: theme.ink,
            fontSize: isCompact ? 22 : isTablet ? 30 : 26,
            lineHeight: isCompact ? 26 : isTablet ? 35 : 30,
          },
        ]}
      >
        Temukan bacaan{'\n'}yang berarti,{' '}
        {isAuthenticated ? user.split(' ')[0] : 'Tamu'}.
      </Text>

      <Pressable
        style={[
          s.searchBox,
          { backgroundColor: theme.card, borderColor: theme.line },
        ]}
        onPress={() => go('search')}
      >
        <Icon name="magnify" size={19} color={theme.muted} />
        <Text style={[s.searchPlaceholder, { color: theme.muted }]}>
          Cari judul, penulis, atau penerbit
        </Text>
      </Pressable>

      <Pressable
        style={[s.feature, { backgroundColor: theme.blue2 }]}
        onPress={() => {
          setCat('Kota & Masyarakat');
          go('category');
        }}
      >
        <Text style={s.featureEyebrow}>✦ PILIHAN UNTUKMU</Text>
        <Text style={s.featureTitle}>
          Cerita tentang kota{'\n'}dan manusia
        </Text>
        <Text style={s.featureSub}>
          Ditutur dari topik yang kamu jelajahi
        </Text>
        <Text style={s.featureLink}>Lihat kurasi →</Text>
        <View style={s.featureShape1} />
        <View style={s.featureShape2} />
      </Pressable>

      <View style={s.sectionHead}>
        <Text style={[s.sectionTitle, { color: theme.ink }]}>
          Lanjut membaca
        </Text>
        <Pressable onPress={() => go('collection')}>
          <Text style={[s.link, { color: theme.blue }]}>Koleksi saya ›</Text>
        </Pressable>
      </View>

      {activeContinueBook ? (
        <Pressable
          style={[
            s.continueCard,
            { backgroundColor: theme.card, borderColor: theme.line },
          ]}
          onPress={() => openReader(activeContinueBook)}
        >
          <Cover book={activeContinueBook} size={isCompact ? 68 : 76} />

          <View style={{ flex: 1, gap: 5 }}>
            <Text style={[s.tiny, { color: theme.blue, fontWeight: '700' }]}>
              ◉ SEDANG DIBACA
            </Text>
            <Text
              style={[s.bookTitle, { color: theme.ink }]}
              numberOfLines={1}
            >
              {activeContinueBook.title}
            </Text>
            <Text style={[s.muted, { color: theme.muted }]} numberOfLines={1}>
              {activeContinueBook.author}
            </Text>

            <View style={[s.progressTrack, { backgroundColor: theme.pale }]}>
              <View
                style={[
                  s.progressFill,
                  {
                    width: `${progress[activeContinueBook.id] ?? 0}%`,
                    backgroundColor: theme.blue,
                  },
                ]}
              />
            </View>

            <Text style={[s.tiny, { color: theme.muted }]}>
              {progress[activeContinueBook.id] ?? 0}% selesai · Bab{' '}
              {chapters[activeContinueBook.id] ?? 1} dari 10
            </Text>
          </View>

          <Icon name="arrow-right-circle" size={24} color={theme.blue} />
        </Pressable>
      ) : (
        <EmptyState
          icon="book-open-variant"
          title="Belum ada bacaan aktif"
          message="Pilih buku dari katalog untuk mulai membaca."
          actionLabel="Cari buku"
          onAction={() => go('search')}
          theme={theme}
        />
      )}

      <View style={s.sectionHead}>
        <Text style={[s.sectionTitle, { color: theme.ink }]}>
          Populer pekan ini
        </Text>
        <Pressable onPress={() => go('search')}>
          <Text style={[s.link, { color: theme.blue }]}>Lihat semua ›</Text>
        </Pressable>
      </View>

      {booksLoading ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ActivityIndicator size="small" color={theme.blue} />
          <Text style={[s.tiny, { color: theme.muted }]}>
            Memuat katalog buku...
          </Text>
        </View>
      ) : booksError ? (
        <ErrorBanner
          message={booksError}
          onRetry={() => loadBooks()}
          theme={theme}
        />
      ) : (
        <Text style={[s.tiny, { color: theme.muted }]}>
          {books.length} buku tersedia{' '}
          {usingSeedFallback ? '(mode contoh lokal)' : 'dari database TULIB'}
        </Text>
      )}

      {books.length === 0 ? (
        <EmptyState
          icon="bookshelf"
          title="Katalog masih kosong"
          message="Tambahkan buku lewat menu Profil → Kelola Buku."
          theme={theme}
        />
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingVertical: 2 }}
        >
          {books.slice(0, 8).map((book) => (
            <Pressable
              key={book.id}
              onPress={() => openBook(book)}
              style={{ width: isCompact ? 104 : 114, gap: 4 }}
            >
              <Cover book={book} size={isCompact ? 100 : 110} />
              <Text
                style={[s.bookTitle, { color: theme.ink }]}
                numberOfLines={2}
              >
                {book.title}
              </Text>
              <Text style={[s.tiny, { color: theme.muted }]} numberOfLines={1}>
                {book.author}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </>
  );

  const renderExplore = () => (
    <>
      <PageHeader
        title="Jelajahi"
        sub="Temukan bacaan lewat topik dan format"
        back={false}
        theme={theme}
        right={
          <IconButton
            name="magnify"
            onPress={() => go('search')}
            theme={theme}
          />
        }
      />

      <Pressable
        style={s.exploreBanner}
        onPress={() => {
          setCat('Kota & Masyarakat');
          go('category');
        }}
      >
        <Text style={s.featureEyebrow}>KURASI EDITOR</Text>
        <Text style={s.exploreTitle}>
          Membaca ruang,{'\n'}memahami manusia
        </Text>
        <Text style={s.whitePill}>Buka koleksi →</Text>
      </Pressable>

      <Text style={[s.sectionTitle, { color: theme.ink }]}>
        Jelajahi berdasarkan topik
      </Text>

      {allCategories.map((name, idx) => {
        const meta = categoryMeta.find((item) => item[0] === name) ?? [
          name,
          'book-outline',
          '#EAF0FA',
          '#3448A8',
        ];
        const count = books.filter((b) => b.category === name).length;

        return (
          <Pressable
            key={`${name}-${idx}`}
            style={[
              s.categoryRow,
              { backgroundColor: theme.card, borderColor: theme.line },
            ]}
            onPress={() => {
              setCat(name);
              go('category');
            }}
          >
            <View style={[s.categoryIcon, { backgroundColor: meta[2] }]}>
              <Icon name={meta[1] as any} color={meta[3]} size={20} />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[s.bookTitle, { color: theme.ink }]}>{name}</Text>
              <Text style={[s.tiny, { color: theme.muted }]}>
                {count} judul tersedia
              </Text>
            </View>

            <Icon name="chevron-right" color={theme.muted} size={20} />
          </Pressable>
        );
      })}

      <Text style={[s.sectionTitle, { marginTop: 8, color: theme.ink }]}>
        Pilih format
      </Text>

      <View style={s.chipRow}>
        {(['E-book', 'Buku fisik'] as const).map((fmt) => (
          <Pressable
            key={fmt}
            onPress={() => {
              resetFilters();
              setFilter(fmt);
              setFormatFilter(fmt);
              go('search');
            }}
            style={[s.chip, { backgroundColor: theme.pale }]}
          >
            <Text style={{ fontSize: 11, color: theme.ink, fontWeight: '600' }}>
              {fmt} →
            </Text>
          </Pressable>
        ))}
      </View>
    </>
  );

  const renderCollection = () => (
    <>
      <PageHeader
        title="Koleksi Saya"
        sub="Bacaan yang kamu simpan dan pinjam"
        back={false}
        theme={theme}
      />

      {!isAuthenticated ? (
        <EmptyState
          icon="account-lock-outline"
          title="Masuk untuk melihat koleksi"
          message="Wishlist, daftar pinjaman simulasi, dan pengingat pengembalian tersimpan per akun Anda."
          actionLabel="Masuk / Daftar"
          onAction={() => setGuestMode(false)}
          theme={theme}
        />
      ) : (
        <>
          <View style={[s.segment, { backgroundColor: theme.segmentBg }]}>
            <Pressable
              onPress={() => setTab('Dipinjam')}
              style={[
                s.segmentItem,
                tab === 'Dipinjam' && [
                  s.segmentActive,
                  { backgroundColor: theme.card },
                ],
              ]}
            >
              <Text style={[s.segmentText, { color: theme.ink }]}>
                Dipinjam ({borrowed.length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setTab('Wishlist')}
              style={[
                s.segmentItem,
                tab === 'Wishlist' && [
                  s.segmentActive,
                  { backgroundColor: theme.card },
                ],
              ]}
            >
              <Text style={[s.segmentText, { color: theme.ink }]}>
                Wishlist ({wishlist.length})
              </Text>
            </Pressable>
          </View>

          {tab === 'Dipinjam' ? (
            <>
              <Text style={[s.tiny, { color: theme.muted, fontWeight: '700' }]}>
                SEDANG DIPINJAM (SIMULASI)
              </Text>

              {borrowed.length > 0 ? (
                borrowed.map((id) => {
                  const book = books.find((item) => item.id === id);
                  if (!book) return null;

                  return (
                    <BookRowCard
                      key={id}
                      book={book}
                      progressValue={progress[book.id] ?? 0}
                      actionLabel="Lanjut membaca"
                      onOpen={() => openBook(book)}
                      onAction={() => openReader(book)}
                      theme={theme}
                      compact={isCompact}
                      secondaryAction={
                        <Pressable
                          onPress={() => returnSimulatedLoan(book.id)}
                          style={[
                            s.smallButton,
                            { backgroundColor: theme.pale },
                          ]}
                        >
                          <Text
                            style={[
                              s.smallButtonText,
                              { color: theme.blue },
                            ]}
                          >
                            Kembalikan
                          </Text>
                        </Pressable>
                      }
                    />
                  );
                })
              ) : (
                <EmptyState
                  icon="book-check-outline"
                  title="Belum ada buku dipinjam"
                  message="Pinjam buku dari halaman detail untuk mencoba simulasi peminjaman."
                  actionLabel="Cari buku"
                  onAction={() => go('search')}
                  theme={theme}
                />
              )}

              <View style={[s.notice, { backgroundColor: theme.pale }]}>
                <Icon name="bell-outline" color={theme.blue} size={18} />
                <View style={{ flex: 1 }}>
                  <Text style={[s.bookTitle, { color: theme.ink }]}>
                    Pengingat pengembalian
                  </Text>
                  <Text style={[s.tiny, { color: theme.muted }]}>
                    {notifications
                      ? 'Notifikasi pengingat aktif (1 hari sebelum batas simulasi berakhir).'
                      : 'Notifikasi pengingat sedang dimatikan di Pengaturan.'}
                  </Text>
                </View>
              </View>
            </>
          ) : wishlist.length > 0 ? (
            wishlist.map((id) => {
              const book = books.find((item) => item.id === id);
              if (!book) return null;

              return (
                <BookRowCard
                  key={id}
                  book={book}
                  progressValue={progress[book.id]}
                  onOpen={() => openBook(book)}
                  theme={theme}
                  compact={isCompact}
                  secondaryAction={
                    <Pressable
                      onPress={() => toggleWish(book.id)}
                      style={[
                        s.smallButton,
                        { backgroundColor: theme.dangerBg },
                      ]}
                    >
                      <Text style={[s.smallButtonText, { color: theme.danger }]}>
                        Hapus
                      </Text>
                    </Pressable>
                  }
                />
              );
            })
          ) : (
            <EmptyState
              icon="bookmark-outline"
              title="Wishlist masih kosong"
              message="Tekan ikon penanda di halaman Detail Buku untuk menyimpan bacaan favorit."
              actionLabel="Jelajahi katalog"
              onAction={() => go('explore')}
              theme={theme}
            />
          )}
        </>
      )}
    </>
  );

  const renderProfile = () => (
    <>
      <PageHeader
        title="Profil"
        back={false}
        theme={theme}
        right={
          <IconButton
            name="cog-outline"
            onPress={() => go('settings')}
            theme={theme}
          />
        }
      />

      {!isAuthenticated ? (
        <View
          style={{
            backgroundColor: theme.card,
            borderColor: theme.line,
            borderWidth: 1,
            borderRadius: 16,
            padding: 16,
            gap: 12,
          }}
        >
          <View style={s.rowBetween}>
            <Icon name="account-circle-outline" size={34} color={theme.blue} />
            <View style={{ flex: 1 }}>
              <Text style={[s.sectionTitle, { color: theme.ink }]}>
                Mode Tamu
              </Text>
              <Text style={[s.tiny, { color: theme.muted }]}>
                Anda sedang menjelajah tanpa login. Masuk atau daftar untuk
                mengakses fitur penuh sesuai hak akses.
              </Text>
            </View>
          </View>

          <Pressable
            style={[s.primaryButton, { backgroundColor: theme.blue }]}
            onPress={() => setGuestMode(false)}
          >
            <Icon name="login" color="white" size={18} />
            <Text style={s.primaryText}>Masuk / Daftar Akun</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {profileSetupMissing && (
            <View style={[s.notice, { backgroundColor: theme.warnBg }]}>
              <Icon name="alert-outline" color={theme.gold} size={20} />
              <Text style={[s.tiny, { color: theme.ink, flex: 1 }]}>
                Sinkronisasi tabel "profiles" belum aktif (
                {profileSetupError || 'perlu setup SQL'}). Jalankan isi file
                supabase-auth-rbac.sql di SQL Editor Supabase, lalu tekan
                "Sinkronkan Hak Akses Akun".
              </Text>
            </View>
          )}

          <View
            style={[
              s.profileCard,
              { backgroundColor: theme.card, borderColor: theme.line },
            ]}
          >
            <View
              style={[
                s.avatar,
                { backgroundColor: theme.pale, borderColor: theme.line },
              ]}
            >
              <Text style={[s.avatarText, { color: theme.blue }]}>
                {getInitials(user)}
              </Text>
            </View>

            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <Text style={[s.bookTitle, { color: theme.ink }]}>{user}</Text>
                <View
                  style={[
                    s.chip,
                    {
                      backgroundColor: isAdmin ? theme.warnBg : theme.green,
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 9,
                      fontWeight: '700',
                      color: isAdmin ? theme.gold : theme.greenInk,
                    }}
                  >
                    {isAdmin ? 'Admin' : 'Pengguna'}
                  </Text>
                </View>
              </View>
              <Text style={[s.tiny, { color: theme.muted }]} numberOfLines={1}>
                {authProfile?.email}
              </Text>
              <Text style={[s.tiny, { color: theme.muted }]}>
                {memberId} · {memberCity}
              </Text>
            </View>

            <Pressable onPress={() => setProfileModal(true)}>
              <Text style={[s.link, { color: theme.blue }]}>Edit</Text>
            </Pressable>
          </View>

          <View
            style={[
              s.memberCard,
              { backgroundColor: isAdmin ? '#213275' : '#30449C' },
            ]}
          >
            <Text style={s.featureEyebrow}>
              {isAdmin
                ? '▣ ADMINISTRATOR TULIB'
                : '▣ KEANGGOTAAN DIGITAL PENGGUNA'}
            </Text>
            <Text style={s.memberName}>{user}</Text>
            <Text style={s.tinyWhite}>
              {isAdmin ? 'HAK AKSES: ADMIN' : 'HAK AKSES: PENGGUNA'} ·{' '}
              {memberId} · {memberCity.toUpperCase()}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[
              [
                'Wishlist',
                String(wishlist.length),
                () => {
                  setTab('Wishlist');
                  go('collection');
                },
              ],
              ['Dipinjam', String(borrowed.length), () => go('loans')],
              [
                'Dibaca',
                String(Object.keys(progress).length),
                () => go('history'),
              ],
            ].map(([label, val, onTap]: any) => (
              <Pressable
                key={label}
                onPress={onTap}
                style={{
                  flex: 1,
                  backgroundColor: theme.card,
                  borderWidth: 1,
                  borderColor: theme.line,
                  borderRadius: 12,
                  padding: 12,
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                <Text style={[s.sectionTitle, { color: theme.blue }]}>
                  {val}
                </Text>
                <Text style={[s.tiny, { color: theme.muted }]}>{label}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={[s.tiny, { color: theme.muted, fontWeight: '700' }]}>
            AKTIVITAS & HAK AKSES
          </Text>

          {isAdmin && (
            <Pressable
              style={[s.menuRow, { borderBottomColor: theme.line }]}
              onPress={() => go('manageBooks')}
            >
              <Icon name="book-cog-outline" size={20} color={theme.gold} />
              <View style={{ flex: 1 }}>
                <Text style={[s.bookTitle, { color: theme.ink }]}>
                  Kelola Buku (Admin)
                </Text>
                <Text style={[s.tiny, { color: theme.muted }]}>
                  Tambah, edit, hapus katalog buku di Supabase
                </Text>
              </View>
              <Icon name="chevron-right" color={theme.muted} size={20} />
            </Pressable>
          )}

          <Pressable
            style={[s.menuRow, { borderBottomColor: theme.line }]}
            onPress={() => go('history')}
          >
            <Icon name="history" size={20} color={theme.blue} />
            <View style={{ flex: 1 }}>
              <Text style={[s.bookTitle, { color: theme.ink }]}>
                Riwayat Membaca
              </Text>
              <Text style={[s.tiny, { color: theme.muted }]}>
                Lihat progres dan aktivitas bacaan
              </Text>
            </View>
            <Icon name="chevron-right" color={theme.muted} size={20} />
          </Pressable>

          <Pressable
            style={[s.menuRow, { borderBottomColor: theme.line }]}
            onPress={() => go('loans')}
          >
            <Icon name="book-check-outline" size={20} color={theme.blue} />
            <View style={{ flex: 1 }}>
              <Text style={[s.bookTitle, { color: theme.ink }]}>
                Status Peminjaman
              </Text>
              <Text style={[s.tiny, { color: theme.muted }]}>
                Detail pinjaman aktif & riwayat simulasi
              </Text>
            </View>
            <Icon name="chevron-right" color={theme.muted} size={20} />
          </Pressable>

          <Pressable
            style={[s.menuRow, { borderBottomColor: theme.line }]}
            onPress={async () => {
              await loadUserProfile(session);
              showToast('Profil & hak akses disinkronkan.', 'info');
            }}
          >
            <Icon name="refresh" size={20} color={theme.blue} />
            <View style={{ flex: 1 }}>
              <Text style={[s.bookTitle, { color: theme.ink }]}>
                Sinkronkan Hak Akses Akun
              </Text>
              <Text style={[s.tiny, { color: theme.muted }]}>
                Muat ulang role terbaru dari Supabase
              </Text>
            </View>
            <Icon name="chevron-right" color={theme.muted} size={20} />
          </Pressable>
        </>
      )}

      <Text
        style={[
          s.tiny,
          { marginTop: 10, color: theme.muted, fontWeight: '700' },
        ]}
      >
        PREFERENSI
      </Text>

      <View style={[s.menuRow, { borderBottomColor: theme.line }]}>
        <Icon name="bell-outline" size={20} color={theme.blue} />
        <View style={{ flex: 1 }}>
          <Text style={[s.bookTitle, { color: theme.ink }]}>Notifikasi</Text>
          <Text style={[s.tiny, { color: theme.muted }]}>
            Pengingat dan rekomendasi
          </Text>
        </View>
        <Switch
          value={notifications}
          onValueChange={(val) => {
            setNotifications(val);
            showToast(
              val ? 'Notifikasi diaktifkan' : 'Notifikasi dinonaktifkan',
              'info'
            );
          }}
          trackColor={{ true: theme.blue }}
        />
      </View>

      <Pressable
        style={[s.menuRow, { borderBottomColor: theme.line }]}
        onPress={() => {
          setDark((value) => {
            const next = !value;
            showToast(
              next ? 'Mode gelap diaktifkan' : 'Mode terang diaktifkan',
              'info'
            );
            return next;
          });
        }}
      >
        <Icon name="theme-light-dark" size={20} color={theme.blue} />
        <View style={{ flex: 1 }}>
          <Text style={[s.bookTitle, { color: theme.ink }]}>Tampilan</Text>
          <Text style={[s.tiny, { color: theme.muted }]}>
            {dark ? 'Mode gelap' : 'Mode terang'}
          </Text>
        </View>
        <Icon name="chevron-right" color={theme.muted} size={20} />
      </Pressable>

      <Pressable
        style={[s.menuRow, { borderBottomColor: theme.line }]}
        onPress={() =>
          Alert.alert(
            'Privasi & Keamanan',
            'Autentikasi dikelola oleh Supabase Auth dengan hak akses Admin & Pengguna (RLS), sedangkan progres baca lokal disimpan di AsyncStorage perangkat.'
          )
        }
      >
        <Icon name="shield-check-outline" size={20} color={theme.blue} />
        <View style={{ flex: 1 }}>
          <Text style={[s.bookTitle, { color: theme.ink }]}>
            Privasi & Keamanan
          </Text>
          <Text style={[s.tiny, { color: theme.muted }]}>
            Informasi autentikasi & penyimpanan data
          </Text>
        </View>
        <Icon name="chevron-right" color={theme.muted} size={20} />
      </Pressable>

      {isAuthenticated && (
        <Pressable
          onPress={handleLogout}
          style={[
            s.primaryButton,
            { backgroundColor: theme.dangerBg, marginTop: 10 },
          ]}
        >
          <Icon name="logout" color={theme.danger} size={18} />
          <Text style={[s.primaryText, { color: theme.danger }]}>
            Keluar dari Akun
          </Text>
        </Pressable>
      )}
    </>
  );

  const renderDetail = () => {
    const isBorrowed = borrowed.includes(selected.id);
    const isWished = wishlist.includes(selected.id);
    const similarBooks = books
      .filter(
        (book) =>
          book.id !== selected.id && book.category === selected.category
      )
      .slice(0, 2);

    return (
      <>
        <PageHeader
          title="Detail Buku"
          onBack={() => go('home')}
          theme={theme}
        />

        <View style={s.detailTop}>
          <Cover book={selected} size={isCompact ? 98 : 114} />

          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[s.tiny, { color: theme.muted, fontWeight: '700' }]}>
              {selected.format.toUpperCase()} ·{' '}
              {selected.format === 'E-book' ? 'EPUB' : 'CETAK'}
            </Text>
            <Text style={[s.detailTitle, { color: theme.ink }]}>
              {selected.title}
            </Text>
            <Text style={[s.muted, { color: theme.muted }]}>
              oleh {selected.author}
            </Text>
            <Text style={[s.tiny, { color: theme.muted }]}>
              ★ {selected.rating} · {selected.pages} halaman
            </Text>
          </View>
        </View>

        <View
          style={[
            s.availability,
            {
              backgroundColor: isBorrowed
                ? theme.pale
                : selected.available
                  ? theme.green
                  : theme.warnBg,
            },
          ]}
        >
          <Icon
            name={
              isBorrowed
                ? 'book-check-outline'
                : selected.available
                  ? 'check-circle'
                  : 'alert-circle'
            }
            color={
              isBorrowed
                ? theme.blue
                : selected.available
                  ? theme.greenInk
                  : theme.gold
            }
            size={20}
          />

          <View style={{ flex: 1 }}>
            <Text style={[s.bookTitle, { color: theme.ink }]}>
              {isBorrowed
                ? 'Sedang kamu pinjam (Simulasi)'
                : selected.available
                  ? 'Tersedia untuk dipinjam'
                  : 'Sedang tidak tersedia'}
            </Text>
            <Text style={[s.tiny, { color: theme.muted }]}>
              {isBorrowed
                ? 'Kamu bisa langsung membaca atau mengembalikannya dari Koleksi.'
                : selected.available
                  ? 'Masa pinjam simulasi hingga 14 hari'
                  : 'Silakan cek kembali nanti'}
            </Text>
          </View>

          <Text style={[s.tiny, { color: theme.muted }]}>
            {selected.availableCopies ?? (selected.available ? 1 : 0)} salinan
          </Text>
        </View>

        <View style={s.rowBetween}>
          <Pressable
            style={[
              s.primaryButton,
              {
                flex: 1,
                backgroundColor: isBorrowed
                  ? theme.greenInk
                  : selected.available
                    ? theme.blue
                    : theme.muted,
              },
            ]}
            onPress={isBorrowed ? () => openReader(selected) : startBorrow}
          >
            <Icon
              name={isBorrowed ? 'book-open-page-variant' : 'book-open-variant'}
              color="white"
              size={18}
            />
            <Text style={s.primaryText}>
              {isBorrowed ? 'Lanjut membaca' : 'Pinjam buku'}
            </Text>
          </Pressable>

          <Pressable
            style={[
              s.iconButton,
              {
                height: 44,
                width: 44,
                borderColor: isWished ? theme.blue : theme.line,
                backgroundColor: isWished ? theme.pale : theme.card,
              },
            ]}
            onPress={() => toggleWish(selected.id)}
          >
            <Icon
              name={isWished ? 'bookmark' : 'bookmark-outline'}
              color={theme.blue}
              size={22}
            />
          </Pressable>
        </View>

        <View
          style={[
            s.metaRow,
            { backgroundColor: theme.card, borderColor: theme.line },
          ]}
        >
          {[
            ['Terbit', String(selected.year)],
            ['Bahasa', 'Indonesia'],
            ['Penerbit', selected.publisher],
          ].map(([label, value], index) => (
            <View
              key={label}
              style={[
                s.metaCell,
                index < 2 && {
                  borderRightWidth: 1,
                  borderRightColor: theme.line,
                },
              ]}
            >
              <Text style={[s.tiny, { color: theme.muted }]}>{label}</Text>
              <Text
                style={[s.bookTitle, { color: theme.ink }]}
                numberOfLines={1}
              >
                {value}
              </Text>
            </View>
          ))}
        </View>

        <Text style={[s.sectionTitle, { color: theme.ink }]}>Tentang buku</Text>

        <Text
          style={[s.bodyText, { color: theme.muted }]}
          numberOfLines={expanded ? undefined : 3}
        >
          {selected.description || 'Belum ada deskripsi untuk buku ini.'}
        </Text>

        <Pressable onPress={() => setExpanded((value) => !value)}>
          <Text style={[s.link, { color: theme.blue }]}>
            {expanded ? 'Lebih sedikit' : 'Baca selengkapnya'} ⌄
          </Text>
        </Pressable>

        <Text style={[s.sectionTitle, { marginTop: 10, color: theme.ink }]}>
          Topik
        </Text>

        <View style={s.chipRow}>
          {[selected.category, selected.format, 'Indonesia'].map((tag) => (
            <View
              key={tag}
              style={[s.chip, { backgroundColor: theme.pale }]}
            >
              <Text style={{ fontSize: 10, color: theme.ink }}>{tag}</Text>
            </View>
          ))}
        </View>

        <View style={s.sectionHead}>
          <Text style={[s.sectionTitle, { color: theme.ink }]}>
            Bacaan serupa
          </Text>
          <Pressable
            onPress={() => {
              setCat(selected.category);
              go('category');
            }}
          >
            <Text style={[s.link, { color: theme.blue }]}>Lihat semua ›</Text>
          </Pressable>
        </View>

        {similarBooks.length > 0 ? (
          <CardsGrid
            data={similarBooks}
            progress={progress}
            onOpenBook={openBook}
            theme={theme}
            columns={columns}
            compact={isCompact}
          />
        ) : (
          <EmptyState
            icon="book-multiple-outline"
            title="Belum ada bacaan serupa"
            message="Jelajahi kategori lain untuk menemukan bacaan tambahan."
            actionLabel="Jelajahi"
            onAction={() => go('explore')}
            theme={theme}
          />
        )}
      </>
    );
  };

  const renderConfirm = () => {
    const previewDates = addDaysISO(loanDuration);

    return (
      <>
        <PageHeader
          title="Konfirmasi Peminjaman"
          sub="Simulasi peminjaman lokal"
          onBack={() => go('detail')}
          theme={theme}
        />

        <View style={[s.confirmBook, { backgroundColor: theme.pale }]}>
          <Cover book={selected} size={76} />

          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[s.tiny, { color: theme.muted, fontWeight: '700' }]}>
              {selected.format.toUpperCase()} ·{' '}
              {selected.format === 'E-book' ? 'EPUB' : 'CETAK'}
            </Text>
            <Text style={[s.detailTitle, { color: theme.ink }]}>
              {selected.title}
            </Text>
            <Text style={[s.muted, { color: theme.muted }]}>
              {selected.author}
            </Text>
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={[s.bookTitle, { color: theme.ink }]}>
            Pilih durasi simulasi pinjam
          </Text>
          <View style={s.chipRow}>
            {[3, 7, 14].map((days) => (
              <Pressable
                key={days}
                onPress={() => setLoanDuration(days)}
                style={[
                  s.chip,
                  {
                    backgroundColor:
                      loanDuration === days ? theme.blue : theme.pale,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11,
                    color: loanDuration === days ? 'white' : theme.ink,
                    fontWeight: loanDuration === days ? '700' : '500',
                  }}
                >
                  {days} hari
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View
          style={[
            s.confirmInfo,
            { backgroundColor: theme.card, borderColor: theme.line },
          ]}
        >
          {[
            ['calendar-clock', 'Tanggal pinjam', formatDateID(previewDates.borrowedAt)],
            ['clock-outline', 'Batas pengembalian', formatDateID(previewDates.dueDate)],
            ['download-outline', 'Status layanan', 'Simulasi lokal perangkat'],
          ].map(([icon, label, value], idx) => (
            <View
              key={label}
              style={[
                s.infoLine,
                idx < 2 && {
                  borderBottomWidth: 1,
                  borderBottomColor: theme.line,
                },
              ]}
            >
              <Icon name={icon as any} color={theme.blue} size={20} />
              <View>
                <Text style={[s.tiny, { color: theme.muted }]}>{label}</Text>
                <Text style={[s.bookTitle, { color: theme.ink }]}>{value}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={[s.availability, { backgroundColor: theme.green }]}>
          <Icon name="check-circle" color={theme.greenInk} size={20} />
          <View style={{ flex: 1 }}>
            <Text style={[s.bookTitle, { color: theme.ink }]}>
              Tersedia sekarang
            </Text>
            <Text style={[s.tiny, { color: theme.muted }]}>
              Riwayat peminjaman akan tersimpan ke Status Peminjaman.
            </Text>
          </View>
        </View>

        <Pressable
          style={[s.primaryButton, { backgroundColor: theme.blue }]}
          onPress={confirmBorrow}
        >
          <Icon name="check-circle-outline" color="white" size={18} />
          <Text style={s.primaryText}>Konfirmasi peminjaman</Text>
        </Pressable>

        <Pressable
          onPress={() => go('detail')}
          style={{ alignItems: 'center', padding: 10 }}
        >
          <Text style={[s.muted, { color: theme.muted }]}>Batal</Text>
        </Pressable>
      </>
    );
  };

  const renderReader = () => {
    const currentChapter = chapters[selected.id] ?? 1;
    const currentProgress = progress[selected.id] ?? 10;
    const bookBookmarks = bookmarks[selected.id] ?? [];
    const isBookmarked = bookBookmarks.includes(currentChapter);

    const fontPx =
      readerFontSize === 'small' ? 12 : readerFontSize === 'large' ? 16 : 14;
    const linePx =
      readerFontSize === 'small' ? 20 : readerFontSize === 'large' ? 27 : 23;

    const rBg =
      readerTheme === 'dark'
        ? '#1A1F2E'
        : readerTheme === 'light'
          ? '#FFFFFF'
          : '#FBF8EE';
    const rInk = readerTheme === 'dark' ? '#EAEFF9' : '#23262F';
    const rMuted = readerTheme === 'dark' ? '#9AA3BC' : '#6A7185';

    const changeChapter = (nextChapter: number) => {
      const clamped = Math.max(1, Math.min(CHAPTER_LIST.length, nextChapter));
      const nextPct = Math.round((clamped / CHAPTER_LIST.length) * 100);
      setChapters((current) => ({ ...current, [selected.id]: clamped }));
      setProgress((current) => ({ ...current, [selected.id]: nextPct }));
      setLastReadId(selected.id);
    };

    const toggleChapterBookmark = () => {
      setBookmarks((current) => {
        const list = current[selected.id] ?? [];
        const nextList = list.includes(currentChapter)
          ? list.filter((c) => c !== currentChapter)
          : [...list, currentChapter];
        return { ...current, [selected.id]: nextList };
      });
      showToast(
        isBookmarked
          ? `Penanda Bab ${currentChapter} dihapus`
          : `Bab ${currentChapter} ditandai`,
        'info'
      );
    };

    return (
      <>
        <PageHeader
          title={selected.title}
          sub={`${CHAPTER_LIST[currentChapter - 1]} · ${currentProgress}%`}
          onBack={() => go('detail')}
          theme={theme}
          right={
            <IconButton
              name="format-size"
              onPress={() => setReaderStyleOpen(true)}
              theme={theme}
            />
          }
        />

        <View style={[s.progressTrack, { backgroundColor: theme.pale }]}>
          <View
            style={[
              s.progressFill,
              { width: `${currentProgress}%`, backgroundColor: theme.blue },
            ]}
          />
        </View>

        <View style={[s.readerPage, { backgroundColor: rBg }]}>
          <View style={s.rowBetween}>
            <Text style={[s.tiny, { color: rMuted }]}>
              BAB {String(currentChapter).padStart(2, '0')} DARI 10
            </Text>
            {isBookmarked && (
              <Icon name="bookmark" size={16} color={theme.gold} />
            )}
          </View>

          <Text style={[s.readerTitle, { color: rInk }]}>
            {CHAPTER_LIST[currentChapter - 1].replace(/^Bab \d+ · /, '')}
          </Text>

          <View
            style={{
              width: 28,
              height: 2,
              backgroundColor: theme.gold,
              marginVertical: 16,
            }}
          />

          <Text
            style={[
              s.readerText,
              { color: rInk, fontSize: fontPx, lineHeight: linePx },
            ]}
          >
            {selected.description ||
              'Setiap halaman membuka perspektif baru tentang ruang, manusia, dan cerita yang saling terhubung.'}
          </Text>

          <Text
            style={[
              s.readerText,
              { color: rInk, fontSize: fontPx, lineHeight: linePx },
            ]}
          >
            Kita mengenali tempat bukan hanya dari namanya, tetapi dari
            perasaan yang tertinggal ketika melintasinya. Di sanalah bacaan
            menjadi bagian dari pengalaman kita sehari-hari.
          </Text>

          <View style={[s.quote, { borderLeftColor: theme.gold }]}>
            <Text
              style={[
                s.readerText,
                { color: rInk, fontSize: fontPx, lineHeight: linePx, marginBottom: 4 },
              ]}
            >
              “Ruang yang baik memberi tempat bagi jeda, percakapan, dan
              kemungkinan untuk saling menemukan.”
            </Text>
          </View>

          <Text
            style={[
              s.readerText,
              { color: rInk, fontSize: fontPx, lineHeight: linePx, marginBottom: 0 },
            ]}
          >
            Progres membaca pada bab ini otomatis tersimpan ke perangkat Anda.
          </Text>
        </View>

        <View
          style={[
            s.readerControls,
            { backgroundColor: theme.card, borderColor: theme.line },
          ]}
        >
          <Pressable
            style={s.readerActionBtn}
            onPress={() => setTocOpen(true)}
          >
            <Icon name="format-list-bulleted" size={18} color={theme.muted} />
            <Text style={[s.tiny, { color: theme.muted }]}>Daftar isi</Text>
          </Pressable>

          <Pressable
            style={s.readerActionBtn}
            onPress={() => setReaderStyleOpen(true)}
          >
            <Icon name="format-size" size={18} color={theme.muted} />
            <Text style={[s.tiny, { color: theme.muted }]}>Tampilan</Text>
          </Pressable>

          <Pressable
            style={s.readerActionBtn}
            onPress={toggleChapterBookmark}
          >
            <Icon
              name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={isBookmarked ? theme.blue : theme.muted}
            />
            <Text
              style={[
                s.tiny,
                { color: isBookmarked ? theme.blue : theme.muted },
              ]}
            >
              {isBookmarked ? 'Ditandai' : 'Tandai'}
            </Text>
          </Pressable>

          <View style={{ flexDirection: 'row', gap: 6, marginLeft: 'auto' }}>
            <Pressable
              disabled={currentChapter <= 1}
              onPress={() => changeChapter(currentChapter - 1)}
              style={[
                s.readerNext,
                {
                  backgroundColor: theme.pale,
                  opacity: currentChapter <= 1 ? 0.45 : 1,
                },
              ]}
            >
              <Text style={[s.primaryText, { color: theme.ink }]}>←</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                if (currentChapter >= CHAPTER_LIST.length) {
                  showToast('Selamat! Buku selesai dibaca 100%.', 'success');
                } else {
                  changeChapter(currentChapter + 1);
                }
              }}
              style={[s.readerNext, { backgroundColor: theme.blue }]}
            >
              <Text style={s.primaryText}>
                {currentChapter >= CHAPTER_LIST.length
                  ? 'Selesai ✓'
                  : 'Berikutnya →'}
              </Text>
            </Pressable>
          </View>
        </View>

        <Modal
          transparent
          visible={tocOpen}
          animationType="slide"
          onRequestClose={() => setTocOpen(false)}
        >
          <Pressable style={s.modalShade} onPress={() => setTocOpen(false)}>
            <Pressable
              style={[
                s.sheet,
                {
                  backgroundColor: theme.card,
                  paddingBottom: Math.max(insets.bottom, 20),
                },
              ]}
              onPress={() => {}}
            >
              <View style={s.sheetHandle} />
              <Text style={[s.sectionTitle, { color: theme.ink }]}>
                Daftar Isi ({selected.title})
              </Text>
              <ScrollView style={{ maxHeight: 340 }}>
                {CHAPTER_LIST.map((label, idx) => {
                  const num = idx + 1;
                  const active = num === currentChapter;
                  const marked = bookBookmarks.includes(num);
                  return (
                    <Pressable
                      key={label}
                      onPress={() => {
                        changeChapter(num);
                        setTocOpen(false);
                      }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingVertical: 12,
                        borderBottomWidth: 1,
                        borderBottomColor: theme.line,
                      }}
                    >
                      <Text
                        style={[
                          s.bookTitle,
                          { color: active ? theme.blue : theme.ink },
                        ]}
                      >
                        {label}
                      </Text>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        {marked && (
                          <Icon
                            name="bookmark"
                            size={16}
                            color={theme.gold}
                          />
                        )}
                        {active && (
                          <Icon
                            name="check"
                            size={16}
                            color={theme.blue}
                          />
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>

        <Modal
          transparent
          visible={readerStyleOpen}
          animationType="slide"
          onRequestClose={() => setReaderStyleOpen(false)}
        >
          <Pressable
            style={s.modalShade}
            onPress={() => setReaderStyleOpen(false)}
          >
            <Pressable
              style={[
                s.sheet,
                {
                  backgroundColor: theme.card,
                  paddingBottom: Math.max(insets.bottom, 20),
                },
              ]}
              onPress={() => {}}
            >
              <View style={s.sheetHandle} />
              <Text style={[s.sectionTitle, { color: theme.ink }]}>
                Tampilan Membaca
              </Text>

              <View style={{ gap: 8 }}>
                <Text style={[s.bookTitle, { color: theme.ink }]}>
                  Ukuran Teks
                </Text>
                <View style={s.chipRow}>
                  {(
                    [
                      ['small', 'Kecil'],
                      ['medium', 'Sedang'],
                      ['large', 'Besar'],
                    ] as const
                  ).map(([val, label]) => (
                    <Pressable
                      key={val}
                      onPress={() => setReaderFontSize(val)}
                      style={[
                        s.chip,
                        {
                          backgroundColor:
                            readerFontSize === val ? theme.blue : theme.pale,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          color: readerFontSize === val ? 'white' : theme.ink,
                        }}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={{ gap: 8 }}>
                <Text style={[s.bookTitle, { color: theme.ink }]}>
                  Tema Halaman
                </Text>
                <View style={s.chipRow}>
                  {(
                    [
                      ['sepia', 'Krem'],
                      ['light', 'Putih'],
                      ['dark', 'Gelap'],
                    ] as const
                  ).map(([val, label]) => (
                    <Pressable
                      key={val}
                      onPress={() => setReaderTheme(val)}
                      style={[
                        s.chip,
                        {
                          backgroundColor:
                            readerTheme === val ? theme.blue : theme.pale,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          color: readerTheme === val ? 'white' : theme.ink,
                        }}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </>
    );
  };

  const renderCategory = () => {
    const categoryBooks = books.filter((book) => book.category === cat);

    return (
      <>
        <PageHeader
          title={cat}
          sub={`${categoryBooks.length} buku dalam kategori ini`}
          onBack={() => go('explore')}
          theme={theme}
        />

        {booksLoading ? (
          <View style={{ paddingVertical: 28, alignItems: 'center', gap: 10 }}>
            <ActivityIndicator color={theme.blue} />
            <Text style={[s.tiny, { color: theme.muted }]}>
              Memuat buku kategori...
            </Text>
          </View>
        ) : booksError ? (
          <ErrorBanner
            message={booksError}
            onRetry={() => loadBooks()}
            theme={theme}
          />
        ) : categoryBooks.length === 0 ? (
          <EmptyState
            icon="folder-open-outline"
            title="Kategori masih kosong"
            message={`Belum ada buku pada kategori "${cat}".`}
            actionLabel="Jelajahi kategori lain"
            onAction={() => go('explore')}
            theme={theme}
          />
        ) : (
          <CardsGrid
            data={categoryBooks}
            progress={progress}
            onOpenBook={openBook}
            theme={theme}
            columns={columns}
            compact={isCompact}
          />
        )}
      </>
    );
  };

  const renderHistory = () => {
    const readBooks = books.filter((book) => progress[book.id] !== undefined);

    return (
      <>
        <PageHeader
          title="Riwayat Membaca"
          sub={`${readBooks.length} bacaan tercatat`}
          onBack={() => go('profile')}
          theme={theme}
        />

        {readBooks.length === 0 ? (
          <EmptyState
            icon="history"
            title="Belum ada riwayat membaca"
            message="Mulai baca buku dari katalog untuk mencatat progres membaca Anda."
            actionLabel="Cari buku"
            onAction={() => go('search')}
            theme={theme}
          />
        ) : (
          readBooks.map((book) => (
            <BookRowCard
              key={book.id}
              book={book}
              progressValue={progress[book.id]}
              actionLabel="Lanjut membaca"
              onOpen={() => openBook(book)}
              onAction={() => openReader(book)}
              theme={theme}
              compact={isCompact}
              secondaryAction={
                (bookmarks[book.id]?.length ?? 0) > 0 ? (
                  <Text style={[s.tiny, { color: theme.muted }]}>
                    {bookmarks[book.id].length} bab ditandai
                  </Text>
                ) : undefined
              }
            />
          ))
        )}
      </>
    );
  };

  const renderLoans = () => {
    const activeLoans = loanHistory.filter((item) => item.status === 'Dipinjam');
    const pastLoans = loanHistory.filter(
      (item) => item.status === 'Dikembalikan'
    );

    return (
      <>
        <PageHeader
          title="Status Peminjaman"
          sub="Riwayat & status simulasi lokal"
          onBack={() => go('profile')}
          theme={theme}
        />

        <View style={[s.notice, { backgroundColor: theme.pale }]}>
          <Icon name="information-outline" color={theme.blue} size={18} />
          <Text style={[s.tiny, { color: theme.muted, flex: 1 }]}>
            Semua peminjaman di bawah ini adalah simulasi lokal yang tersimpan
            di perangkat Anda.
          </Text>
        </View>

        <Text style={[s.sectionTitle, { color: theme.ink }]}>
          Pinjaman Aktif ({activeLoans.length})
        </Text>

        {activeLoans.length === 0 ? (
          <EmptyState
            icon="book-check-outline"
            title="Tidak ada pinjaman aktif"
            message="Anda belum memiliki pinjaman simulasi yang sedang aktif."
            actionLabel="Cari buku"
            onAction={() => go('search')}
            theme={theme}
          />
        ) : (
          activeLoans.map((rec) => {
            const book = books.find((b) => b.id === rec.bookId);
            return (
              <View
                key={rec.id}
                style={[
                  s.bookRow,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.line,
                    flexDirection: 'column',
                    gap: 8,
                  },
                ]}
              >
                <View style={s.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.bookTitle, { color: theme.ink }]}>
                      {rec.title}
                    </Text>
                    <Text style={[s.muted, { color: theme.muted }]}>
                      {rec.author} · {rec.format}
                    </Text>
                  </View>
                  <View
                    style={[
                      s.chip,
                      {
                        backgroundColor: theme.green,
                        paddingVertical: 4,
                        paddingHorizontal: 9,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 9,
                        color: theme.greenInk,
                        fontWeight: '700',
                      }}
                    >
                      Aktif ({rec.durationDays} hr)
                    </Text>
                  </View>
                </View>

                <Text style={[s.tiny, { color: theme.muted }]}>
                  Dipinjam: {formatDateID(rec.borrowedAt)} · Jatuh tempo:{' '}
                  {formatDateID(rec.dueDate)}
                </Text>

                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {book && (
                    <Pressable
                      onPress={() => openReader(book)}
                      style={[s.smallButton, { backgroundColor: theme.blue }]}
                    >
                      <Text style={s.smallButtonText}>Baca buku →</Text>
                    </Pressable>
                  )}
                  <Pressable
                    onPress={() => returnSimulatedLoan(rec.bookId)}
                    style={[s.smallButton, { backgroundColor: theme.pale }]}
                  >
                    <Text style={[s.smallButtonText, { color: theme.blue }]}>
                      Kembalikan
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}

        <Text style={[s.sectionTitle, { color: theme.ink, marginTop: 6 }]}>
          Riwayat Selesai ({pastLoans.length})
        </Text>

        {pastLoans.length === 0 ? (
          <Text style={[s.tiny, { color: theme.muted }]}>
            Belum ada pinjaman yang dikembalikan.
          </Text>
        ) : (
          pastLoans.map((rec) => (
            <View
              key={rec.id}
              style={[
                s.bookRow,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.line,
                  flexDirection: 'column',
                  gap: 4,
                },
              ]}
            >
              <View style={s.rowBetween}>
                <Text
                  style={[s.bookTitle, { color: theme.ink, flex: 1 }]}
                  numberOfLines={1}
                >
                  {rec.title}
                </Text>
                <Text style={[s.tiny, { color: theme.muted }]}>
                  Dikembalikan
                </Text>
              </View>
              <Text style={[s.tiny, { color: theme.muted }]}>
                Dipinjam {formatDateID(rec.borrowedAt)} · Selesai{' '}
                {rec.returnedAt ? formatDateID(rec.returnedAt) : '-'}
              </Text>
            </View>
          ))
        )}
      </>
    );
  };

  const renderSettings = () => (
    <>
      <PageHeader
        title="Pengaturan"
        onBack={() => go('profile')}
        theme={theme}
      />

      <Text style={[s.sectionTitle, { color: theme.ink }]}>
        Preferensi aplikasi
      </Text>

      <View style={[s.menuRow, { borderBottomColor: theme.line }]}>
        <Text style={[s.bookTitle, { flex: 1, color: theme.ink }]}>
          Notifikasi
        </Text>
        <Switch
          value={notifications}
          onValueChange={setNotifications}
          trackColor={{ true: theme.blue }}
        />
      </View>

      <View style={[s.menuRow, { borderBottomColor: theme.line }]}>
        <Text style={[s.bookTitle, { flex: 1, color: theme.ink }]}>
          Mode gelap
        </Text>
        <Switch
          value={dark}
          onValueChange={setDark}
          trackColor={{ true: theme.blue }}
        />
      </View>

      <Text style={[s.tiny, { color: theme.muted }]}>
        Semua preferensi tersimpan otomatis di perangkat melalui AsyncStorage.
      </Text>
    </>
  );

  const renderPage = () => {
    switch (page) {
      case 'home':
        return renderHome();
      case 'explore':
        return renderExplore();
      case 'search':
        return (
          <SearchView
            theme={theme}
            compact={isCompact}
            columns={columns}
            booksLoading={booksLoading}
            booksError={booksError}
            onRetryLoad={() => loadBooks()}
            query={query}
            setQuery={setQuery}
            filter={filter}
            setFilter={setFilter}
            filterOpen={filterOpen}
            setFilterOpen={setFilterOpen}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            availabilityFilter={availabilityFilter}
            setAvailabilityFilter={setAvailabilityFilter}
            formatFilter={formatFilter}
            setFormatFilter={setFormatFilter}
            yearFilter={yearFilter}
            setYearFilter={setYearFilter}
            sort={sort}
            setSort={setSort}
            allCategories={allCategories}
            results={results}
            progress={progress}
            onOpenBook={openBook}
            onResetFilters={resetFilters}
            bottomInset={insets.bottom}
          />
        );
      case 'collection':
        return renderCollection();
      case 'profile':
        return renderProfile();
      case 'detail':
        return renderDetail();
      case 'confirm':
        return renderConfirm();
      case 'reader':
        return renderReader();
      case 'category':
        return renderCategory();
      case 'history':
        return renderHistory();
      case 'loans':
        return renderLoans();
      case 'settings':
        return renderSettings();
      case 'manageBooks':
        if (!isAdmin) {
          return (
            <>
              <PageHeader
                title="Kelola Buku"
                onBack={() => go('profile')}
                theme={theme}
              />
              <EmptyState
                icon="shield-lock-outline"
                title="Akses Khusus Admin"
                message="Halaman pengelolaan katalog buku (Tambah, Edit, Hapus) hanya tersedia untuk akun dengan role Admin."
                actionLabel="Kembali ke Profil"
                onAction={() => go('profile')}
                theme={theme}
              />
            </>
          );
        }
        return (
          <ManageBooksView
            theme={theme}
            bottomInset={insets.bottom}
            books={books}
            booksLoading={booksLoading}
            booksError={booksError}
            usingSeedFallback={usingSeedFallback}
            manageSearch={manageSearch}
            setManageSearch={setManageSearch}
            bookModal={bookModal}
            setBookModal={setBookModal}
            editingId={editingId}
            bookForm={bookForm}
            setBookForm={setBookForm}
            savingBook={savingBook}
            onBack={() => go('profile')}
            onRefresh={() => {
              loadBooks();
              showToast('Memuat ulang katalog dari Supabase...', 'info');
            }}
            onOpenAdd={openAddBook}
            onOpenEdit={openEditBook}
            onSave={saveBook}
            onDelete={deleteBook}
          />
        );
    }
  };

  const isMainPage = [
    'home',
    'explore',
    'search',
    'collection',
    'profile',
  ].includes(page);

  if (authLoading) {
    return (
      <SafeAreaView
        style={[
          s.safe,
          {
            backgroundColor: theme.bg,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
          },
        ]}
      >
        <StatusBar
          barStyle={dark ? 'light-content' : 'dark-content'}
          backgroundColor={theme.bg}
        />
        <ActivityIndicator size="large" color={theme.blue} />
        <Text style={[s.muted, { color: theme.muted }]}>
          Memeriksa sesi akun TULIB...
        </Text>
      </SafeAreaView>
    );
  }

  if (!isAuthenticated && !guestMode) {
    return (
      <SafeAreaView
        style={[s.safe, { backgroundColor: theme.bg }]}
        edges={['top', 'left', 'right']}
      >
        <StatusBar
          barStyle={dark ? 'light-content' : 'dark-content'}
          backgroundColor={theme.bg}
        />
        <AuthView
          theme={theme}
          dark={dark}
          onToggleDark={() => setDark((v) => !v)}
          bottomInset={insets.bottom}
          onAuthSuccess={async (nextSession, message) => {
            setSession(nextSession);
            setGuestMode(false);
            await loadUserProfile(nextSession);
            setPage('home');
            showToast(message, 'success');
          }}
          onContinueGuest={() => {
            setGuestMode(true);
            setPage('home');
            showToast('Masuk sebagai Tamu (hanya lihat katalog).', 'info');
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[s.safe, { backgroundColor: theme.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle={dark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.bg}
      />

      <ScrollView
        key={page}
        style={{ flex: 1 }}
        contentContainerStyle={[
          s.scrollWrap,
          s.content,
          {
            paddingHorizontal: horizontalPad,
            paddingBottom: isMainPage ? 24 : Math.max(insets.bottom, 24),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={booksLoading}
            onRefresh={() => loadBooks()}
            tintColor={theme.blue}
          />
        }
      >
        {renderPage()}
      </ScrollView>

      {toast && (
        <View
          pointerEvents="box-none"
          style={[
            s.toastWrap,
            {
              bottom:
                (isMainPage ? 68 : 16) + Math.max(insets.bottom, 6),
            },
          ]}
        >
          <Pressable
            onPress={() => setToast(null)}
            style={[
              s.toastPill,
              {
                backgroundColor:
                  toast.tone === 'success'
                    ? theme.greenInk
                    : toast.tone === 'warn'
                      ? theme.gold
                      : theme.ink,
              },
            ]}
          >
            <Icon
              name={
                toast.tone === 'success'
                  ? 'check-circle'
                  : toast.tone === 'warn'
                    ? 'alert-circle'
                    : 'information'
              }
              size={17}
              color="white"
            />
            <Text style={{ color: 'white', fontSize: 11, fontWeight: '600' }}>
              {toast.message}
            </Text>
          </Pressable>
        </View>
      )}

      {isMainPage && (
        <View
          style={[
            s.bottomOuter,
            {
              backgroundColor: theme.card,
              borderTopColor: theme.line,
              paddingBottom: Math.max(insets.bottom, 8),
            },
          ]}
        >
          <View style={s.bottom}>
            {navItems.map(([p, label, icon]) => (
              <Pressable
                key={p}
                onPress={() => go(p)}
                style={s.navItem}
              >
                <Icon
                  name={icon as any}
                  size={22}
                  color={page === p ? theme.blue : theme.muted}
                />
                <Text
                  style={[
                    s.navText,
                    {
                      color: page === p ? theme.blue : theme.muted,
                      fontWeight: page === p ? '700' : '500',
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <EditProfileModal
        visible={profileModal}
        onClose={() => setProfileModal(false)}
        user={user}
        memberId={memberId}
        memberCity={memberCity}
        onSave={async (nextName, nextId, nextCity) => {
          setUser(nextName);
          setMemberId(nextId);
          setMemberCity(nextCity);
          setProfileModal(false);

          if (session?.user?.id && !profileSetupMissing) {
            const { error } = await supabase
              .from('profiles')
              .update({
                full_name: nextName,
                member_id: nextId,
                city: nextCity,
                updated_at: new Date().toISOString(),
              })
              .eq('id', session.user.id);

            if (error) {
              showToast(
                'Profil lokal diperbarui, gagal sinkron ke Supabase.',
                'warn'
              );
              return;
            }
          }

          showToast('Profil anggota berhasil diperbarui.', 'success');
        }}
        theme={theme}
        bottomInset={insets.bottom}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppInner />
    </SafeAreaProvider>
  );
}
