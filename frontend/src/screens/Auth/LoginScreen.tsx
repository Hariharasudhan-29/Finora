import React, { useState } from 'react';
import { StyleSheet, Text, View, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useAuth } from '../../navigation';
import { AuthAPI } from '../../api';
import { Colors, Spacing, Typography } from '../../theme';
import { Button, Input, Card } from '../../components';

const LoginScreen = ({ navigation }: any) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const newErrors: any = {};
    if (!email) newErrors.email = 'Email is required';
    else if (!email.includes('@')) newErrors.email = 'Invalid email address';
    if (!password) newErrors.password = 'Password is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    
    setLoading(true);
    try {
      const response = await AuthAPI.login({ email, password });
      if (response && response.access_token) {
        await login(response.access_token);
      } else {
        Alert.alert('Error', 'Invalid credentials returned.');
      }
    } catch (error: any) {
      console.error(error);
      const msg = error.response?.data?.detail || 'Something went wrong during login.';
      Alert.alert('Login Failed', msg);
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
        <View style={styles.headerArea}>
          <Text style={styles.title}>Finora</Text>
          <Text style={styles.subtitle}>AI-Powered Money Manager</Text>
        </View>

        <Card style={styles.card}>
          <Text style={[Typography.h2, styles.cardTitle]}>Welcome Back</Text>
          
          <Input
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            placeholder="enter your email"
            keyboardType="email-address"
            error={errors.email}
          />
          
          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="enter your password"
            secureTextEntry={true}
            error={errors.password}
          />

          <Button
            title="Log In"
            onPress={handleLogin}
            loading={loading}
            style={styles.button}
          />

          <Button
            title="Create an Account"
            onPress={() => navigation.navigate('Register')}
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
  headerArea: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  title: {
    fontSize: 42,
    fontWeight: 'bold',
    color: Colors.primary,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
  card: {
    padding: Spacing.lg,
  },
  cardTitle: {
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  button: {
    marginTop: Spacing.md,
  },
  ghostButton: {
    marginTop: Spacing.sm,
  },
});

export default LoginScreen;
