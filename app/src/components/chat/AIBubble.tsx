import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export function AIBubble({ text }: { text: string }) {
  if (!text) return null;
  return (
    <View style={styles.container}>
      <View style={styles.bubble}>
        <Text style={styles.text}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  bubble: {
    backgroundColor: '#16181C',
    borderWidth: 1,
    borderColor: '#2F3336',
    padding: 12,
    borderRadius: 20,
    borderBottomLeftRadius: 4,
    maxWidth: '85%',
  },
  text: {
    color: '#E7E9EA',
    fontSize: 16,
  },
});
