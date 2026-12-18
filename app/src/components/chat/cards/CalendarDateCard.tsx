import { IconCheck } from '@tabler/icons-react-native';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export function CalendarDateCard({ data }: { data: any }) {
  const { title, date, time, day_label, month_label, day_number, saved } = data;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.dateBox}>
          <Text style={styles.monthLabel}>{month_label}</Text>
          <Text style={styles.dayNumber}>{day_number}</Text>
        </View>
        <View style={styles.infoBox}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.time}>{day_label}, {time || date}</Text>
          {saved ? (
            <View style={styles.savedRow}>
              <IconCheck size={14} color="#00BA7C" strokeWidth={2.5} />
              <Text style={styles.savedBadge}>Saved to LookAI calendar</Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, marginBottom: 12 },
  card: {
    backgroundColor: '#16181C',
    borderWidth: 1,
    borderColor: '#2F3336',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  dateBox: {
    backgroundColor: '#202327',
    borderWidth: 1,
    borderColor: '#2F3336',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginRight: 16,
    width: 70,
  },
  monthLabel: { fontSize: 12, color: '#F4212E', fontWeight: 'bold', textTransform: 'uppercase' },
  dayNumber: { fontSize: 24, color: '#FFFFFF', fontWeight: 'bold' },
  infoBox: { flex: 1 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#E7E9EA', marginBottom: 4 },
  time: { fontSize: 14, color: '#8B98A5', marginBottom: 8 },
  savedRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  savedBadge: { fontSize: 12, color: '#00BA7C', fontWeight: '600' },
});
