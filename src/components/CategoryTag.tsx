import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CategoryType, categoryConfig } from '../theme';

interface Props {
  category: CategoryType;
}

export function CategoryTag({ category }: Props) {
  const config = categoryConfig[category];

  return (
    <View style={[styles.tag, { backgroundColor: config.bg }]}>
      <Text style={[styles.text, { color: config.color }]}>
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
