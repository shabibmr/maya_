import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme, CategoryType, categoryConfig } from '../theme';
import { MayaItem } from '../types';

interface Props {
  items: MayaItem[];
  onCategoryPress?: (category: CategoryType) => void;
}

export function CategoryGrid({ items, onCategoryPress }: Props) {
  const categories = Object.entries(categoryConfig) as [CategoryType, typeof categoryConfig[CategoryType]][];

  return (
    <View style={styles.container}>
      <Text style={styles.label}>By Category</Text>
      <View style={styles.grid}>
        {categories.map(([key, config]) => {
          const count = items.filter(
            (i) => i.category === key && i.status !== 'dismissed'
          ).length;
          return (
            <TouchableOpacity
              key={key}
              style={styles.card}
              activeOpacity={0.7}
              onPress={() => onCategoryPress?.(key)}
            >
              <Text style={styles.icon}>{config.icon}</Text>
              <Text style={styles.name}>{config.label}</Text>
              <Text style={styles.count}>
                {count === 0 ? 'None yet' : `${count} item${count > 1 ? 's' : ''}`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 24,
  },
  label: {
    fontSize: 10,
    letterSpacing: 2,
    textTransform: 'uppercase' as const,
    color: theme.colors.textMuted,
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 10,
  },
  card: {
    width: '48%' as any,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.surface3,
    borderRadius: 14,
    padding: 16,
  },
  icon: {
    fontSize: 20,
    marginBottom: 8,
  },
  name: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: theme.colors.textLight,
    marginBottom: 2,
  },
  count: {
    fontSize: 11,
    color: theme.colors.textMuted,
  },
});
