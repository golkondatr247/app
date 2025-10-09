import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileScreen() {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', onPress: logout, style: 'destructive' },
      ]
    );
  };

  const profileSections = [
    {
      title: 'Account',
      items: [
        {
          icon: 'person-outline',
          label: 'Username',
          value: user?.username || 'Unknown',
          onPress: null,
        },
        {
          icon: 'mail-outline',
          label: 'Email',
          value: user?.email || 'Not provided',
          onPress: null,
        },
      ],
    },
    {
      title: 'Eisenhower Matrix',
      items: [
        {
          icon: 'information-circle-outline',
          label: 'About the Matrix',
          value: 'Learn more',
          onPress: () => showMatrixInfo(),
        },
        {
          icon: 'help-circle-outline',
          label: 'How to Use',
          value: 'Quick guide',
          onPress: () => showHowToUse(),
        },
      ],
    },
    {
      title: 'App',
      items: [
        {
          icon: 'star-outline',
          label: 'Version',
          value: '1.0.0',
          onPress: null,
        },
        {
          icon: 'log-out-outline',
          label: 'Sign Out',
          value: '',
          onPress: handleLogout,
          isDestructive: true,
        },
      ],
    },
  ];

  const showMatrixInfo = () => {
    Alert.alert(
      'Eisenhower Matrix',
      'The Eisenhower Matrix helps you prioritize tasks by urgency and importance:\n\n' +
      '📍 Do First: Urgent + Important (Crises, emergencies)\n\n' +
      '📅 Schedule: Important + Not Urgent (Goals, planning)\n\n' +
      '👥 Delegate: Urgent + Not Important (Interruptions, some emails)\n\n' +
      '🗑️ Eliminate: Not Urgent + Not Important (Time wasters, excessive social media)',
      [{ text: 'Got it!' }]
    );
  };

  const showHowToUse = () => {
    Alert.alert(
      'How to Use',
      '1. Tap "+" to create a new task\n' +
      '2. Choose the right quadrant based on urgency and importance\n' +
      '3. Use voice input by tapping the microphone icon\n' +
      '4. Drag tasks between quadrants as priorities change\n' +
      '5. Swipe right to complete or left to delete\n' +
      '6. Long press to edit task details',
      [{ text: 'Start organizing!' }]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.profileInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.username?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.username || 'User'}</Text>
            <Text style={styles.userSubtitle}>Productivity Champion</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {profileSections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.sectionContent}>
              {section.items.map((item, itemIndex) => (
                <TouchableOpacity
                  key={itemIndex}
                  style={[
                    styles.listItem,
                    itemIndex === section.items.length - 1 && styles.listItemLast,
                  ]}
                  onPress={item.onPress || undefined}
                  disabled={!item.onPress}
                >
                  <View style={styles.listItemLeft}>
                    <Ionicons
                      name={item.icon as any}
                      size={20}
                      color={item.isDestructive ? '#FF3B30' : '#007AFF'}
                    />
                    <Text
                      style={[
                        styles.listItemLabel,
                        item.isDestructive && styles.listItemLabelDestructive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </View>
                  <View style={styles.listItemRight}>
                    {item.value && (
                      <Text
                        style={[
                          styles.listItemValue,
                          item.isDestructive && styles.listItemValueDestructive,
                        ]}
                      >
                        {item.value}
                      </Text>
                    )}
                    {item.onPress && (
                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color="#C7C7CC"
                        style={styles.chevron}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Stats Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Stats</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Ionicons name="flash" size={24} color="#FF3B30" />
              <Text style={styles.statNumber}>0</Text>
              <Text style={styles.statLabel}>Urgent Tasks</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="calendar" size={24} color="#FF9500" />
              <Text style={styles.statNumber}>0</Text>
              <Text style={styles.statLabel}>Scheduled</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="checkmark-circle" size={24} color="#34C759" />
              <Text style={styles.statNumber}>0</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="time" size={24} color="#007AFF" />
              <Text style={styles.statNumber}>0</Text>
              <Text style={styles.statLabel}>Days Active</Text>
            </View>
          </View>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  userInfo: {
    marginLeft: 16,
    flex: 1,
  },
  userName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  userSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    paddingHorizontal: 24,
    marginBottom: 8,
  },
  sectionContent: {
    backgroundColor: '#fff',
    marginHorizontal: 24,
    borderRadius: 12,
    overflow: 'hidden',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  listItemLast: {
    borderBottomWidth: 0,
  },
  listItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  listItemLabel: {
    fontSize: 16,
    color: '#1a1a1a',
    marginLeft: 12,
  },
  listItemLabelDestructive: {
    color: '#FF3B30',
  },
  listItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listItemValue: {
    fontSize: 14,
    color: '#666',
    marginRight: 4,
  },
  listItemValueDestructive: {
    color: '#FF3B30',
  },
  chevron: {
    marginLeft: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#fff',
    marginHorizontal: 24,
    borderRadius: 12,
    padding: 16,
  },
  statItem: {
    width: '50%',
    alignItems: 'center',
    paddingVertical: 16,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  bottomPadding: {
    height: 32,
  },
});