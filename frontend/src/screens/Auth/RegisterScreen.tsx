import React, { useState } from 'react';
import { StyleSheet, Text, View, Alert, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { AuthAPI } from '../../api';
import { Colors, Spacing, Typography } from '../../theme';
import { Button, Input, Card } from '../../components';

const RegisterScreen = ({ navigation }: any) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [income, setIncome] = useState('');
  const [riskProfile, setRiskProfile] = useState<'Low' | 'Moderate' | 'High'>('Moderate');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; name?: string; income?: string }>({});

  const validate = () => {
    const newErrors: any = {};
    if (!name) newErrors.name = 'Full name is required';
    if (!email) newErrors.email = 'Email is required';
    else if (!email.includes('@')) newErrors.email = 'Invalid email';
    if (!password) newErrors.password = 'Password is required';
    else if (password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (!income) newErrors.income = 'Monthly income is required';
    else if (isNaN(Number(income)) || Number(income) <= 0) newErrors.income = 'Must be a positive number';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    
    setLoading(true);
    try {
      await AuthAPI.register({
        email,
        password,
        name,
        income: parseFloat(income),
        risk_profile: riskProfile,
      });
      Alert.alert(
        'Success',
        'Account created successfully! Please log in.',
        [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
      );
    } catch (error: any) {
      console.error(error);
      const msg = error.response?.data?.detail || 'Registration failed.';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <Card style={styles.card}>
          <Text style={[Typography.h2, styles.cardTitle]}>Create Account</Text>

          <Input
            label="Full Name"
            value={name}
            onChangeText={setName}
            placeholder="John Doe"
            error={errors.name}
          />
          
          <Input
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            placeholder="john@example.com"
            keyboardType="email-address"
            error={errors.email}
          />
          
          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Min. 6 characters"
            secureTextEntry={true}
            error={errors.password}
          />

          <Input
            label="Monthly Income (₹)"
            value={income}
            onChangeText={setIncome}
            placeholder="e.g. 50000"
            keyboardType="numeric"
            error={errors.income}
          />

          {/* Risk Profile Selection */}
          <Text style={styles.riskLabel}>Investment Risk Profile</Text>
          <View style={styles.riskContainer}>
            {(['Low', 'Moderate', 'High'] as const).map((profile) => (
              <TouchableOpacity
                key={profile}
                style={[
                  styles.riskButton,
                  riskProfile === profile && styles.riskActive,
                ]}
                onPress={() => setRiskProfile(profile)}
              >
                <Text style={[
                  styles.riskText,
                  riskProfile === profile && styles.riskTextActive
                ]}>
                  {profile}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Button
            title="Register"
            onPress={handleRegister}
            loading={loading}
            style={styles.button}
          />

          <Button
            title="Back to Login"
            onPress={() => navigation.navigate('Login')}
            variant="ghost"
            style={styles.ghostButton}
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.md,
  },
  card: {
    padding: Spacing.lg,
  },
  cardTitle: {
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  riskLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  riskContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  riskButton: {
    flex: 1,
    height: 40,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
  },
  riskActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  riskText: {
    color: Colors.textMuted,
    fontWeight: '600',
  },
  riskTextActive: {
    color: Colors.primary,
  },
  button: {
    marginTop: Spacing.md,
  },
  ghostButton: {
    marginTop: Spacing.sm,
  },
});

export default RegisterScreen;
