import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, Modal, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { TransactionsAPI } from '../../api';
import { Colors, Spacing, Typography } from '../../theme';
import { Card, Header, Button, Input } from '../../components';
import { Plus, Trash2, AlertCircle, Calendar, ShoppingBag, Upload } from 'lucide-react-native';
import * as DocumentPicker from 'expo-document-picker';

interface TransactionItem {
  id: number;
  amount: number;
  category: string;
  merchant: string | null;
  description: string | null;
  date: string;
  is_anomaly: boolean;
}

const TransactionsScreen = () => {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  
  // Form state
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchTransactions = async () => {
    try {
      const data = await TransactionsAPI.list();
      setTransactions(data);
    } catch (e) {
      console.error('Failed to fetch transactions:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const handleAddTransaction = async () => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid amount.');
      return;
    }
    
    setSubmitting(true);
    try {
      const res = await TransactionsAPI.create({
        amount: parseFloat(amount),
        merchant: merchant || null,
        description: description || null,
        category: 'Uncategorized', // Classifier on backend will automatically predict this
      });
      
      Alert.alert('Success', 'Transaction recorded!');
      
      // Reset form
      setAmount('');
      setMerchant('');
      setDescription('');
      setModalVisible(false);
      
      // Refresh list
      fetchTransactions();
    } catch (e: any) {
      console.error(e);
      Alert.alert('Error', 'Failed to add transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadStatement = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true
      });
      
      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }
      
      const asset = result.assets[0];
      setLoading(true);
      
      const response = await TransactionsAPI.uploadStatement(
        asset.uri,
        asset.name,
        asset.mimeType || 'application/pdf',
        asset.file
      );
      
      Alert.alert(
        'Upload Success',
        `Successfully imported ${response.imported_count} transactions!\nAnomalies detected: ${response.anomaly_count}`
      );
      
      fetchTransactions();
    } catch (e: any) {
      console.error(e);
      const msg = e.response?.data?.detail || 'Failed to upload statement.';
      Alert.alert('Upload Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTransaction = (id: number) => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await TransactionsAPI.delete(id);
              fetchTransactions();
            } catch (e) {
              console.error('Failed to delete:', e);
              Alert.alert('Error', 'Failed to delete transaction.');
            }
          },
        },
      ]
    );
  };

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    } catch (e) {
      return isoString;
    }
  };

  const renderItem = ({ item }: { item: TransactionItem }) => (
    <Card style={[styles.txnCard, item.is_anomaly && styles.anomalyCard]}>
      <View style={styles.txnLeft}>
        <View style={styles.iconContainer}>
          <ShoppingBag color={Colors.primary} size={20} />
        </View>
        <View style={styles.txnDetails}>
          <Text style={[Typography.h3, styles.merchantText]}>
            {item.merchant || item.description || 'Unknown Spend'}
          </Text>
          <Text style={Typography.caption}>{item.category} • {formatDate(item.date)}</Text>
          {item.is_anomaly && (
            <View style={styles.anomalyBadge}>
              <AlertCircle color={Colors.error} size={12} />
              <Text style={styles.anomalyBadgeText}>⚠️ Unusual Spending Alert</Text>
            </View>
          )}
        </View>
      </View>
      <View style={styles.txnRight}>
        <Text style={[styles.amountText, item.is_anomaly && { color: Colors.error }]}>
          ₹{item.amount.toFixed(2)}
        </Text>
        <TouchableOpacity onPress={() => handleDeleteTransaction(item.id)} style={styles.deleteBtn}>
          <Trash2 color={Colors.textMuted} size={16} />
        </TouchableOpacity>
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Header title="Transactions" subtitle="Real-time categorizations & anomalies" />
        <View style={styles.actionButtons}>
          <TouchableOpacity onPress={handleUploadStatement} style={[styles.addButton, styles.uploadButton]}>
            <Upload color="#FFFFFF" size={20} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setModalVisible(true)} style={styles.addButton}>
            <Plus color="#FFFFFF" size={24} />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <Card style={styles.emptyCard}>
              <Text style={Typography.bodyMuted}>No transactions found. Click "+" to add one!</Text>
            </Card>
          }
        />
      )}

      {/* Add Transaction Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalBg}>
          <View style={styles.modalContainer}>
            <Text style={[Typography.h2, styles.modalTitle]}>Add Transaction</Text>
            
            <Input
              label="Amount (₹)"
              value={amount}
              onChangeText={setAmount}
              placeholder="e.g. 500.00"
              keyboardType="numeric"
            />
            <Input
              label="Merchant"
              value={merchant}
              onChangeText={setMerchant}
              placeholder="e.g. Swiggy, Uber, Amazon"
            />
            <Input
              label="Description / Note"
              value={description}
              onChangeText={setDescription}
              placeholder="e.g. Dinner with friends"
            />

            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setModalVisible(false)}
                variant="ghost"
                style={styles.modalBtn}
              />
              <Button
                title="Save"
                onPress={handleAddTransaction}
                loading={submitting}
                style={[styles.modalBtn, { backgroundColor: Colors.primary }]}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Spacing.xl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingRight: Spacing.md,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  txnCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    marginVertical: 4,
  },
  anomalyCard: {
    borderColor: Colors.error,
    borderWidth: 1.5,
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
  },
  txnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  txnDetails: {
    flex: 1,
  },
  merchantText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  anomalyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  anomalyBadgeText: {
    color: Colors.error,
    fontSize: 11,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  txnRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: Spacing.sm,
  },
  amountText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  deleteBtn: {
    marginTop: Spacing.sm,
    padding: 4,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  modalContainer: {
    backgroundColor: Colors.cardBg,
    borderRadius: 16,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalTitle: {
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
  },
  modalBtn: {
    flex: 1,
    marginHorizontal: Spacing.xs,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  uploadButton: {
    backgroundColor: Colors.secondary,
    marginRight: Spacing.sm,
    width: 40,
    height: 40,
    borderRadius: 20,
    shadowColor: Colors.secondary,
  },
});

export default TransactionsScreen;
