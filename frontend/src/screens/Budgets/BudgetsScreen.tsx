import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Modal, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { BudgetsAPI, GoalsAPI } from '../../api';
import { Colors, Spacing, Typography } from '../../theme';
import { Card, Header, Button, Input } from '../../components';
import { Plus, Trash2, PiggyBank, Target, Percent } from 'lucide-react-native';

interface BudgetItem {
  id: number;
  category: string;
  limit_amount: number;
  current_spent: number;
}

interface GoalItem {
  id: number;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string;
}

const BudgetsScreen = () => {
  const [activeTab, setActiveTab] = useState<'budgets' | 'goals'>('budgets');
  const [loading, setLoading] = useState(true);
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [goals, setGoals] = useState<GoalItem[]>([]);

  // Modals state
  const [budgetModalVisible, setBudgetModalVisible] = useState(false);
  const [goalModalVisible, setGoalModalVisible] = useState(false);

  // Budget Form
  const [category, setCategory] = useState('');
  const [limit, setLimit] = useState('');

  // Goal Form
  const [goalName, setGoalName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentSaved, setCurrentSaved] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'budgets') {
        const bData = await BudgetsAPI.list();
        setBudgets(bData);
      } else {
        const gData = await GoalsAPI.list();
        setGoals(gData);
      }
    } catch (e) {
      console.error('Failed to load budgets/goals:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleAddBudget = async () => {
    if (!category || !limit || isNaN(Number(limit)) || Number(limit) <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid category and limit.');
      return;
    }
    try {
      await BudgetsAPI.create({
        category,
        limit_amount: parseFloat(limit),
      });
      Alert.alert('Success', 'Budget set successfully!');
      setCategory('');
      setLimit('');
      setBudgetModalVisible(false);
      fetchData();
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Failed to save budget.');
    }
  };

  const handleAddGoal = async () => {
    if (!goalName || !targetAmount || isNaN(Number(targetAmount)) || Number(targetAmount) <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid goal name and target.');
      return;
    }
    const saved = currentSaved ? parseFloat(currentSaved) : 0;
    try {
      await GoalsAPI.create({
        name: goalName,
        target_amount: parseFloat(targetAmount),
        current_amount: saved,
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days default
      });
      Alert.alert('Success', 'Savings goal created!');
      setGoalName('');
      setTargetAmount('');
      setCurrentSaved('');
      setGoalModalVisible(false);
      fetchData();
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Failed to save goal.');
    }
  };

  const handleDeleteBudget = (id: number) => {
    Alert.alert('Delete Budget', 'Remove this category budget limit?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await BudgetsAPI.delete(id);
        fetchData();
      }}
    ]);
  };

  const handleDeleteGoal = (id: number) => {
    Alert.alert('Delete Goal', 'Remove this savings goal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await GoalsAPI.delete(id);
        fetchData();
      }}
    ]);
  };

  const renderProgressBar = (spentOrSaved: number, limitOrTarget: number, isGoal = false) => {
    const percent = Math.min(100, Math.max(0, (spentOrSaved / limitOrTarget) * 100));
    let color = Colors.primary;
    if (!isGoal && percent > 90) color = Colors.error;
    else if (!isGoal && percent > 75) color = Colors.warning;
    
    return (
      <View style={styles.progressContainer}>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFilled, { width: `${percent}%`, backgroundColor: color }]} />
        </View>
        <View style={styles.progressLabels}>
          <Text style={styles.progressValText}>
            ₹{spentOrSaved.toFixed(0)} of ₹{limitOrTarget.toFixed(0)}
          </Text>
          <Text style={[styles.progressValText, { color }]}>{percent.toFixed(0)}%</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Header title="Budgets & Goals" subtitle="Configure limits & track target savings" />

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'budgets' && styles.tabActive]}
          onPress={() => setActiveTab('budgets')}
        >
          <Text style={[styles.tabText, activeTab === 'budgets' && styles.tabTextActive]}>
            Category Budgets
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'goals' && styles.tabActive]}
          onPress={() => setActiveTab('goals')}
        >
          <Text style={[styles.tabText, activeTab === 'goals' && styles.tabTextActive]}>
            Savings Goals
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content Scroll */}
      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <ScrollView style={styles.scroll}>
          {activeTab === 'budgets' ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={Typography.h2}>Monthly Budgets</Text>
                <TouchableOpacity onPress={() => setBudgetModalVisible(true)} style={styles.plusButton}>
                  <Plus color="#FFFFFF" size={20} />
                </TouchableOpacity>
              </View>

              {budgets.length === 0 ? (
                <Card style={styles.emptyCard}>
                  <Text style={Typography.bodyMuted}>No budget limits set. Create one above!</Text>
                </Card>
              ) : (
                budgets.map((b) => (
                  <Card key={b.id} style={styles.itemCard}>
                    <View style={styles.cardHeaderRow}>
                      <Text style={Typography.h3}>{b.category}</Text>
                      <TouchableOpacity onPress={() => handleDeleteBudget(b.id)}>
                        <Trash2 color={Colors.textMuted} size={16} />
                      </TouchableOpacity>
                    </View>
                    {renderProgressBar(b.current_spent, b.limit_amount, false)}
                  </Card>
                ))
              )}
            </View>
          ) : (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={Typography.h2}>Savings Progress</Text>
                <TouchableOpacity onPress={() => setGoalModalVisible(true)} style={styles.plusButton}>
                  <Plus color="#FFFFFF" size={20} />
                </TouchableOpacity>
              </View>

              {goals.length === 0 ? (
                <Card style={styles.emptyCard}>
                  <Text style={Typography.bodyMuted}>No savings goals set. Create one above!</Text>
                </Card>
              ) : (
                goals.map((g) => (
                  <Card key={g.id} style={styles.itemCard}>
                    <View style={styles.cardHeaderRow}>
                      <View style={styles.goalTitleArea}>
                        <Target color={Colors.secondary} size={18} style={{ marginRight: 6 }} />
                        <Text style={Typography.h3}>{g.name}</Text>
                      </View>
                      <TouchableOpacity onPress={() => handleDeleteGoal(g.id)}>
                        <Trash2 color={Colors.textMuted} size={16} />
                      </TouchableOpacity>
                    </View>
                    {renderProgressBar(g.current_amount, g.target_amount, true)}
                  </Card>
                ))
              )}
            </View>
          )}
        </ScrollView>
      )}

      {/* Budget Modal */}
      <Modal visible={budgetModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalBg}>
          <View style={styles.modalContainer}>
            <Text style={[Typography.h2, styles.modalTitle]}>Set Budget Limit</Text>
            <Input
              label="Category Name"
              value={category}
              onChangeText={setCategory}
              placeholder="e.g. Food & Dining, Shopping, Transport"
            />
            <Input
              label="Monthly Limit (₹)"
              value={limit}
              onChangeText={setLimit}
              placeholder="e.g. 5000"
              keyboardType="numeric"
            />
            <View style={styles.modalActions}>
              <Button title="Cancel" onPress={() => setBudgetModalVisible(false)} variant="ghost" style={styles.modalBtn} />
              <Button title="Save" onPress={handleAddBudget} style={[styles.modalBtn, { backgroundColor: Colors.primary }]} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Goal Modal */}
      <Modal visible={goalModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalBg}>
          <View style={styles.modalContainer}>
            <Text style={[Typography.h2, styles.modalTitle]}>Create Savings Goal</Text>
            <Input
              label="Goal Name"
              value={goalName}
              onChangeText={setGoalName}
              placeholder="e.g. Vacation Fund, Laptop"
            />
            <Input
              label="Target Amount (₹)"
              value={targetAmount}
              onChangeText={setTargetAmount}
              placeholder="e.g. 50000"
              keyboardType="numeric"
            />
            <Input
              label="Current Saved Amount (₹)"
              value={currentSaved}
              onChangeText={setCurrentSaved}
              placeholder="e.g. 5000 (default 0)"
              keyboardType="numeric"
            />
            <View style={styles.modalActions}>
              <Button title="Cancel" onPress={() => setGoalModalVisible(false)} variant="ghost" style={styles.modalBtn} />
              <Button title="Save" onPress={handleAddGoal} style={[styles.modalBtn, { backgroundColor: Colors.primary }]} />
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
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 8,
    marginHorizontal: Spacing.md,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  tabButton: {
    flex: 1,
    height: 38,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: Colors.cardBg,
    borderColor: Colors.border,
    borderWidth: 1,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  tabTextActive: {
    color: Colors.primary,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    flex: 1,
    paddingHorizontal: Spacing.md,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  plusButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemCard: {
    marginVertical: 6,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  goalTitleArea: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressContainer: {
    marginTop: Spacing.xs,
    width: '100%',
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#1E293B',
    borderRadius: 4,
    width: '100%',
    overflow: 'hidden',
  },
  progressBarFilled: {
    height: '100%',
    borderRadius: 4,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  progressValText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '500',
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
});

export default BudgetsScreen;
