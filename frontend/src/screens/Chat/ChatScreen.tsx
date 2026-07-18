import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { RecommendationsAPI } from '../../api';
import { Colors, Spacing, Typography } from '../../theme';
import { Header, Card } from '../../components';
import { Send, Sparkles, MessageCircle } from 'lucide-react-native';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  sources?: string[];
}

const ChatScreen = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init_1',
      text: 'Hello! I am Finora, your AI Financial Advisor. How can I help you optimize your personal finances today?',
      sender: 'ai',
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const quickPrompts = [
    'Can I buy a laptop?',
    'How can I save ₹5000 this month?',
    'Why are my expenses increasing?',
    'What is my budget status?'
  ];

  const handleSend = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;
    
    // Add user message
    const userMsgId = Date.now().toString();
    const newUserMsg: Message = { id: userMsgId, text: trimmed, sender: 'user' };
    setMessages((prev) => [...prev, newUserMsg]);
    setInputText('');
    setSending(true);
    
    // Auto Scroll to bottom
    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const res = await RecommendationsAPI.chat(trimmed);
      
      // Add AI response
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: res.answer,
        sender: 'ai',
        sources: res.sources
      };
      
      setMessages((prev) => [...prev, aiMsg]);
    } catch (e) {
      console.error(e);
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Sorry, I encountered an issue connecting to the advisor service. Please make sure the backend is active.',
        sender: 'ai',
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setSending(false);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
      style={styles.container}
    >
      <View style={styles.headerArea}>
        <Header title="AI Advisor" subtitle="Chat with Finora Multi-Agent System" />
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.chatArea}
        contentContainerStyle={styles.chatContent}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((msg) => (
          <View
            key={msg.id}
            style={[
              styles.bubbleContainer,
              msg.sender === 'user' ? styles.userContainer : styles.aiContainer,
            ]}
          >
            {msg.sender === 'ai' && (
              <View style={styles.aiAvatar}>
                <Sparkles color={Colors.accent} size={14} />
              </View>
            )}
            <View
              style={[
                styles.bubble,
                msg.sender === 'user' ? styles.userBubble : styles.aiBubble,
              ]}
            >
              <Text style={styles.bubbleText}>{msg.text}</Text>
              
              {msg.sources && msg.sources.length > 0 && (
                <Text style={styles.sourcesText}>
                  Sources: {msg.sources.join(', ')}
                </Text>
              )}
            </View>
          </View>
        ))}

        {sending && (
          <View style={[styles.bubbleContainer, styles.aiContainer]}>
            <View style={styles.aiAvatar}>
              <Sparkles color={Colors.accent} size={14} />
            </View>
            <View style={[styles.bubble, styles.aiBubble, styles.loadingBubble]}>
              <ActivityIndicator color={Colors.accent} size="small" />
            </View>
          </View>
        )}
      </ScrollView>

      {/* Quick Suggestions Scroll */}
      <View style={styles.suggestionsContainer}>
        <ScrollView horizontal={true} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestionsScroll}>
          {quickPrompts.map((prompt, idx) => (
            <TouchableOpacity
              key={idx}
              onPress={() => handleSend(prompt)}
              disabled={sending}
              style={styles.suggestionPill}
            >
              <MessageCircle color={Colors.textMuted} size={14} style={{ marginRight: 6 }} />
              <Text style={styles.suggestionText}>{prompt}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Input Tray */}
      <View style={styles.inputTray}>
        <TextInput
          value={inputText}
          onChangeText={setInputText}
          placeholder="Ask Finora about budget, saving..."
          placeholderTextColor={Colors.textMuted}
          style={styles.textInput}
          onSubmitEditing={() => handleSend(inputText)}
        />
        <TouchableOpacity
          onPress={() => handleSend(inputText)}
          disabled={!inputText.trim() || sending}
          style={[styles.sendButton, (!inputText.trim() || sending) && styles.sendDisabled]}
        >
          <Send color="#FFFFFF" size={18} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Spacing.xl,
  },
  headerArea: {
    borderBottomWidth: 1,
    borderColor: Colors.border,
  },
  chatArea: {
    flex: 1,
  },
  chatContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  bubbleContainer: {
    flexDirection: 'row',
    marginVertical: 6,
    maxWidth: '85%',
  },
  userContainer: {
    alignSelf: 'flex-end',
    justifyContent: 'flex-end',
  },
  aiContainer: {
    alignSelf: 'flex-start',
    justifyContent: 'flex-start',
  },
  aiAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderWidth: 1,
    borderColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    marginTop: 4,
  },
  bubble: {
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
  },
  userBubble: {
    backgroundColor: Colors.secondary,
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    backgroundColor: Colors.cardBg,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  loadingBubble: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  bubbleText: {
    fontSize: 15,
    color: '#FFFFFF',
    lineHeight: 22,
  },
  sourcesText: {
    fontSize: 10,
    color: Colors.accent,
    marginTop: 6,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  suggestionsContainer: {
    backgroundColor: Colors.background,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  suggestionsScroll: {
    paddingHorizontal: Spacing.md,
  },
  suggestionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    paddingVertical: 8,
    paddingHorizontal: Spacing.sm,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  suggestionText: {
    fontSize: 13,
    color: Colors.text,
    fontWeight: '500',
  },
  inputTray: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    backgroundColor: Colors.cardBg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  textInput: {
    flex: 1,
    height: 40,
    backgroundColor: '#1E293B',
    borderRadius: 20,
    paddingHorizontal: Spacing.md,
    color: '#FFFFFF',
    fontSize: 15,
    marginRight: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendDisabled: {
    opacity: 0.5,
  },
});

export default ChatScreen;
