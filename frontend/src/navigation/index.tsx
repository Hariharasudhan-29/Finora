import React, { createContext, useContext, useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActivityIndicator, View } from 'react-native';
import { Home, MessageSquare, CreditCard, PieChart } from 'lucide-react-native';

import { Colors } from '../theme';

// Import Screens (we'll implement these next)
import LoginScreen from '../screens/Auth/LoginScreen';
import RegisterScreen from '../screens/Auth/RegisterScreen';
import HomeScreen from '../screens/Home/HomeScreen';
import TransactionsScreen from '../screens/Txns/TransactionsScreen';
import BudgetsScreen from '../screens/Budgets/BudgetsScreen';
import ChatScreen from '../screens/Chat/ChatScreen';

interface AuthContextType {
  userToken: string | null;
  login: (token: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, cardStyle: { backgroundColor: Colors.background } }}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
  </Stack.Navigator>
);

const AppTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarStyle: {
        backgroundColor: Colors.cardBg,
        borderTopColor: Colors.border,
        height: 60,
        paddingBottom: 8,
        paddingTop: 8,
      },
      tabBarActiveTintColor: Colors.primary,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarIcon: ({ color, size }) => {
        if (route.name === 'Dashboard') {
          return <Home color={color} size={size} />;
        } else if (route.name === 'Transactions') {
          return <CreditCard color={color} size={size} />;
        } else if (route.name === 'Budgets & Goals') {
          return <PieChart color={color} size={size} />;
        } else if (route.name === 'AI Advisor') {
          return <MessageSquare color={color} size={size} />;
        }
        return null;
      },
    })}
  >
    <Tab.Screen name="Dashboard" component={HomeScreen} />
    <Tab.Screen name="Transactions" component={TransactionsScreen} />
    <Tab.Screen name="Budgets & Goals" component={BudgetsScreen} />
    <Tab.Screen name="AI Advisor" component={ChatScreen} />
  </Tab.Navigator>
);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userToken, setUserToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const bootstrapAsync = async () => {
      try {
        const token = await AsyncStorage.getItem('user_token');
        setUserToken(token);
      } catch (e) {
        console.error('Failed to load token:', e);
      } finally {
        setLoading(false);
      }
    };
    bootstrapAsync();
  }, []);

  const authContext = {
    userToken,
    login: async (token: string) => {
      try {
        await AsyncStorage.setItem('user_token', token);
        setUserToken(token);
      } catch (e) {
        console.error('Error saving user token:', e);
      }
    },
    logout: async () => {
      try {
        await AsyncStorage.removeItem('user_token');
        setUserToken(null);
      } catch (e) {
        console.error('Error clearing user token:', e);
      }
    },
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return <AuthContext.Provider value={authContext}>{children}</AuthContext.Provider>;
};

export const Navigation = () => {
  const { userToken } = useAuth();
  
  return (
    <NavigationContainer>
      {userToken ? <AppTabs /> : <AuthStack />}
    </NavigationContainer>
  );
};
