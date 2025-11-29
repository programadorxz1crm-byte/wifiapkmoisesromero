import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, Button, FlatList, Alert, StyleSheet } from 'react-native';

const API_BASE = 'http://localhost:3001';

export default function App() {
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [note, setNote] = useState('');
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(false);

  async function fetchVouchers() {
    try {
      const res = await fetch(`${API_BASE}/api/vouchers`);
      const data = await res.json();
      setVouchers(data);
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => { fetchVouchers(); }, []);

  async function createVoucher() {
    const minutes = parseInt(durationMinutes, 10);
    if (!Number.isFinite(minutes) || minutes <= 0) {
      Alert.alert('Duración inválida', 'Ingresa minutos > 0');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/vouchers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ durationMinutes: minutes, note })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      Alert.alert('Código generado', `Código: ${data.code} (expira en ${data.durationMinutes} min)`);
      setNote('');
      await fetchVouchers();
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}> 
      <View style={styles.container}>
        <Text style={styles.title}>Administración de Acceso Wi‑Fi</Text>
        <Text style={styles.label}>Duración (minutos)</Text>
        <TextInput
          value={durationMinutes}
          onChangeText={setDurationMinutes}
          keyboardType="numeric"
          style={styles.input}
          placeholder="60"
        />
        <Text style={styles.label}>Nota (opcional)</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          style={styles.input}
          placeholder="Cliente, habitación, etc."
        />
        <Button title={loading ? 'Generando...' : 'Generar Código'} onPress={createVoucher} disabled={loading} />

        <Text style={[styles.title, { marginTop: 24 }]}>Códigos generados</Text>
        <FlatList
          data={vouchers}
          keyExtractor={(item) => item.code}
          renderItem={({ item }) => (
            <View style={styles.item}>
              <Text style={styles.itemCode}>{item.code}</Text>
              <Text style={styles.itemText}>Duración: {item.durationMinutes} min</Text>
              <Text style={styles.itemText}>Expira: {new Date(item.expiresAt).toLocaleString()}</Text>
              {item.note ? <Text style={styles.itemNote}>Nota: {item.note}</Text> : null}
            </View>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0a0a0a' },
  container: { flex: 1, padding: 16 },
  title: { fontSize: 20, fontWeight: '600', color: '#fff', marginBottom: 8 },
  label: { color: '#ddd', marginTop: 12 },
  input: { backgroundColor: '#181818', color: '#fff', borderColor: '#333', borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, marginTop: 6 },
  item: { borderColor: '#222', borderWidth: 1, borderRadius: 8, padding: 12, marginTop: 8, backgroundColor: '#121212' },
  itemCode: { color: '#93c5fd', fontWeight: '700', fontSize: 16 },
  itemText: { color: '#c9c9c9' },
  itemNote: { color: '#c1f1c1' }
});