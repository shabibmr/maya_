import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme, categoryConfig } from '../theme';
import { MayaItem } from '../types';

interface Props {
  items: MayaItem[];
}

export function BriefingCard({ items }: Props) {
  const topItems = items
    .filter((i) => i.status === 'ready' || i.status === 'pending')
    .slice(0, 4);

  if (topItems.length === 0) {
    return (
      <View style={styles.card}>
        <Text style={styles.label}>Today's Briefing</Text>
        <Text style={styles.emptyText}>
          Nothing yet. Speak to Maya when something comes to mind.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Today's Briefing</Text>
      {topItems.map((item) => {
        const config = categoryConfig[item.category];
        const isActing = item.status === 'acting';
        return (
          <View key={item.id} style={styles.item}>
            <View style={[styles.dot, { backgroundColor: isActing ? '#c9a96e' : config.color }]} />
            <View style={styles.content}>
              <Text style={styles.text}>
                {item.statusDetail || item.actionSummary}
              </Text>
              <Text style={styles.meta}>
                {isActing ? '⏳ Working...' : formatTimeAgo(item.createdAt)}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return 'Yesterday';
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    marginTop: 20,
    backgroundColor: theme.colors.surface2,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 16,
    padding: 20,
  },
  label: {
    fontSize: 10,
    letterSpacing: 2,
    textTransform: 'uppercase' as const,
    color: theme.colors.gold,
    marginBottom: 14,
  },
  item: {
    flexDirection: 'row' as const,
    gap: 12,
    marginBottom: 14,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
  },
  content: {
    flex: 1,
  },
  text: {
    fontSize: 13,
    color: theme.colors.textLight,
    lineHeight: 20,
    fontWeight: '300' as const,
  },
  meta: {
    fontSize: 11,
    color: theme.colors.textMuted,
    marginTop: 2,
    fontStyle: 'italic' as const,
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.textMuted,
    fontStyle: 'italic' as const,
    lineHeight: 20,
  },
});
