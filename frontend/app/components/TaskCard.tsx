import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming,
  withSpring,
  withSequence,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

interface Task {
  id: string;
  title: string;
  description?: string;
  quadrant: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface TaskCardProps {
  task: Task;
  onUpdate: (taskId: string, updates: Partial<Task>) => void;
  onDelete: (taskId: string) => void;
  quadrantColor: string;
}

export function TaskCard({ task, onUpdate, onDelete, quadrantColor }: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(task.description || '');

  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);

  const handleComplete = () => {
    // Add celebration animation before completing
    scale.value = withSequence(
      withSpring(1.1, { duration: 200 }),
      withSpring(1, { duration: 200 })
    );
    
    // Complete the task
    setTimeout(() => {
      onUpdate(task.id, { status: 'completed' });
    }, 300);
  };

  const handleCompleteWithConfirmation = () => {
    Alert.alert(
      'Complete Task',
      'Mark this task as completed?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Complete', 
          onPress: () => onUpdate(task.id, { status: 'completed' }),
          style: 'default'
        },
      ]
    );
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Task',
      'Are you sure you want to delete this task?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          onPress: () => onDelete(task.id),
          style: 'destructive'
        },
      ]
    );
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    if (editTitle.trim()) {
      onUpdate(task.id, {
        title: editTitle.trim(),
        description: editDescription.trim() || undefined,
      });
      setIsEditing(false);
    }
  };

  const handleCancelEdit = () => {
    setEditTitle(task.title);
    setEditDescription(task.description || '');
    setIsEditing(false);
  };

  const panGesture = Gesture.Pan()
    .onStart(() => {
      scale.value = withTiming(1.05, { duration: 150 });
    })
    .onUpdate((event) => {
      translateX.value = event.translationX;
    })
    .onEnd((event) => {
      scale.value = withTiming(1, { duration: 150 });
      
      if (Math.abs(event.translationX) > 100) {
        // Swipe threshold reached
        if (event.translationX > 0) {
          // Swipe right - complete
          runOnJS(handleComplete)();
        } else {
          // Swipe left - delete
          runOnJS(handleDelete)();
        }
      }
      
      translateX.value = withTiming(0, { duration: 200 });
    });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: translateX.value },
        { scale: scale.value },
      ],
    };
  });

  if (isEditing) {
    return (
      <View style={[styles.taskCard, styles.editingCard]}>
        <TextInput
          style={styles.editInput}
          value={editTitle}
          onChangeText={setEditTitle}
          placeholder="Task title"
          multiline
          autoFocus
        />
        <TextInput
          style={styles.editDescriptionInput}
          value={editDescription}
          onChangeText={setEditDescription}
          placeholder="Description (optional)"
          multiline
        />
        <View style={styles.editActions}>
          <TouchableOpacity onPress={handleCancelEdit} style={styles.cancelButton}>
            <Ionicons name="close" size={18} color="#FF3B30" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSaveEdit} style={styles.saveButton}>
            <Ionicons name="checkmark" size={18} color="#34C759" />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={[animatedStyle]}>
        <TouchableOpacity
          style={styles.taskCard}
          onLongPress={handleEdit}
          delayLongPress={500}
        >
          <View style={styles.taskHeader}>
            <View style={[styles.taskIndicator, { backgroundColor: quadrantColor }]} />
            <Text style={styles.taskTitle} numberOfLines={2}>
              {task.title}
            </Text>
            <View style={styles.taskActions}>
              <TouchableOpacity onPress={handleComplete} style={styles.actionButton}>
                <Ionicons name="checkmark-circle-outline" size={20} color="#34C759" />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleDelete} style={styles.actionButton}>
                <Ionicons name="trash-outline" size={18} color="#FF3B30" />
              </TouchableOpacity>
            </View>
          </View>
          
          {task.description && (
            <Text style={styles.taskDescription} numberOfLines={2}>
              {task.description}
            </Text>
          )}
          
          <View style={styles.taskFooter}>
            <Text style={styles.taskDate}>
              {new Date(task.created_at).toLocaleDateString()}
            </Text>
            <View style={styles.footerActions}>
              <TouchableOpacity onPress={handleEdit} style={styles.footerButton}>
                <Ionicons name="create-outline" size={16} color="#666" />
                <Text style={styles.footerButtonText}>Edit</Text>
              </TouchableOpacity>
              <Text style={styles.swipeHint}>Swipe → Complete | ← Delete</Text>
            </View>
          </View>

          {/* Swipe Indicators */}
          <View style={[styles.swipeIndicator, styles.swipeLeft]}>
            <Ionicons name="trash-outline" size={20} color="#FF3B30" />
          </View>
          <View style={[styles.swipeIndicator, styles.swipeRight]}>
            <Ionicons name="checkmark" size={20} color="#34C759" />
          </View>
        </TouchableOpacity>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  taskCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    position: 'relative',
    overflow: 'hidden',
  },
  editingCard: {
    backgroundColor: '#F8F9FA',
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  taskIndicator: {
    width: 4,
    height: 16,
    borderRadius: 2,
    marginRight: 8,
    marginTop: 2,
  },
  taskTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
    lineHeight: 18,
  },
  taskActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 4,
  },
  taskDescription: {
    fontSize: 12,
    color: '#666',
    marginLeft: 12,
    marginBottom: 8,
    lineHeight: 16,
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginLeft: 12,
  },
  taskDate: {
    fontSize: 10,
    color: '#999',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  footerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    gap: 4,
  },
  footerButtonText: {
    fontSize: 12,
    color: '#666',
  },
  swipeHint: {
    fontSize: 10,
    color: '#999',
    fontStyle: 'italic',
  },
  editInput: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  editDescriptionInput: {
    fontSize: 12,
    color: '#666',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    padding: 8,
    marginBottom: 12,
    backgroundColor: '#fff',
    minHeight: 32,
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancelButton: {
    padding: 8,
    backgroundColor: '#FFE5E5',
    borderRadius: 8,
  },
  saveButton: {
    padding: 8,
    backgroundColor: '#E5F8E5',
    borderRadius: 8,
  },
  swipeIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 60,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.7,
  },
  swipeLeft: {
    right: 0,
    backgroundColor: '#FFE5E5',
  },
  swipeRight: {
    left: 0,
    backgroundColor: '#E5F8E5',
  },
});