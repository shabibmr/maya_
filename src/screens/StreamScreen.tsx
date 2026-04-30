import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../theme';
import { useMayaStore } from '../store/useMayaStore';
import { CategoryTag } from '../components/CategoryTag';
import { MayaItem } from '../types';

function groupByTimeWindow(items: MayaItem[]): { label: string; items: MayaItem[] }[] {
  const now = new Date();
  const today = now.toDateString();
  const yesterday = new Date(now.getTime() - 86400000).toDateString();

  const groups: Record<string, MayaItem[]> = {};

  items
    .filter((i) => i.status !== 'dismissed')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .forEach((item) => {
      const d = new Date(item.createdAt);
      const dateStr = d.toDateString();
      const hour = d.getHours();

      let label: string;
      if (dateStr === today) {
        if (hour < 12) label = 'This Morning';
        else if (hour < 17) label = 'This Afternoon';
        else label = 'This Evening';
      } else if (dateStr === yesterday) {
        label = 'Yesterday';
      } else {
        label = d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
      }

      if (!groups[label]) groups[label] = [];
      groups[label].push(item);
    });

  return Object.entries(groups).map(([label, items]) => ({ label, items }));
}

function formatTime(date: Date): string {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function StreamScreen() {
  const { items } = useMayaStore();
  const grouped = groupByTimeWindow(items);

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Your Stream</Text>
          <Text style={styles.date}>{todayFormatted}</Text>
        </View>

        {grouped.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🤍</Text>
            <Text style={styles.emptyTitle}>Your stream is empty</Text>
            <Text style={styles.emptyText}>
              Speak to Maya and your thoughts will appear here, organized and ready.
            </Text>
          </View>
        ) : (
          grouped.map((group) => (
            <View key={group.label} style={styles.section}>
              <Text style={styles.sectionLabel}>{group.label}</Text>
              {group.items.map((item) => (
                <View key={item.id} style={styles.item}>
                  <CategoryTag category={item.category} />
                  <View style={styles.itemContent}>
                    <Text style={styles.itemText}>"{item.rawText}"</Text>
                    {item.statusDetail && (
                      <Text style={styles.itemStatus}>→ {item.statusDetail}</Text>
                    )}
                    <Text style={styles.itemTime}>
                      {formatTime(item.createdAt)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  scroll: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '300' as const,
    color: theme.colors.textLight,
  },
  date: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 10,
    letterSpacing: 2,
    textTransform: 'uppercase' as const,
    color: theme.colors.gold,
    marginBottom: 10,
    paddingLeft: 4,
  },
  item: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.surface3,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row' as const,
    gap: 12,
    alignItems: 'flex-start' as const,
  },
  itemContent: {
    flex: 1,
  },
  itemText: {
    fontSize: 13,
    color: theme.colors.textLight,
    fontWeight: '300' as const,
    lineHeight: 20,
    fontStyle: 'italic' as const,
  },
  itemStatus: {
    fontSize: 11,
    color: theme.colors.textMuted,
    marginTop: 4,
  },
  itemTime: {
    fontSize: 10,
    color: theme.colors.textMuted,
    marginTop: 4,
    opacity: 0.6,
  },
  // Empty state
  emptyState: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyEmoji: {
    fontSize: 36,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '300' as const,
    color: theme.colors.textLight,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.textMuted,
    textAlign: 'center' as const,
    lineHeight: 20,
    fontStyle: 'italic' as const,
  },
});
