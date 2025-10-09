import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';

interface TaskCreationModalProps {
  visible: boolean;
  onClose: () => void;
  onTaskCreated: () => void;
  selectedQuadrant?: string;
}

export function TaskCreationModal({ 
  visible, 
  onClose, 
  onTaskCreated, 
  selectedQuadrant 
}: TaskCreationModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [quadrant, setQuadrant] = useState(selectedQuadrant || 'urgent_important');
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);

  const { token } = useAuth();
  const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL + '/api';

  const quadrants = [
    {
      id: 'urgent_important',
      title: 'Do First',
      subtitle: 'Urgent & Important',
      color: '#FF3B30',
      icon: 'flash' as const,
    },
    {
      id: 'not_urgent_important',
      title: 'Schedule',
      subtitle: 'Important & Not Urgent',
      color: '#FF9500',
      icon: 'calendar' as const,
    },
    {
      id: 'urgent_not_important',
      title: 'Delegate',
      subtitle: 'Urgent & Not Important',
      color: '#FFCC00',
      icon: 'people' as const,
    },
    {
      id: 'not_urgent_not_important',
      title: 'Eliminate',
      subtitle: 'Not Urgent & Not Important',
      color: '#8E8E93',
      icon: 'trash-bin' as const,
    },
  ];

  useEffect(() => {
    if (selectedQuadrant) {
      setQuadrant(selectedQuadrant);
    }
  }, [selectedQuadrant]);

  const requestMicrophonePermission = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Error requesting microphone permission:', error);
      return false;
    }
  };

  const startRecording = async () => {
    try {
      const hasPermission = await requestMicrophonePermission();
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please enable microphone access to use voice input');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(recording);
      setIsRecording(true);
    } catch (error) {
      console.error('Failed to start recording', error);
      Alert.alert('Error', 'Failed to start voice recording');
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    try {
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
      });
      
      const uri = recording.getURI();
      setRecording(null);

      // For now, show placeholder since we need server-side speech recognition
      // In a real app, you would send the audio file to a speech recognition service
      Alert.alert(
        'Voice Input', 
        'Voice recording completed. For this demo, please type your task manually.',
        [{ text: 'OK' }]
      );

    } catch (error) {
      console.error('Failed to stop recording', error);
      Alert.alert('Error', 'Failed to process voice recording');
    }
  };

  const handleVoiceInput = async () => {
    if (isRecording) {
      await stopRecording();
    } else {
      await startRecording();
    }
  };

  const handleCreateTask = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a task title');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/tasks`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          quadrant,
        }),
      });

      if (response.ok) {
        setTitle('');
        setDescription('');
        setQuadrant(selectedQuadrant || 'urgent_important');
        onTaskCreated();
      } else {
        Alert.alert('Error', 'Failed to create task');
      }
    } catch (error) {
      console.error('Error creating task:', error);
      Alert.alert('Error', 'Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setTitle('');
    setDescription('');
    setQuadrant(selectedQuadrant || 'urgent_important');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>New Task</Text>
            <TouchableOpacity
              onPress={handleCreateTask}
              disabled={loading}
              style={[styles.createButton, loading && styles.createButtonDisabled]}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#007AFF" />
              ) : (
                <Text style={styles.createButtonText}>Create</Text>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Task Input */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Task Title</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.titleInput}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="What needs to be done?"
                  multiline
                  autoFocus
                />
                <TouchableOpacity 
                  onPress={handleVoiceInput}
                  style={[styles.voiceButton, isRecording && styles.voiceButtonRecording]}
                >
                  <Ionicons 
                    name={isRecording ? "stop" : "mic"} 
                    size={20} 
                    color={isRecording ? "#FF3B30" : "#007AFF"} 
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Description */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Description (Optional)</Text>
              <TextInput
                style={styles.descriptionInput}
                value={description}
                onChangeText={setDescription}
                placeholder="Add more details..."
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Quadrant Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Priority Quadrant</Text>
              <View style={styles.quadrantGrid}>
                {quadrants.map((q) => (
                  <TouchableOpacity
                    key={q.id}
                    style={[
                      styles.quadrantOption,
                      quadrant === q.id && styles.quadrantOptionSelected,
                      { borderColor: q.color }
                    ]}
                    onPress={() => setQuadrant(q.id)}
                  >
                    <Ionicons name={q.icon} size={24} color={q.color} />
                    <Text style={[styles.quadrantTitle, { color: q.color }]}>
                      {q.title}
                    </Text>
                    <Text style={styles.quadrantSubtitle}>{q.subtitle}</Text>
                    {quadrant === q.id && (
                      <View style={[styles.selectedIndicator, { backgroundColor: q.color }]}>
                        <Ionicons name="checkmark" size={16} color="#fff" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  closeButton: {
    padding: 4,
    width: 60,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  createButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    width: 60,
    alignItems: 'center',
  },
  createButtonDisabled: {
    opacity: 0.6,
  },
  createButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  titleInput: {
    flex: 1,
    fontSize: 16,
    color: '#1a1a1a',
    paddingVertical: 12,
    minHeight: 44,
  },
  voiceButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0F8FF',
    borderRadius: 22,
    marginLeft: 8,
  },
  voiceButtonRecording: {
    backgroundColor: '#FFE5E5',
  },
  descriptionInput: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#1a1a1a',
    textAlignVertical: 'top',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  quadrantGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quadrantOption: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E5EA',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  quadrantOptionSelected: {
    borderWidth: 2,
  },
  quadrantTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  quadrantSubtitle: {
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
    marginTop: 4,
  },
  selectedIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
});