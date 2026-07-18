import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, RefreshControl, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useAuth } from '../../navigation';
import { InsightsAPI } from '../../api';
import { Colors, Spacing, Typography } from '../../theme';
import { Card, Header, Button } from '../../components';
import { LogOut, RefreshCw, Shield, AlertTriangle, Lightbulb, PiggyBank } from 'lucide-react-native';

const HomeScreen = () => {
  const { logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<{ financial_health_score: number; insights: any[] } | null>(null);

  const fetchDashboardData = async () => {
    try {
      const res = await InsightsAPI.get();
      setData(res);
    } catch (e) {
      console.error('Failed to load dashboard:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return Colors.success;
    if (score >= 50) return Colors.warning;
    return Colors.error;
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'warning': return <AlertTriangle color={Colors.error} size={20} />;
      case 'saving': return <PiggyBank color={Colors.secondary} size={20} />;
      case 'positive': return <Shield color={Colors.success} size={20} />;
      default: return <Lightbulb color={Colors.accent} size={20} />;
    }
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const score = data?.financial_health_score ?? 100;
  const insights = data?.insights ?? [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
      }
    >
      <View style={styles.topBar}>
        <Header title="Dashboard" subtitle="Finora Wealth Intelligence" />
        <TouchableOpacity onPress={logout} style={styles.logoutButton}>
          <LogOut color={Colors.error} size={20} />
        </TouchableOpacity>
      </View>

      {/* Financial Health Score Wheel */}
      <Card style={styles.scoreCard}>
        <Text style={[Typography.h3, styles.scoreCardTitle]}>Financial Health Score</Text>
        <View style={styles.scoreWheelContainer}>
          <View style={[styles.scoreWheel, { borderColor: getScoreColor(score) }]}>
            <Text style={[styles.scoreNumber, { color: getScoreColor(score) }]}>{score}</Text>
            <Text style={styles.scoreText}>out of 100</Text>
          </View>
        </View>
        <Text style={styles.scoreDescription}>
          {score >= 80 ? 'Excellent! Your spending habits and savings rate are optimized.' :
           score >= 50 ? 'Good, but there are areas for optimization (e.g., bills or budgets).' :
           'Alert! High discretionary spending or exceeded budgets detected.'}
        </Text>
      </Card>

      {/* AI Insights Segment */}
      <Text style={[Typography.h2, styles.sectionTitle]}>AI Proactive Insights</Text>
      {insights.length === 0 ? (
        <Card>
          <Text style={Typography.bodyMuted}>No insights generated yet. Add transactions to see analyses.</Text>
        </Card>
      ) : (
        insights.map((insight, idx) => (
          <Card key={insight.id || idx} style={styles.insightCard}>
            <View style={styles.insightHeader}>
              {getInsightIcon(insight.type)}
              <Text style={[Typography.h3, styles.insightTitle]}>{insight.title}</Text>
            </View>
            <Text style={[Typography.bodyMuted, styles.insightMessage]}>{insight.message}</Text>
          </Card>
        ))
      )}

      <Button
        title="Refresh Analytics"
        onPress={onRefresh}
        variant="ghost"
        style={styles.refreshButton}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.md,
    paddingTop: Spacing.xl,
  },
  loaderContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoutButton: {
    padding: Spacing.sm,
    backgroundColor: '#1E293B',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreCard: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  scoreCardTitle: {
    color: Colors.textMuted,
    marginBottom: Spacing.md,
  },
  scoreWheelContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: Spacing.sm,
  },
  scoreWheel: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.5)',
  },
  scoreNumber: {
    fontSize: 40,
    fontWeight: 'bold',
  },
  scoreText: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: -4,
  },
  scoreDescription: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.md,
    lineHeight: 20,
  },
  sectionTitle: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    fontWeight: '700',
  },
  insightCard: {
    marginVertical: 6,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  insightTitle: {
    marginLeft: Spacing.sm,
    fontSize: 16,
  },
  insightMessage: {
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 28, // indent text to align below title
  },
  refreshButton: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.xl,
  },
});

export default HomeScreen;
