import { IconCircleCheck } from '@tabler/icons-react-native';
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Image } from 'expo-image';

export const OutfitCard = ({ items }: { items: any[] }) => {
  if (!items || items.length === 0) return null;
  return (
    <View style={styles.cardContainer}>
      <Text style={styles.cardTitle}>Your Wardrobe Match</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.itemScroll}>
        {items.map((item: any, idx: number) => (
          <View key={idx} style={styles.itemBox}>
            {(item.imageUrl || item.originalImageUrl) ? (
              <Image source={{ uri: item.imageUrl || item.originalImageUrl }} style={styles.itemImg} cachePolicy="memory-disk" contentFit="cover" />
            ) : (
              <View style={[styles.itemImg, { backgroundColor: item.primaryColor || item.colorHex || '#202327' }]} />
            )}
            <Text style={styles.itemText} numberOfLines={1}>{item.category}</Text>
          </View>
        ))}
      </ScrollView>
      <TouchableOpacity style={styles.saveBtn}>
        <Text style={styles.saveBtnText}>Save Outfit</Text>
      </TouchableOpacity>
    </View>
  );
};

export const CalendarCard = ({ data }: { data: any }) => {
  if (!data) return null;
  const router = require("expo-router").useRouter();
  
  return (
    <View style={[styles.cardContainer, { padding: 16, backgroundColor: 'rgba(0,186,124,0.12)', borderColor: 'rgba(0,186,124,0.35)' }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <IconCircleCheck size={18} color="#00BA7C" strokeWidth={2.2} />
        <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#00BA7C' }}>Added to Calendar</Text>
      </View>
      <Text style={{ fontSize: 14, color: '#E7E9EA' }}>{data.occasion} • {data.date} at {data.time}</Text>
      <TouchableOpacity 
        style={[styles.saveBtn, { backgroundColor: '#00BA7C', marginTop: 12 }]}
        onPress={() => router.push("/(root)/(tabs)/" as any)}
      >
        <Text style={[styles.saveBtnText, { color: '#0F1419' }]}>View Calendar</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#16181C',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2F3336',
    width: 280,
    marginTop: 4,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, color: '#FFFFFF' },
  itemScroll: { flexDirection: 'row' },
  itemBox: { marginRight: 12, alignItems: 'center', width: 64 },
  itemImg: { width: 64, height: 64, borderRadius: 12, backgroundColor: '#202327', marginBottom: 6 },
  itemText: { fontSize: 11, color: '#8B98A5', fontWeight: '500' },
  saveBtn: {
    marginTop: 16,
    backgroundColor: '#EFF3F4',
    paddingVertical: 10,
    borderRadius: 24,
    alignItems: 'center'
  },
  saveBtnText: { color: '#0F1419', fontWeight: '700', fontSize: 14 }
});
