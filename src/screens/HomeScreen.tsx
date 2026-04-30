import React, { useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme, CategoryType, categoryConfig } from '../theme';
import { useMayaStore } from '../store/useMayaStore';
import { MayaItem } from '../types';

interface Props {
  onCategoryPress?: (category: CategoryType) => void;
  onSettingsPress?: () => void;
}

function getDateLabel(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

function getMayaBriefing(pending: MayaItem[], done: MayaItem[]): string {
  const p = pending.length;
  const d = done.length;

  if (p === 0 && d === 0) return 'Nothing yet. Speak when ready.';
  if (p === 0 && d > 0) return `${d} ${d === 1 ? 'thing' : 'things'} handled. You're clear.`;
  if (p === 1) return `One thing needs your attention.`;
  if (d === 0) return `${p} things holding for you.`;
  return `${d} handled. ${p} holding for you.`;
}

function formatTime(date: Date): string {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function BriefingItem({
  item,
  onPress,
}: {
  item: MayaItem;
  onPress: () => void;
}) {
  const config = categoryConfig[item.category];
  const isActing = (item.status as string) === 'acting';
  const isDone = item.status === 'done';

  return (
    <TouchableOpacity
      style={[s.item, isDone && s.itemDone]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* Category color bar */}
      <View style={[s.itemBar, { backgroundColor: isDone ? theme.colors.surface3 : config.color }]} />

      <View style={s.itemContent}>
        <View style={s.itemTop}>
          <Text style={[s.itemCategory, isDone && s.itemCategoryDone]}>
            {config.label.toUpperCase()}
          </Text>
          <Text style={s.itemTime}>{formatTime(item.createdAt)}</Text>
        </View>

        <Text style={[s.itemText, isDone && s.itemTextDone]} numberOfLines={2}>
          {item.actionSummary}
        </Text>

        {item.statusDetail && (
          <Text style={[s.itemStatus, isActing && s.itemStatusActing]}>
            {isActing ? '⏳ ' : isDone ? '✓ ' : '→ '}
            {item.statusDetail}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

export function HomeScreen({ onCategoryPress, onSettingsPress }: Props) {
  const { items, loadItems, markDone } = useMayaStore();

  useEffect(() => {
    loadItems();
  }, []);

  useEffect(() => {
    if (items.length > 0) {
      const { checkAndShowBriefing } = require('../services/notifications');
      const pending = items.filter((i: any) => i.status === 'ready' || i.status === 'pending');
      const topItems = pending.slice(0, 3).map((i: any) => ({
        category: i.category,
        summary: i.actionSummary,
      }));
      checkAndShowBriefing(pending.length, topItems);
    }
  }, [items.length]);

  const activeItems = items
    .filter((i) => i.status !== 'dismissed' && i.status !== 'done')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const doneItems = items
    .filter((i) => i.status === 'done')
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 3);

  const briefing = getMayaBriefing(activeItems, doneItems);

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <ScrollView
        style={s.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Header */}
        <View style={s.header}>
          <View>
            <Text style={s.dateLabel}>{getDateLabel()}</Text>
            <Text style={s.wordmark}>maya</Text>
          </View>
          <TouchableOpacity onPress={onSettingsPress} style={s.settingsBtn}>
            <Text style={s.settingsIcon}>⚙</Text>
          </TouchableOpacity>
        </View>

        {/* Briefing line */}
        <View style={s.briefingRow}>
          <View style={s.briefingLine} />
          <Text style={s.briefingText}>{briefing}</Text>
        </View>

        {/* Active items */}
        {activeItems.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionLabel}>Needs attention</Text>
            {activeItems.map((item) => (
              <BriefingItem
                key={item.id}
                item={item}
                onPress={() => onCategoryPress?.(item.category)}
              />
            ))}
          </View>
        )}

        {/* Empty state */}
        {activeItems.length === 0 && doneItems.length === 0 && (
          <View style={s.emptyState}>
            <Text style={s.emptyTitle}>Maya is ready.</Text>
            <Text style={s.emptyBody}>
              Tap the gold button below and speak.{'\n'}
              Everything you say gets handled.
            </Text>
          </View>
        )}

        {/* Done items */}
        {doneItems.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionLabel}>Handled</Text>
            {doneItems.map((item) => (
              <BriefingItem
                key={item.id}
                item={item}
                onPress={() => onCategoryPress?.(item.category)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  scroll: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
  },
  dateLabel: {
    fontSize: 11,
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: theme.colors.textMuted,
    marginBottom: 2,
  },
  wordmark: {
    fontSize: 24,
    fontWeight: '300',
    color: theme.colors.gold,
    fontStyle: 'italic',
    letterSpacing: 4,
  },
  settingsBtn: { padding: 8 },
  settingsIcon: { fontSize: 18, color: theme.colors.textMuted },

  // Briefing
  briefingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    marginTop: 8,
  },
  briefingLine: {
    width: 24,
    height: 1,
    backgroundColor: theme.colors.gold,
    opacity: 0.5,
  },
  briefingText: {
    fontSize: 15,
    fontWeight: '300',
    color: theme.colors.textLight,
    fontStyle: 'italic',
    letterSpacing: 0.2,
    flex: 1,
  },

  // Sections
  section: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  sectionLabel: {
    fontSize: 9,
    letterSpacing: 3,
    textTransform: 'uppercase',
    color: theme.colors.textMuted,
    marginBottom: 12,
    paddingLeft: 4,
    opacity: 0.6,
  },

  // Item card
  item: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: 10,
    marginBottom: 8,
    overflow: 'hidden',
  },
  itemDone: {
    opacity: 0.45,
  },
  itemBar: {
    width: 3,
    borderRadius: 0,
  },
  itemContent: {
    flex: 1,
    padding: 16,
  },
  itemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  itemCategory: {
    fontSize: 9,
    letterSpacing: 2,
    color: theme.colors.textMuted,
    fontWeight: '500',
  },
  itemCategoryDone: {
    opacity: 0.5,
  },
  itemTime: {
    fontSize: 10,
    color: theme.colors.textMuted,
    opacity: 0.5,
  },
  itemText: {
    fontSize: 14,
    fontWeight: '300',
    color: theme.colors.textLight,
    lineHeight: 20,
    marginBottom: 4,
  },
  itemTextDone: {
    textDecorationLine: 'line-through',
    color: theme.colors.textMuted,
  },
  itemStatus: {
    fontSize: 11,
    color: theme.colors.textMuted,
    marginTop: 4,
    fontStyle: 'italic',
    opacity: 0.7,
  },
  itemStatusActing: {
    color: theme.colors.gold,
    opacity: 1,
  },

  // Empty state
  emptyState: {
    paddingHorizontal: 24,
    paddingTop: 60,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '300',
    color: theme.colors.textLight,
    fontStyle: 'italic',
    marginBottom: 12,
  },
  emptyBody: {
    fontSize: 13,
    color: theme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '300',
  },
});
