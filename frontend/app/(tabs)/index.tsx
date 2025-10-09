import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { TaskCreationModal } from '../components/TaskCreationModal';
import { TaskCard } from '../components/TaskCard';

interface Task {
  id: string;
  title: string;
  description?: string;
  quadrant: string;
  status: string;
  created_at: string;
  updated_at: string;
}

const { width } = Dimensions.get('window');
const quadrantWidth = (width - 48) / 2; // 24px padding on each side, 8px gap in middle

export default function MatrixScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedQuadrant, setSelectedQuadrant] = useState<string>('');
  const { token, logout } = useAuth();

  const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL + '/api';

  const quadrants = [
    {
      id: 'urgent_important',
      title: 'Do First',
      subtitle: 'Urgent & Important',
      color: '#FF3B30',
      backgroundColor: '#FFE5E5',
      icon: 'flash' as const,
      position: { row: 0, col: 0 }
    },
    {
      id: 'not_urgent_important',
      title: 'Schedule',
      subtitle: 'Important & Not Urgent',
      color: '#FF9500',
      backgroundColor: '#FFF2E5',
      icon: 'calendar' as const,
      position: { row: 0, col: 1 }
    },
    {
      id: 'urgent_not_important',
      title: 'Delegate',
      subtitle: 'Urgent & Not Important',
      color: '#FFCC00',
      backgroundColor: '#FFFCE5',
      icon: 'people' as const,
      position: { row: 1, col: 0 }
    },
    {
      id: 'not_urgent_not_important',
      title: 'Eliminate',
      subtitle: 'Not Urgent & Not Important',
      color: '#8E8E93',
      backgroundColor: '#F5F5F5',
      icon: 'trash-bin' as const,
      position: { row: 1, col: 1 }
    },
  ];

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await fetch(`${API_URL}/tasks`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setTasks(data.filter((task: Task) => task.status === 'active'));
      } else if (response.status === 401) {
        logout();
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
      Alert.alert('Error', 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = (quadrant: string) => {
    setSelectedQuadrant(quadrant);
    setModalVisible(true);
  };

  const handleTaskCreated = () => {
    setModalVisible(false);
    fetchTasks();
  };

  const handleTaskUpdate = async (taskId: string, updates: Partial<Task>) => {
    try {
      const response = await fetch(`${API_URL}/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });

      if (response.ok) {
        fetchTasks();
      } else {
        Alert.alert('Error', 'Failed to update task');
      }
    } catch (error) {
      console.error('Error updating task:', error);
      Alert.alert('Error', 'Failed to update task');
    }
  };

  const handleTaskDelete = async (taskId: string) => {
    try {
      const response = await fetch(`${API_URL}/tasks/${taskId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        fetchTasks();
      } else {
        Alert.alert('Error', 'Failed to delete task');
      }
    } catch (error) {
      console.error('Error deleting task:', error);
      Alert.alert('Error', 'Failed to delete task');
    }
  };

  const getTasksForQuadrant = (quadrantId: string) => {
    return tasks.filter(task => task.quadrant === quadrantId);
  };

  const handleBulkComplete = () => {
    Alert.alert(
      'Complete All Tasks',
      `Are you sure you want to mark all ${tasks.length} active tasks as completed?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Complete All', 
          onPress: async () => {
            try {
              // Complete all tasks in parallel
              await Promise.all(
                tasks.map(task => 
                  fetch(`${API_URL}/tasks/${task.id}`, {
                    method: 'PUT',
                    headers: {
                      'Authorization': `Bearer ${token}`,
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ status: 'completed' }),
                  })
                )
              );
              fetchTasks();
              Alert.alert('Success', 'All tasks completed!');
            } catch (error) {
              console.error('Error completing tasks:', error);
              Alert.alert('Error', 'Failed to complete some tasks');
            }
          },
          style: 'default'
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading your matrix...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Eisenhower Matrix</Text>
          <Text style={styles.headerSubtitle}>Prioritize with purpose</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={24} color="#FF3B30" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Matrix Grid */}
        <View style={styles.matrix}>
          {[0, 1].map(row => (
            <View key={row} style={styles.matrixRow}>
              {[0, 1].map(col => {
                const quadrant = quadrants.find(q => q.position.row === row && q.position.col === col);
                if (!quadrant) return null;

                const quadrantTasks = getTasksForQuadrant(quadrant.id);

                return (
                  <View key={`${row}-${col}`} style={[styles.quadrant, { backgroundColor: quadrant.backgroundColor }]}>
                    {/* Quadrant Header */}
                    <View style={styles.quadrantHeader}>
                      <View style={styles.quadrantTitleContainer}>
                        <Ionicons name={quadrant.icon} size={20} color={quadrant.color} />
                        <View style={styles.quadrantTitles}>
                          <Text style={[styles.quadrantTitle, { color: quadrant.color }]}>
                            {quadrant.title}
                          </Text>
                          <Text style={styles.quadrantSubtitle}>{quadrant.subtitle}</Text>
                        </View>
                      </View>
                      <Text style={styles.taskCount}>{quadrantTasks.length}</Text>
                    </View>

                    {/* Tasks */}
                    <ScrollView
                      style={styles.quadrantTasksList}
                      showsVerticalScrollIndicator={false}
                      nestedScrollEnabled={true}
                    >
                      {quadrantTasks.map(task => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          onUpdate={handleTaskUpdate}
                          onDelete={handleTaskDelete}
                          quadrantColor={quadrant.color}
                        />
                      ))}
                      
                      {/* Add Task Button */}
                      <TouchableOpacity
                        style={styles.addTaskButton}
                        onPress={() => handleCreateTask(quadrant.id)}
                      >
                        <Ionicons name="add-circle-outline" size={24} color={quadrant.color} />
                        <Text style={[styles.addTaskText, { color: quadrant.color }]}>
                          Add Task
                        </Text>
                      </TouchableOpacity>
                    </ScrollView>
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        {/* Floating Action Button */}
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setModalVisible(true)}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </TouchableOpacity>

        {/* Quick Actions Menu */}
        {tasks.length > 0 && (
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => handleBulkComplete()}
            >
              <Ionicons name="checkmark-done" size={20} color="#34C759" />
              <Text style={styles.quickActionText}>Complete All</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => Alert.alert('Info', 'Swipe right on tasks to complete, or left to delete')}
            >
              <Ionicons name="help-circle" size={20} color="#007AFF" />
              <Text style={styles.quickActionText}>Help</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <TaskCreationModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onTaskCreated={handleTaskCreated}
        selectedQuadrant={selectedQuadrant}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  logoutButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  matrix: {
    padding: 24,
  },
  matrixRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  quadrant: {
    width: quadrantWidth,
    height: 300,
    marginRight: 8,
    marginLeft: 8,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  quadrantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  quadrantTitleContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  quadrantTitles: {
    marginLeft: 8,
    flex: 1,
  },
  quadrantTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  quadrantSubtitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  taskCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  quadrantTasksList: {
    flex: 1,
  },
  addTaskButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderStyle: 'dashed',
  },
  addTaskText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  fab: {
    position: 'absolute',
    bottom: 90,
    right: 24,
    width: 56,
    height: 56,
    backgroundColor: '#007AFF',
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  quickActions: {
    position: 'absolute',
    bottom: 24,
    left: 24,
    right: 24,
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  quickAction: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    marginLeft: 6,
  },
});